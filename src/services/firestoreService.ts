import {
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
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
import avatarElena from '../assets/images/avatar_elena_1798303387733.jpg';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function clamp(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function isPersistableMediaUrl(url: string | undefined): url is string {
  if (!url) return false;
  if (url.length > 500) return false;
  if (url.startsWith('data:') || url.startsWith('blob:')) return false;
  return true;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function deriveUsername(user: FirebaseUser): string {
  const base = (user.email?.split('@')[0] || user.displayName || 'codexuser')
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24);
  if (base.length >= 3) return base;
  return `user_${user.uid.slice(0, 6).toLowerCase()}`;
}

export async function signInWithGoogle(): Promise<FirebaseUser> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutFirebase(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensureUserProfile(
  user: FirebaseUser,
): Promise<{ member: Member; onboarded: boolean }> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const privateRef = doc(db, 'users', user.uid, 'private', 'info');
    const [userSnap, privateSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(privateRef),
    ]);

    if (!userSnap.exists()) {
      const username = deriveUsername(user);
      const name = clamp(user.displayName || username, 60);
      const rawAvatar = user.photoURL || '';
      const avatar = isPersistableMediaUrl(rawAvatar) ? rawAvatar : avatarElena;
      const newUserDoc = {
        username,
        name,
        bio: '',
        location: '',
        website: '',
        avatar,
        topic: 'Travel & Design',
        isOnline: true,
        isDemo: false,
        baseFollowers: 0,
        baseFollowing: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, newUserDoc);
    }

    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        email: clamp(user.email || '', 120),
        onboarded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const freshUserSnap = userSnap.exists() ? userSnap : await getDoc(userRef);
    const data = freshUserSnap.data() ?? {};
    const onboarded = privateSnap.exists() ? Boolean(privateSnap.data()?.onboarded) : true;

    const member: Member = {
      id: user.uid,
      username: typeof data.username === 'string' ? data.username : deriveUsername(user),
      name: typeof data.name === 'string' ? data.name : (user.displayName || 'Codexgram User'),
      bio: typeof data.bio === 'string' ? data.bio : '',
      location: typeof data.location === 'string' ? data.location : '',
      website: typeof data.website === 'string' ? data.website : '',
      avatar: typeof data.avatar === 'string' && data.avatar ? data.avatar : avatarElena,
      topic: typeof data.topic === 'string' ? data.topic : 'Travel & Design',
      isOwn: true,
      isOnline: true,
      isDemo: false,
      storyRing: ['#00BCFA', '#006DFF'],
      baseFollowers: typeof data.baseFollowers === 'number' ? data.baseFollowers : 0,
      baseFollowing: typeof data.baseFollowing === 'number' ? data.baseFollowing : 0,
    };

    return { member, onboarded };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} / ${privatePath}`);
  }
}

export async function updateCloudProfile(uid: string, draft: ProfileDraft): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      username: clamp(draft.username, 30),
      name: clamp(draft.name, 60),
      bio: draft.bio.slice(0, 150),
      location: clamp(draft.location, 80),
      website: clamp(draft.website, 200),
      updatedAt: serverTimestamp(),
    };
    if (draft.avatar && isPersistableMediaUrl(draft.avatar)) {
      payload.avatar = draft.avatar;
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCloudUsers(
  currentUid: string,
  onChange: (members: Member[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users'),
    where('isDemo', '==', false),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const members: Member[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          username: typeof d.username === 'string' ? d.username : 'member',
          name: typeof d.name === 'string' ? d.name : 'Codexgram User',
          bio: typeof d.bio === 'string' ? d.bio : '',
          location: typeof d.location === 'string' ? d.location : '',
          website: typeof d.website === 'string' ? d.website : '',
          avatar: typeof d.avatar === 'string' && d.avatar ? d.avatar : avatarElena,
          topic: typeof d.topic === 'string' ? d.topic : 'Community',
          isOwn: snap.id === currentUid,
          isOnline: Boolean(d.isOnline),
          isDemo: false,
          storyRing: ['#00BCFA', '#006DFF'],
          baseFollowers: typeof d.baseFollowers === 'number' ? d.baseFollowers : 0,
          baseFollowing: typeof d.baseFollowing === 'number' ? d.baseFollowing : 0,
        };
      });
      onChange(members);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'users'),
  );
}

export function subscribeCloudPosts(
  onChange: (posts: Array<Omit<PostItem, 'likedByMe' | 'bookmarked'>>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const posts = snapshot.docs
        .map((snap) => {
          const d = snap.data();
          const topic = (
            ['Travel', 'Nature', 'Pets', 'Food', 'Design', 'Lifestyle'].includes(d.topic)
              ? d.topic
              : 'Travel'
          ) as Exclude<ExploreTopic, 'All'>;
          return {
            id: snap.id,
            authorId: String(d.authorId ?? ''),
            image: String(d.image ?? ''),
            ...(Array.isArray(d.images) && d.images.length > 0
              ? { images: d.images.filter((x: unknown): x is string => typeof x === 'string') }
              : {}),
            ...(typeof d.videoUrl === 'string' && d.videoUrl ? { videoUrl: d.videoUrl } : {}),
            location: String(d.location ?? ''),
            ...(typeof d.title === 'string' && d.title ? { title: d.title } : {}),
            caption: String(d.caption ?? ''),
            tags: Array.isArray(d.tags)
              ? d.tags.filter((x: unknown): x is string => typeof x === 'string')
              : [],
            ...(Array.isArray(d.taggedUserIds) && d.taggedUserIds.length > 0
              ? { taggedUserIds: d.taggedUserIds.filter((x: unknown): x is string => typeof x === 'string') }
              : {}),
            topic,
            createdAt: toMillis(d.createdAt),
            likes: typeof d.likesCount === 'number' ? d.likesCount : 0,
            kind: (d.kind === 'video' ? 'video' : 'image') as 'image' | 'video',
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      onChange(posts);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'posts'),
  );
}

export async function createCloudPost(
  uid: string,
  input: {
    image: string;
    images?: string[];
    videoUrl?: string;
    kind?: 'image' | 'video';
    caption: string;
    location: string;
    topic: Exclude<ExploreTopic, 'All'>;
    tags: string[];
    taggedUserIds?: string[];
  },
): Promise<{ postId: string; persistedMedia: boolean }> {
  const safeImages = (input.images && input.images.length > 0 ? input.images : [input.image])
    .filter(isPersistableMediaUrl)
    .slice(0, 5);
  const persistedMedia = safeImages.length > 0;
  const fallbackImage = persistedMedia ? safeImages[0] : '/src/assets/images/profile/photo-6.png';
  const postId = `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `posts/${postId}`;

  const payload: Record<string, unknown> = {
    authorId: uid,
    image: fallbackImage,
    location: clamp(input.location, 80),
    caption: clamp(input.caption, 400),
    tags: input.tags.slice(0, 15).map((t) => clamp(t, 40)).filter(Boolean),
    topic: input.topic,
    kind: input.kind === 'video' ? 'video' : 'image',
    visibility: 'public',
    likesCount: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (safeImages.length > 1) {
    payload.images = safeImages;
  }
  if (input.videoUrl && isPersistableMediaUrl(input.videoUrl)) {
    payload.videoUrl = input.videoUrl;
  }
  const safeTagged = (input.taggedUserIds ?? []).filter((id) => SAFE_ID_RE.test(id)).slice(0, 10);
  if (safeTagged.length > 0) {
    payload.taggedUserIds = safeTagged;
  }

  try {
    await setDoc(doc(db, 'posts', postId), payload);
    return { postId, persistedMedia };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudPost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleCloudPostLike(
  postId: string,
  uid: string,
  currentlyLiked: boolean,
): Promise<void> {
  const postRef = doc(db, 'posts', postId);
  const likeRef = doc(db, 'posts', postId, 'likes', uid);
  const batch = writeBatch(db);
  try {
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, {
        userId: uid,
        postId,
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${postId}/likes/${uid}`);
  }
}

export async function checkUserLikedPosts(
  uid: string,
  postIds: string[],
): Promise<Set<string>> {
  const liked = new Set<string>();
  const checks = postIds.slice(0, 30).map(async (postId) => {
    try {
      const snap = await getDoc(doc(db, 'posts', postId, 'likes', uid));
      if (snap.exists()) liked.add(postId);
    } catch {
      // Ignore individual read error on transient state
    }
  });
  await Promise.all(checks);
  return liked;
}

export function subscribeUserBookmarks(
  uid: string,
  onChange: (bookmarkedIds: Set<string>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', uid, 'bookmarks'),
    where('userId', '==', uid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onChange(new Set(snapshot.docs.map((d) => d.id)));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/bookmarks`),
  );
}

export async function toggleCloudBookmark(
  uid: string,
  postId: string,
  currentlyBookmarked: boolean,
): Promise<void> {
  const ref = doc(db, 'users', uid, 'bookmarks', postId);
  try {
    if (currentlyBookmarked) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        userId: uid,
        postId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/bookmarks/${postId}`);
  }
}

export function subscribeCloudComments(
  postId: string,
  onChange: (comments: CommentItem[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    orderBy('createdAt', 'desc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onChange(
        snapshot.docs.map((snap) => {
          const d = snap.data();
          return {
            id: snap.id,
            postId: String(d.postId ?? postId),
            authorId: String(d.authorId ?? ''),
            text: String(d.text ?? ''),
            createdAt: toMillis(d.createdAt),
            likes: typeof d.likesCount === 'number' ? d.likesCount : 0,
            likedByMe: false,
          };
        }),
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `posts/${postId}/comments`),
  );
}

export async function addCloudComment(
  postId: string,
  uid: string,
  text: string,
): Promise<void> {
  const commentId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const postRef = doc(db, 'posts', postId);
  const commentRef = doc(db, 'posts', postId, 'comments', commentId);
  const batch = writeBatch(db);
  try {
    batch.set(commentRef, {
      postId,
      authorId: uid,
      text: clamp(text, 500),
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(postRef, {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
  }
}

export async function deleteCloudComment(
  postId: string,
  commentId: string,
): Promise<void> {
  const postRef = doc(db, 'posts', postId);
  const commentRef = doc(db, 'posts', postId, 'comments', commentId);
  const batch = writeBatch(db);
  try {
    batch.delete(commentRef);
    batch.update(postRef, {
      commentsCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}/comments/${commentId}`);
  }
}

export function subscribeUserFollows(
  uid: string,
  onChange: (data: { followingIds: string[]; followerIds: string[] }) => void,
): Unsubscribe {
  let followingIds: string[] = [];
  let followerIds: string[] = [];
  const emit = () => onChange({ followingIds, followerIds });

  const qFollowing = query(
    collection(db, 'follows'),
    where('followerId', '==', uid),
    limit(200),
  );
  const qFollowers = query(
    collection(db, 'follows'),
    where('followingId', '==', uid),
    limit(200),
  );

  const unsub1 = onSnapshot(
    qFollowing,
    (snap) => {
      followingIds = snap.docs.map((d) => String(d.data().followingId ?? '')).filter(Boolean);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'follows'),
  );
  const unsub2 = onSnapshot(
    qFollowers,
    (snap) => {
      followerIds = snap.docs.map((d) => String(d.data().followerId ?? '')).filter(Boolean);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'follows'),
  );
  return () => {
    unsub1();
    unsub2();
  };
}

export async function toggleCloudFollow(
  followerId: string,
  followingId: string,
  currentlyFollowing: boolean,
): Promise<void> {
  const followId = `${followerId}_${followingId}`;
  const ref = doc(db, 'follows', followId);
  try {
    if (currentlyFollowing) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        followerId,
        followingId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `follows/${followId}`);
  }
}

export function subscribeCloudStories(
  onChange: (stories: Array<Omit<StoryItem, 'viewed'>>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'stories'),
    where('visibility', '==', 'public'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId ?? ''),
              image: String(data.image ?? ''),
              caption: String(data.caption ?? ''),
              createdAt: toMillis(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt),
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'stories'),
  );
}

