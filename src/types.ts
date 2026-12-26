export type TabId = 'home' | 'explore' | 'messages' | 'profile';

export type ExploreTopic =
  | 'All'
  | 'Travel'
  | 'Nature'
  | 'Pets'
  | 'Food'
  | 'Design'
  | 'Lifestyle';

export type ProfileGalleryTab = 'posts' | 'videos' | 'saved' | 'tagged';

export type CommentSortOrder = 'desc' | 'asc';

export interface Member {
  id: string;
  username: string;
  name: string;
  bio: string;
  location: string;
  website: string;
  avatar: string;
  topic: string;
  isOwn?: boolean;
  isOnline?: boolean;
  isDemo?: boolean;
  storyRing?: [string, string];
  baseFollowers: number;
  baseFollowing: number;
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: number;
  likes: number;
  likedByMe: boolean;
}

export interface PostItem {
  id: string;
  authorId: string;
  image: string;
  images?: string[];
  videoUrl?: string;
  location: string;
  title?: string;
  caption: string;
  tags: string[];
  taggedUserIds?: string[];
  topic: Exclude<ExploreTopic, 'All'>;
  createdAt: number;
  likes: number;
  likedByMe: boolean;
  bookmarked: boolean;
  kind: 'image' | 'video';
}

export interface FeedbackEntry {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: number;
}

export interface StoryItem {
  id: string;
  authorId: string;
  image: string;
  caption: string;
  createdAt: number;
  viewed: boolean;
}

export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  image?: string;
  createdAt: number;
  read: boolean;
}

export interface ConversationItem {
  id: string;
  peerId: string;
  unreadCount: number;
  updatedAt: number;
}

export interface ProfileDraft {
  username: string;
  name: string;
  bio: string;
  website: string;
  location: string;
  avatar?: string;
}

export interface CodexgramState {
  currentUserId: string;
  signedOut?: boolean;
  onboarded?: boolean;
  members: Member[];
  followingIds: string[];
  followerIds: string[];
  posts: PostItem[];
  comments: CommentItem[];
  stories: StoryItem[];
  conversations: ConversationItem[];
  messages: MessageItem[];
  feedbackEntries?: FeedbackEntry[];
}
