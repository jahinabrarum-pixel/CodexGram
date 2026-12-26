import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import type {
  CodexgramState,
  CommentItem,
  ConversationItem,
  ExploreTopic,
  FeedbackEntry,
  Member,
  MessageItem,
  PostItem,
  ProfileDraft,
  StoryItem,
} from '../types';
import { auth } from '../firebase';
import {
  addCloudComment,
  checkUserLikedPosts,
  createCloudPost,
  createCloudStory,
  deleteCloudComment,
  deleteCloudPost,
  ensureCloudConversation,
  ensureUserProfile,
  getCloudConversationId,
  markCloudConversationMessagesRead,
  markCloudStoryViewed,
  sendCloudMessage,
  signInWithGoogle as firebaseSignInWithGoogle,
  signOutFirebase,
  subscribeCloudComments,
  subscribeCloudConversations,
  subscribeCloudMessages,
  subscribeCloudPosts,
  subscribeCloudStories,
  subscribeCloudUsers,
  subscribeUserBookmarks,
  subscribeUserFeedback,
  subscribeUserFollows,
  subscribeUserStoryViews,
  submitCloudFeedback,
  toggleCloudBookmark,
  toggleCloudFollow,
  toggleCloudPostLike,
  updateCloudProfile,
} from '../services/firestoreService';
import { extractTaggedMemberIds, getTotalUnreadCount } from '../utils/socialRules';