export function subscribeUserStoryViews(
  uid: string,
  onChange: (viewedIds: Set<string>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', uid, 'storyViews'),
    where('userId', '==', uid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => onChange(new Set(snap.docs.map((d) => d.id))),
    (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/storyViews`),
  );
}

export async function createCloudStory(
  uid: string,
  input: { image: string; caption: string },
): Promise<string> {
  const storyId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const image = isPersistableMediaUrl(input.image)
    ? input.image
    : '/src/assets/images/profile/photo-6.png';
  try {
    await setDoc(doc(db, 'stories', storyId), {
      authorId: uid,
      image,
      caption: clamp(input.caption, 220),
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
    return storyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stories/${storyId}`);
  }
}

export async function markCloudStoryViewed(uid: string, storyId: string): Promise<void> {
  try {
    await setDoc(doc(db, 'users', uid, 'storyViews', storyId), {
      userId: uid,
      storyId,
      viewedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/storyViews/${storyId}`);
  }
}

export function getCloudConversationId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function subscribeCloudConversations(
  uid: string,
  onChange: (conversations: ConversationItem[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'conversations'),
    where('participantIds', 'array-contains', uid),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: ConversationItem[] = snap.docs.map((d) => {
        const data = d.data();
        const participants = Array.isArray(data.participantIds) ? data.participantIds : [];
        const peerId = String(participants.find((id) => id !== uid) ?? '');
        return {
          id: d.id,
          peerId,
          unreadCount: 0,
          updatedAt: toMillis(data.updatedAt),
        };
      });
      onChange(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'conversations'),
  );
}

export async function ensureCloudConversation(uid: string, peerId: string): Promise<string> {
  const conversationId = getCloudConversationId(uid, peerId);
  const ref = doc(db, 'conversations', conversationId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        participantIds: [uid, peerId].sort(),
        lastMessageText: '',
        lastSenderId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return conversationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${conversationId}`);
  }
}

export function subscribeCloudMessages(
  conversationId: string,
  onChange: (messages: MessageItem[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            conversationId,
            senderId: String(data.senderId ?? ''),
            text: String(data.text ?? ''),
            ...(typeof data.image === 'string' && data.image ? { image: data.image } : {}),
            createdAt: toMillis(data.createdAt),
            read: Boolean(data.read),
          };
        }),
      );
    },
    (error) =>
      handleFirestoreError(error, OperationType.LIST, `conversations/${conversationId}/messages`),
  );
}

