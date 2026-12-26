import { useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  Film,
  Grid3X3,
  Heart,
  Layers,
  Link2,
  MapPin,
  Settings,
  UserCheck,
} from 'lucide-react';
import type {
  CodexgramState,
  Member,
  PostItem,
  ProfileGalleryTab,
} from '../types';
import { getMemberCounts, getTaggedPosts, getVideoPosts } from '../utils/socialRules';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  state: CodexgramState;
  member: Member;
  isOwn: boolean;
  isFollowing: boolean;
  initialTab?: ProfileGalleryTab;
  showBack?: boolean;
  onBack?: () => void;
  onToggleFollow: (memberId: string) => void;
  onMessage: (memberId: string) => void;
  onOpenEdit: () => void;
  onOpenSettings: () => void;
  onOpenConnections: (kind: 'followers' | 'following') => void;
  onOpenPost: (postId: string) => void;
  onOpenCompose: (mode?: 'post' | 'video') => void;
}

export function ProfileView({
  state,
  member,
  isOwn,
  isFollowing,
  initialTab = 'posts',
  showBack = false,
  onBack,
  onToggleFollow,
  onMessage,
  onOpenEdit,
  onOpenSettings,
  onOpenConnections,
  onOpenPost,
  onOpenCompose,
}: ProfileViewProps) {
  const [panel, setPanel] = useState<ProfileGalleryTab>(initialTab);
  const counts = getMemberCounts(state, member.id);

  const memberPosts = state.posts
    .filter((p) => p.authorId === member.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  const savedPosts = isOwn
    ? state.posts.filter((p) => p.bookmarked).sort((a, b) => b.createdAt - a.createdAt)
    : [];

  const videoPosts = getVideoPosts(state.posts, member.id);
  const taggedPosts = getTaggedPosts(state.posts, member.id);

  const galleryPosts: PostItem[] =
    panel === 'posts'
      ? memberPosts
      : panel === 'videos'
        ? videoPosts
        : panel === 'saved'
          ? savedPosts
          : taggedPosts;

  const tabs: Array<{ id: ProfileGalleryTab; label: string; icon: typeof Grid3X3 }> = [
    { id: 'posts', label: 'Posts', icon: Grid3X3 },
    { id: 'videos', label: 'Videos', icon: Film },
    ...(isOwn ? [{ id: 'saved' as const, label: 'Saved', icon: Bookmark }] : []),
    { id: 'tagged', label: 'Tagged', icon: UserCheck },
  ];

  return (
    <div className="mx-auto w-full max-w-[940px] px-4 pt-4 md:pt-8 lg:px-8">
      {/* Top Bar */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {showBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2F4F8] text-[#0D1529] hover:bg-[#E7EAF0]"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 className="text-[20px] font-bold tracking-[-0.03em] text-[#0D1529]">
            {member.username}
          </h1>
        </div>
        {isOwn && (
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2F4F8] text-[#0D1529] transition hover:bg-[#E7EAF0]"
          >
            <Settings size={19} />
          </button>
        )}
      </div>

      {/* Profile Header Card */}
      <section className="rounded-3xl border border-[#EDF0F6] bg-white p-5 shadow-[0_3px_14px_rgba(13,21,41,0.03)] sm:p-7">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex justify-center sm:justify-start">
            <Avatar
              src={member.avatar}
              alt={member.name}
              size={108}
              ring={member.storyRing}
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <div>
                <h2 className="text-[21px] font-bold tracking-[-0.02em] text-[#0D1529]">
                  {member.name}
                </h2>
                <p className="text-[13.5px] font-medium text-[#7C879F]">@{member.username}</p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {isOwn ? (
                  <>
                    <button
                      type="button"
                      onClick={onOpenEdit}
                      className="rounded-full bg-[#F2F4F8] px-4 py-2 text-[13.5px] font-semibold text-[#0D1529] transition hover:bg-[#E7EAF0]"
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCompose('post')}
                      className="rounded-full bg-[#087EFF] px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-[#006CE0]"
                    >
                      New Post
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggleFollow(member.id)}
                      aria-pressed={isFollowing}
                      className={`rounded-full px-5 py-2 text-[13.5px] font-semibold transition ${
                        isFollowing
                          ? 'bg-[#EEF1F6] text-[#54617D] hover:bg-[#E2E7F0]'
                          : 'bg-[#087EFF] text-white hover:bg-[#006CE0]'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMessage(member.id)}
                      className="rounded-full bg-[#F2F4F8] px-5 py-2 text-[13.5px] font-semibold text-[#0D1529] transition hover:bg-[#E7EAF0]"
                    >
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>

            {member.bio && (
              <p className="mt-3 max-w-[560px] text-[14px] leading-[1.5] text-[#0C1239]">
                {member.bio}
              </p>
            )}

            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-[#7C879F] sm:justify-start">
              {member.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} />
                  <span>{member.location}</span>
                </span>
              )}
              {member.website && (
                <a
                  href={member.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#087EFF] hover:underline"
                >
                  <Link2 size={13} />
                  <span>{member.website.replace(/^https?:\/\//, '')}</span>
                </a>
              )}
            </div>

            {/* Stats */}
            <div className="mt-5 flex items-center justify-center gap-8 border-t border-[#EDF0F6] pt-4 sm:justify-start">
              <button
                type="button"
                onClick={() => setPanel('posts')}
                className="text-center transition hover:opacity-75 sm:text-left"
              >
                <span className="block text-[18px] font-bold tabular-nums text-[#0D1529]">
                  {counts.postsCount}
                </span>
                <span className="text-[12.5px] text-[#7C879F]">Posts</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenConnections('followers')}
                className="text-center transition hover:opacity-75 sm:text-left"
              >
                <span className="block text-[18px] font-bold tabular-nums text-[#0D1529]">
                  {counts.followersCount.toLocaleString()}
                </span>
                <span className="text-[12.5px] text-[#7C879F]">Followers</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenConnections('following')}
                className="text-center transition hover:opacity-75 sm:text-left"
              >
                <span className="block text-[18px] font-bold tabular-nums text-[#0D1529]">
                  {counts.followingCount.toLocaleString()}
                </span>
                <span className="text-[12.5px] text-[#7C879F]">Following</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Tabs */}
      <div
        role="tablist"
        aria-label="Profile gallery tabs"
        className="mt-6 flex items-center justify-center gap-2 border-b border-[#EDF0F6] pb-3 sm:justify-start"
      >
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = panel === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPanel(id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
                active
                  ? 'bg-[#E8F1FF] text-[#087EFF]'
                  : 'text-[#65718B] hover:bg-[#F2F4F8] hover:text-[#0D1529]'
              }`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Gallery Grid */}
      <div className="mt-4">
        {galleryPosts.length === 0 ? (
          <div className="rounded-3xl border border-[#EDF0F6] bg-white px-6 py-16 text-center">
            <p className="text-[16px] font-bold text-[#0D1529]">
              {panel === 'saved'
                ? 'No saved posts yet'
                : panel === 'videos'
                  ? 'No videos to show'
                  : panel === 'tagged'
                    ? 'No tagged posts yet'
                    : 'No posts yet'}
            </p>
            <p className="mt-1.5 text-[13.5px] text-[#7C879F]">
              {panel === 'saved'
                ? 'Bookmark posts from Home or Explore to revisit them here.'
                : panel === 'videos' && isOwn
                  ? 'Upload an MP4, WebM, or MOV clip to share it with your followers.'
                  : panel === 'tagged'
                    ? `Posts mentioning @${member.username} or tagging this profile will appear here.`
                    : panel === 'posts' && isOwn
                      ? 'Share your first moment with the Codexgram community.'
                      : 'Moments will appear here as they are shared.'}
            </p>
            {isOwn && (panel === 'videos' || panel === 'posts') && (
              <button
                type="button"
                onClick={() => onOpenCompose(panel === 'videos' ? 'video' : 'post')}
                className="mt-5 rounded-full bg-[#087EFF] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#006CE0]"
              >
                {panel === 'videos' ? 'Share a video' : 'Create a post'}
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="profile-gallery-grid"
            className="grid grid-cols-3 gap-2 sm:gap-3"
          >
            {galleryPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post.id)}
                aria-label={`Open post: ${post.title ?? post.caption}`}
                className="group relative aspect-square overflow-hidden rounded-xl bg-[#F2F4F8] sm:rounded-2xl"
              >
                <img
                  src={post.image}
                  alt={post.title ?? post.caption}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                />
                {post.kind === 'video' && (
                  <span className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                    <Film size={14} />
                  </span>
                )}
                {post.kind !== 'video' && post.images && post.images.length > 1 && (
                  <span className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                    <Layers size={14} />
                  </span>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-[#0D1529]/0 text-white opacity-0 transition group-hover:bg-[#0D1529]/35 group-hover:opacity-100">
                  <span className="flex items-center gap-1.5 text-[14px] font-bold">
                    <Heart size={17} className="fill-white" />
                    <span className="tabular-nums">{post.likes}</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