export function useCodexgramStore() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [cloudProfileReady, setCloudProfileReady] = useState(false);
  const [cloudCurrentUser, setCloudCurrentUser] = useState<Member | null>(null);

  const [cloudMembers, setCloudMembers] = useState<Member[]>([]);
  const [cloudPosts, setCloudPosts] = useState<Array<Omit<PostItem, 'likedByMe' | 'bookmarked'>>>([]);
  const [cloudLikedPostIds, setCloudLikedPostIds] = useState<Set<string>>(new Set());
  const [cloudBookmarkedIds, setCloudBookmarkedIds] = useState<Set<string>>(new Set());
  const [cloudFollows, setCloudFollows] = useState<{ followingIds: string[]; followerIds: string[] }>({
    followingIds: [],
    followerIds: [],
  });
  const [cloudStories, setCloudStories] = useState<Array<Omit<StoryItem, 'viewed'>>>([]);
  const [cloudStoryViews, setCloudStoryViews] = useState<Set<string>>(new Set());
  const [cloudConversations, setCloudConversations] = useState<ConversationItem[]>([]);
  const [cloudCommentsByPost, setCloudCommentsByPost] = useState<Record<string, CommentItem[]>>({});
  const [cloudMessagesByConv, setCloudMessagesByConv] = useState<Record<string, MessageItem[]>>({});
  const [cloudFeedback, setCloudFeedback] = useState<FeedbackEntry[]>([]);

  const checkedLikePostIdsRef = useRef<string>('');

  // Clear any legacy local demo cache once on load
  useEffect(() => {
    try {
      window.localStorage.removeItem('codexgram_state_v1');
      window.localStorage.removeItem('codexgram_state_v2');
      window.localStorage.removeItem('codexgram_state_v3');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudProfileReady(false);
        setCloudCurrentUser(null);
        setCloudMembers([]);
        setCloudPosts([]);
        setCloudLikedPostIds(new Set());
        setCloudBookmarkedIds(new Set());
        setCloudFollows({ followingIds: [], followerIds: [] });
        setCloudStories([]);
        setCloudStoryViews(new Set());
        setCloudConversations([]);
        setCloudCommentsByPost({});
        setCloudMessagesByConv({});
        setCloudFeedback([]);
        checkedLikePostIdsRef.current = '';
      }
    });
    return unsub;
  }, []);

  // Ensure cloud profile doc exists before subscribing to user-owned paths
  useEffect(() => {
    if (!authReady || !authUser) return;
    let active = true;
    void ensureUserProfile(authUser).then(({ member }) => {
      if (!active) return;
      setCloudCurrentUser(member);
      setCloudProfileReady(true);
    });
    return () => {
      active = false;
    };
  }, [authReady, authUser]);

  // Attach bounded real-time Firestore subscriptions when signed in and profile is ready
  const uid = authUser?.uid;
  useEffect(() => {
    if (!authReady || !uid || !cloudProfileReady) return;
    const unsubs = [
      subscribeCloudUsers(uid, setCloudMembers),
      subscribeCloudPosts(setCloudPosts),
      subscribeUserBookmarks(uid, setCloudBookmarkedIds),
      subscribeUserFollows(uid, setCloudFollows),
      subscribeCloudStories(setCloudStories),
      subscribeUserStoryViews(uid, setCloudStoryViews),
      subscribeCloudConversations(uid, setCloudConversations),
      subscribeUserFeedback(uid, setCloudFeedback),
    ];
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, uid, cloudProfileReady]);

  // Check which posts the signed-in user has liked (one-shot per post list change)
  useEffect(() => {
    if (!authReady || !uid || !cloudProfileReady || cloudPosts.length === 0) return;
    const signature = cloudPosts.map((p) => p.id).join(',');
    if (signature === checkedLikePostIdsRef.current) return;
    checkedLikePostIdsRef.current = signature;
    void checkUserLikedPosts(
      uid,
      cloudPosts.map((p) => p.id),
    ).then((liked) => setCloudLikedPostIds(liked));
  }, [authReady, uid, cloudProfileReady, cloudPosts]);

  const isSignedIn = Boolean(authUser && cloudProfileReady && cloudCurrentUser);

  const state: CodexgramState = useMemo(() => {
    const activeUid = uid ?? '';
    const mergedMembersMap = new Map<string, Member>();
    if (cloudCurrentUser && activeUid) {
      mergedMembersMap.set(activeUid, { ...cloudCurrentUser, isOwn: true });
    }
    for (const member of cloudMembers) {
      if (member.id !== activeUid) mergedMembersMap.set(member.id, member);
    }

    const posts: PostItem[] = cloudPosts
      .map((p) => ({
        ...p,
        likedByMe: cloudLikedPostIds.has(p.id),
        bookmarked: cloudBookmarkedIds.has(p.id),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    const stories: StoryItem[] = cloudStories
      .map((s) => ({
        ...s,
        viewed: cloudStoryViews.has(s.id),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    const comments = Object.values(cloudCommentsByPost).flat();
    const conversations = [...cloudConversations].sort((a, b) => b.updatedAt - a.updatedAt);
    const messages = Object.values(cloudMessagesByConv).flat();

    return {
      currentUserId: activeUid,
      signedOut: !isSignedIn,
      onboarded: true,
      members: Array.from(mergedMembersMap.values()),
      followingIds: cloudFollows.followingIds,
      followerIds: cloudFollows.followerIds,
      posts,
      comments,
      stories,
      conversations,
      messages,
      feedbackEntries: cloudFeedback,
    };
  }, [
    isSignedIn,
    uid,
    cloudCurrentUser,
    cloudMembers,
    cloudPosts,
    cloudLikedPostIds,
    cloudBookmarkedIds,
    cloudStories,
    cloudStoryViews,
    cloudCommentsByPost,
    cloudConversations,
    cloudMessagesByConv,
    cloudFollows,
    cloudFeedback,
  ]);

  const membersById = useMemo(() => {
    const map = new Map<string, Member>();
    for (const member of state.members) {
      map.set(member.id, member);
    }
    return map;
  }, [state.members]);

  const currentUser = cloudCurrentUser;
  const totalUnread = useMemo(() => getTotalUnreadCount(state), [state]);

  // On-demand subcollection listeners for active post comments & conversation messages
  const subscribeToPostComments = useCallback(
    (postId: string | null) => {
      if (!postId || !isSignedIn) return () => {};
      return subscribeCloudComments(postId, (comments) => {
        setCloudCommentsByPost((prev) => ({ ...prev, [postId]: comments }));
      });
    },
    [isSignedIn],
  );

  const subscribeToConversationMessages = useCallback(
    (conversationId: string | null) => {
      if (!conversationId || !isSignedIn) return () => {};
      return subscribeCloudMessages(conversationId, (messages) => {
        setCloudMessagesByConv((prev) => ({ ...prev, [conversationId]: messages }));
      });
    },
    [isSignedIn],
  );

  const toggleFollow = useCallback(
    (memberId: string) => {
      if (!uid || memberId === uid) return;
      const currentlyFollowing = cloudFollows.followingIds.includes(memberId);
      void toggleCloudFollow(uid, memberId, currentlyFollowing);
    },
    [uid, cloudFollows.followingIds],
  );

  const togglePostLike = useCallback(
    (postId: string) => {
      if (!uid) return;
      const currentlyLiked = cloudLikedPostIds.has(postId);
      setCloudLikedPostIds((prev) => {
        const next = new Set(prev);
        if (currentlyLiked) next.delete(postId);
        else next.add(postId);
        return next;
      });
      void toggleCloudPostLike(postId, uid, currentlyLiked);
    },
    [uid, cloudLikedPostIds],
  );

  const setPostLiked = useCallback(
    (postId: string, liked: boolean) => {
      if (!uid) return;
      const currentlyLiked = cloudLikedPostIds.has(postId);
      if (currentlyLiked === liked) return;
      setCloudLikedPostIds((prev) => {
        const next = new Set(prev);
        if (liked) next.add(postId);
        else next.delete(postId);
        return next;
      });
      void toggleCloudPostLike(postId, uid, currentlyLiked);
    },
    [uid, cloudLikedPostIds],
  );

  const toggleBookmark = useCallback(
    (postId: string) => {
      if (!uid) return;
      const currentlyBookmarked = cloudBookmarkedIds.has(postId);
      void toggleCloudBookmark(uid, postId, currentlyBookmarked);
    },
    [uid, cloudBookmarkedIds],
  );

  const addComment = useCallback(
    (postId: string, text: string) => {
      if (!uid) return;
      void addCloudComment(postId, uid, text);
    },
    [uid],
  );

  const deleteComment = useCallback((commentId: string, postId?: string) => {
    if (!postId) return;
    void deleteCloudComment(postId, commentId);
  }, []);

  const addPost = useCallback(
    (input: {
      image: string;
      images?: string[];
      videoUrl?: string;
      kind?: 'image' | 'video';
      caption: string;
      location: string;
      topic: Exclude<ExploreTopic, 'All'>;
      tags?: string[];
      taggedUserIds?: string[];
    }) => {
      if (!uid) return;
      const normalizedTags = (input.tags ?? [input.topic.toLowerCase()])
        .map((tag) => tag.replace(/^#/, '').trim().toLowerCase())
        .filter(Boolean);
      const extractedHashtags = (input.caption.match(/#([a-zA-Z0-9_]+)/g) ?? []).map((t) =>
        t.slice(1).toLowerCase(),
      );
      const mentionedIds = extractTaggedMemberIds(input.caption, state.members);
      const mergedTaggedIds = Array.from(
        new Set([...(input.taggedUserIds ?? []), ...mentionedIds]),
      );
      void createCloudPost(uid, {
        ...input,
        tags: Array.from(new Set([...normalizedTags, ...extractedHashtags])),
        taggedUserIds: mergedTaggedIds,
      });
    },
    [uid, state.members],
  );

  const deletePost = useCallback((postId: string) => {
    void deleteCloudPost(postId);
  }, []);

  const addStory = useCallback(
    (input: { image: string; caption: string }) => {
      if (!uid) return;
      void createCloudStory(uid, input);
    },
    [uid],
  );

  const markStoryViewed = useCallback(
    (storyId: string) => {
      if (!uid || cloudStoryViews.has(storyId)) return;
      void markCloudStoryViewed(uid, storyId);
    },
    [uid, cloudStoryViews],
  );

  const startConversation = useCallback(
    (peerId: string): string => {
      if (!uid || peerId === uid) return '';
      const convId = getCloudConversationId(uid, peerId);
      void ensureCloudConversation(uid, peerId);
      return convId;
    },
    [uid],
  );

  const sendMessage = useCallback(
    (conversationId: string, text: string, image?: string) => {
      if (!uid) return;
      void sendCloudMessage(conversationId, uid, text, image);
    },
    [uid],
  );

  const sendStoryReply = useCallback(
    (peerId: string, text: string) => {
      if (!uid || peerId === uid) return;
      void ensureCloudConversation(uid, peerId).then((convId) =>
        sendCloudMessage(convId, uid, text),
      );
    },
    [uid],
  );

  const markConversationRead = useCallback(
    (conversationId: string) => {
      if (!uid) return;
      void markCloudConversationMessagesRead(conversationId, uid);
    },
    [uid],
  );

  const updateOwnProfile = useCallback(
    (draft: ProfileDraft) => {
      if (!uid) return;
      setCloudCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              username: draft.username.trim(),
              name: draft.name.trim(),
              bio: draft.bio,
              website: draft.website.trim(),
              location: draft.location.trim(),
              avatar: draft.avatar ? draft.avatar : prev.avatar,
            }
          : prev,
      );
      void updateCloudProfile(uid, draft);
    },
    [uid],
  );

  const submitFeedback = useCallback(
    (input: { name: string; email: string; message: string }) => {
      if (!uid) return;
      void submitCloudFeedback(uid, input);
    },
    [uid],
  );

  const signInWithGoogle = useCallback(async () => {
    await firebaseSignInWithGoogle();
  }, []);

  const signOut = useCallback(() => {
    void signOutFirebase();
  }, []);

  return {
    state,
    authReady,
    isSignedIn,
    membersById,
    currentUser,
    totalUnread,
    subscribeToPostComments,
    subscribeToConversationMessages,
    toggleFollow,
    togglePostLike,
    setPostLiked,
    toggleBookmark,
    addComment,
    deleteComment,
    addPost,
    deletePost,
    addStory,
    markStoryViewed,
    startConversation,
    sendMessage,
    sendStoryReply,
    markConversationRead,
    updateOwnProfile,
    submitFeedback,
    signInWithGoogle,
    signOut,
  };
}