export async function sendCloudMessage(
  conversationId: string,
  senderId: string,
  text: string,
  image?: string,
): Promise<void> {
  const cleanText = clamp(text, 1000);
  const safeImage = isPersistableMediaUrl(image) ? image : undefined;
  if (!cleanText && !safeImage) return;
  const messageId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const convRef = doc(db, 'conversations', conversationId);
  const msgRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  const batch = writeBatch(db);
  try {
    batch.set(msgRef, {
      conversationId,
      senderId,
      text: cleanText,
      ...(safeImage ? { image: safeImage } : {}),
      read: false,
      createdAt: serverTimestamp(),
    });
    batch.update(convRef, {
      lastMessageText: cleanText ? cleanText.slice(0, 500) : 'Sent a photo',
      lastSenderId: senderId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `conversations/${conversationId}/messages/${messageId}`,
    );
  }
}

export async function markCloudConversationMessagesRead(
  conversationId: string,
  currentUid: string,
): Promise<void> {
  try {
    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      where('read', '==', false),
      limit(50),
    );
    const snap = await getDocs(q);
    const unreadFromPeer = snap.docs.filter((d) => d.data().senderId !== currentUid);
    if (unreadFromPeer.length === 0) return;
    const batch = writeBatch(db);
    for (const msgDoc of unreadFromPeer) {
      batch.update(msgDoc.ref, { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversationId}/messages`);
  }
}

export function subscribeUserFeedback(
  uid: string,
  onChange: (entries: FeedbackEntry[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'feedback'),
    where('authorId', '==', uid),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => {
      const entries: FeedbackEntry[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            email: String(data.email ?? ''),
            message: String(data.message ?? ''),
            createdAt: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt);
      onChange(entries);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'feedback'),
  );
}

export async function submitCloudFeedback(
  uid: string,
  entry: { name: string; email: string; message: string },
): Promise<void> {
  const feedbackId = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'feedback', feedbackId), {
      authorId: uid,
      name: clamp(entry.name, 80),
      email: clamp(entry.email, 120),
      message: clamp(entry.message, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `feedback/${feedbackId}`);
  }
}
