import type {
  CodexgramState,
  CommentItem,
  CommentSortOrder,
  ExploreTopic,
  Member,
  PostItem,
  ProfileDraft,
} from '../types';

export const EXPLORE_TOPICS: ExploreTopic[] = [
  'All',
  'Travel',
  'Nature',
  'Pets',
  'Food',
  'Design',
  'Lifestyle',
];

/**
 * Ported directly from burakorkmez/codexgram `src/lib/profile-form.ts`
 * so username, display name, bio, and website constraints stay identical.
 */
export function validateProfile(draft: ProfileDraft): string | null {
  const username = draft.username.trim();
  if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username)) {
    return 'Use 3–30 letters, numbers, dots, or underscores for your username.';
  }
  const name = draft.name.trim();
  if (!name) {
    return 'Please enter a display name.';
  }
  if (name.length > 60) {
    return 'Keep your display name under 60 characters.';
  }
  if (draft.bio.length > 150) {
    return 'Keep your bio within 150 characters.';
  }
  const website = draft.website.trim();
  if (website) {
    try {
      const url = new URL(website);
      if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.includes('.')) {
        return 'Enter a full website URL, such as https://example.com.';
      }
    } catch {
      return 'Enter a full website URL, such as https://example.com.';
    }
  }
  return null;
}

export function relativeTime(timestamp: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  const diffWk = Math.floor(diffDay / 7);
  if (diffWk < 5) return `${diffWk}w`;
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function messageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function inboxTime(timestamp: number, now = Date.now()): string {
  const date = new Date(timestamp);
  const today = new Date(now);
  if (date.toDateString() === today.toDateString()) return messageTime(timestamp);
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function filterExplorePosts(
  posts: PostItem[],
  membersById: Map<string, Member>,
  topic: ExploreTopic,
  rawQuery: string,
): PostItem[] {
  const query = rawQuery.trim().toLowerCase();
  return posts.filter((post) => {
    if (topic !== 'All' && post.topic !== topic) {
      const hasTopicTag = post.tags.some((tag) => tag.toLowerCase() === topic.toLowerCase());
      if (!hasTopicTag) return false;
    }
    if (!query) return true;
    const author = membersById.get(post.authorId);
    return (
      post.caption.toLowerCase().includes(query) ||
      (post.title?.toLowerCase().includes(query) ?? false) ||
      post.location.toLowerCase().includes(query) ||
      post.topic.toLowerCase().includes(query) ||
      post.tags.some((tag) => tag.toLowerCase().includes(query)) ||
      (author?.username.toLowerCase().includes(query) ?? false) ||
      (author?.name.toLowerCase().includes(query) ?? false)
    );
  });
}

export function filterMembers(members: Member[], rawQuery: string): Member[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return members;
  return members.filter(
    (member) =>
      member.username.toLowerCase().includes(query) ||
      member.name.toLowerCase().includes(query) ||
      member.topic.toLowerCase().includes(query) ||
      member.location.toLowerCase().includes(query),
  );
}

export function sortComments(comments: CommentItem[], order: CommentSortOrder): CommentItem[] {
  return [...comments].sort((a, b) =>
    order === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt,
  );
}

export function toggleFollowState(state: CodexgramState, memberId: string): CodexgramState {
  if (memberId === state.currentUserId) return state;
  const isFollowing = state.followingIds.includes(memberId);
  return {
    ...state,
    followingIds: isFollowing
      ? state.followingIds.filter((id) => id !== memberId)
      : [...state.followingIds, memberId],
  };
}

export function togglePostLikeState(state: CodexgramState, postId: string): CodexgramState {
  return {
    ...state,
    posts: state.posts.map((post) => {
      if (post.id !== postId) return post;
      const nextLiked = !post.likedByMe;
      return {
        ...post,
        likedByMe: nextLiked,
        likes: Math.max(0, post.likes + (nextLiked ? 1 : -1)),
      };
    }),
  };
}

export function setPostLikedState(
  state: CodexgramState,
  postId: string,
  liked: boolean,
): CodexgramState {
  return {
    ...state,
    posts: state.posts.map((post) => {
      if (post.id !== postId || post.likedByMe === liked) return post;
      return {
        ...post,
        likedByMe: liked,
        likes: Math.max(0, post.likes + (liked ? 1 : -1)),
      };
    }),
  };
}

export function toggleBookmarkState(state: CodexgramState, postId: string): CodexgramState {
  return {
    ...state,
    posts: state.posts.map((post) =>
      post.id === postId ? { ...post, bookmarked: !post.bookmarked } : post,
    ),
  };
}

export function toggleCommentLikeState(state: CodexgramState, commentId: string): CodexgramState {
  return {
    ...state,
    comments: state.comments.map((comment) => {
      if (comment.id !== commentId) return comment;
      const nextLiked = !comment.likedByMe;
      return {
        ...comment,
        likedByMe: nextLiked,
        likes: Math.max(0, comment.likes + (nextLiked ? 1 : -1)),
      };
    }),
  };
}

export function addCommentState(
  state: CodexgramState,
  postId: string,
  rawText: string,
  now = Date.now(),
  id = `c-${now}-${Math.random().toString(36).slice(2, 7)}`,
): CodexgramState {
  const text = rawText.trim();
  if (!text) return state;
  const comment: CommentItem = {
    id,
    postId,
    authorId: state.currentUserId,
    text,
    createdAt: now,
    likes: 0,
    likedByMe: false,
  };
  return {
    ...state,
    comments: [...state.comments, comment],
  };
}

export function deleteCommentState(state: CodexgramState, commentId: string): CodexgramState {
  const target = state.comments.find((c) => c.id === commentId);
  if (!target || target.authorId !== state.currentUserId) return state;
  return {
    ...state,
    comments: state.comments.filter((c) => c.id !== commentId),
  };
}

export function extractTaggedMemberIds(caption: string, members: Member[]): string[] {
  const matches = caption.match(/@([a-zA-Z0-9_.]+)/g) ?? [];
  if (matches.length === 0) return [];
  const byUsername = new Map(members.map((m) => [m.username.toLowerCase(), m.id]));
  const ids = new Set<string>();
  for (const raw of matches) {
    const clean = raw.slice(1).toLowerCase();
    const id = byUsername.get(clean);
    if (id) ids.add(id);
  }
  return Array.from(ids);
}

export function getTaggedPosts(posts: PostItem[], memberId: string): PostItem[] {
  return posts
    .filter((post) => post.taggedUserIds?.includes(memberId))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function getVideoPosts(posts: PostItem[], memberId: string): PostItem[] {
  return posts
    .filter((post) => post.authorId === memberId && post.kind === 'video')
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function getPostMediaList(post: PostItem): string[] {
  if (post.images && post.images.length > 0) return post.images;
  return [post.image];
}

export function addPostState(
  state: CodexgramState,
  input: {
    image: string;
    images?: string[];
    videoUrl?: string;
    kind?: 'image' | 'video';
    caption: string;
    location: string;
    topic: Exclude<ExploreTopic, 'All'>;
    tags?: string[];
    taggedUserIds?: string[];
  },
  now = Date.now(),
  id = `p-${now}-${Math.random().toString(36).slice(2, 7)}`,
): CodexgramState {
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
  const mediaList =
    input.kind === 'video'
      ? [input.image]
      : input.images && input.images.length > 0
        ? input.images
        : [input.image];
  const newPost: PostItem = {
    id,
    authorId: state.currentUserId,
    image: mediaList[0],
    ...(mediaList.length > 1 ? { images: mediaList } : {}),
    ...(input.videoUrl ? { videoUrl: input.videoUrl } : {}),
    location: input.location.trim(),
    caption: input.caption.trim(),
    tags: Array.from(new Set([...normalizedTags, ...extractedHashtags])),
    ...(mergedTaggedIds.length > 0 ? { taggedUserIds: mergedTaggedIds } : {}),
    topic: input.topic,
    createdAt: now,
    likes: 0,
    likedByMe: false,
    bookmarked: false,
    kind: input.kind ?? 'image',
  };
  return {
    ...state,
    posts: [newPost, ...state.posts],
  };
}

export function deletePostState(state: CodexgramState, postId: string): CodexgramState {
  const post = state.posts.find((p) => p.id === postId);
  if (!post || post.authorId !== state.currentUserId) return state;
  return {
    ...state,
    posts: state.posts.filter((p) => p.id !== postId),
    comments: state.comments.filter((c) => c.postId !== postId),
  };
}

export function addStoryState(
  state: CodexgramState,
  input: { image: string; caption: string },
  now = Date.now(),
  id = `s-${now}-${Math.random().toString(36).slice(2, 7)}`,
): CodexgramState {
  const newStory = {
    id,
    authorId: state.currentUserId,
    image: input.image,
    caption: input.caption.trim(),
    createdAt: now,
    viewed: false,
  };
  return {
    ...state,
    stories: [newStory, ...state.stories],
  };
}

export function markStoryViewedState(state: CodexgramState, storyId: string): CodexgramState {
  return {
    ...state,
    stories: state.stories.map((story) =>
      story.id === storyId ? { ...story, viewed: true } : story,
    ),
  };
}

export function ensureConversationState(
  state: CodexgramState,
  peerId: string,
  now = Date.now(),
): { state: CodexgramState; conversationId: string } {
  const existing = state.conversations.find((c) => c.peerId === peerId);
  if (existing) {
    return { state, conversationId: existing.id };
  }
  const conversationId = `conv-${peerId}`;
  return {
    conversationId,
    state: {
      ...state,
      conversations: [
        { id: conversationId, peerId, unreadCount: 0, updatedAt: now },
        ...state.conversations,
      ],
    },
  };
}

export function sendMessageState(
  state: CodexgramState,
  conversationId: string,
  rawText: string,
  image?: string,
  now = Date.now(),
  id = `m-${now}-${Math.random().toString(36).slice(2, 7)}`,
): CodexgramState {
  const text = rawText.trim();
  if (!text && !image) return state;
  const exists = state.conversations.some((c) => c.id === conversationId);
  if (!exists) return state;
  return {
    ...state,
    messages: [
      ...state.messages,
      {
        id,
        conversationId,
        senderId: state.currentUserId,
        text,
        image,
        createdAt: now,
        read: true,
      },
    ],
    conversations: state.conversations
      .map((conv) =>
        conv.id === conversationId
          ? { ...conv, updatedAt: now, unreadCount: 0 }
          : conv,
      )
      .sort((a, b) => b.updatedAt - a.updatedAt),
  };
}

export function markConversationReadState(
  state: CodexgramState,
  conversationId: string,
): CodexgramState {
  return {
    ...state,
    conversations: state.conversations.map((conv) =>
      conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv,
    ),
    messages: state.messages.map((msg) =>
      msg.conversationId === conversationId ? { ...msg, read: true } : msg,
    ),
  };
}

export function updateOwnProfileState(
  state: CodexgramState,
  draft: ProfileDraft,
): CodexgramState {
  const error = validateProfile(draft);
  if (error) return state;
  return {
    ...state,
    members: state.members.map((member) => {
      if (member.id !== state.currentUserId) return member;
      return {
        ...member,
        username: draft.username.trim(),
        name: draft.name.trim(),
        bio: draft.bio,
        website: draft.website.trim(),
        location: draft.location.trim(),
        avatar: draft.avatar ? draft.avatar : member.avatar,
      };
    }),
  };
}

export function getTotalUnreadCount(state: CodexgramState): number {
  return state.conversations.reduce((sum, conv) => sum + conv.unreadCount, 0);
}

export function getMemberCounts(state: CodexgramState, memberId: string) {
  const member = state.members.find((m) => m.id === memberId);
  const postsCount = state.posts.filter((p) => p.authorId === memberId).length;
  if (!member) {
    return { postsCount, followersCount: 0, followingCount: 0 };
  }
  if (memberId === state.currentUserId) {
    return {
      postsCount,
      followersCount: state.followerIds.length,
      followingCount: state.followingIds.length,
    };
  }
  const followedByMe = state.followingIds.includes(memberId) ? 1 : 0;
  return {
    postsCount,
    followersCount: member.baseFollowers + followedByMe,
    followingCount: member.baseFollowing,
  };
}

export function addFeedbackState(
  state: CodexgramState,
  input: { name: string; email: string; message: string },
  now = Date.now(),
  id = `fb-${now}`,
): CodexgramState {
  const message = input.message.trim();
  if (!message) return state;
  const entry = {
    id,
    name: input.name.trim(),
    email: input.email.trim(),
    message,
    createdAt: now,
  };
  return {
    ...state,
    feedbackEntries: [entry, ...(state.feedbackEntries ?? [])],
  };
}
