import { useState } from 'react';
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import type { CommentItem, Member, PostItem, StoryItem } from '../types';
import { relativeTime } from '../utils/socialRules';
import { Avatar } from './Avatar';
import { PostMediaViewer } from './PostMediaViewer';
import { RichCaption } from './RichCaption';

interface HomeViewProps {
  currentUser: Member;
  members: Member[];
  membersById: Map<string, Member>;
  followingIds: string[];
  stories: StoryItem[];
  posts: PostItem[];
  comments: CommentItem[];
  onToggleLike: (postId: string) => void;
  onForceLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenPost: (postId: string) => void;
  onOpenProfile: (memberId: string) => void;
  onToggleFollow: (memberId: string) => void;
  onDeletePost: (postId: string) => void;
  onOpenStory: (storyId: string) => void;
  onAddStory: () => void;
  onOpenExplore: () => void;
  onOpenCompose: () => void;
  onNotify: (msg: string) => void;
}

export function HomeView({
  currentUser,
  members,
  membersById,
  followingIds,
  stories,
  posts,
  comments,
  onToggleLike,
  onForceLike,
  onToggleBookmark,
  onOpenPost,
  onOpenProfile,
  onToggleFollow,
  onDeletePost,
  onOpenStory,
  onAddStory,
  onOpenExplore,
  onOpenCompose,
  onNotify,
}: HomeViewProps) {
  const [burstPostId, setBurstPostId] = useState<string | null>(null);
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Feed shows own posts and followed members' posts, newest first
  const feedPosts = posts
    .filter((post) => post.authorId === currentUser.id || followingIds.includes(post.authorId))
    .sort((a, b) => b.createdAt - a.createdAt);

  // Group latest story per author
  const storyByAuthor = new Map<string, StoryItem>();
  for (const story of stories) {
    if (!storyByAuthor.has(story.authorId)) {
      storyByAuthor.set(story.authorId, story);
    }
  }
  const orderedStories = Array.from(storyByAuthor.values());
  const ownStory = storyByAuthor.get(currentUser.id);

  // Suggested people not yet followed
  const suggested = members
    .filter((m) => m.id !== currentUser.id && !followingIds.includes(m.id))
    .slice(0, 5);
  const sidebarSuggestions =
    suggested.length > 0
      ? suggested
      : members.filter((m) => m.id !== currentUser.id).slice(0, 5);

  function handleDoubleTap(postId: string) {
    onForceLike(postId);
    setBurstPostId(postId);
    window.setTimeout(() => {
      setBurstPostId((prev) => (prev === postId ? null : prev));
    }, 780);
  }

  function handleShare(post: PostItem, author?: Member) {
    const shareText = `${author?.username ?? 'codexgram'}: ${post.title ?? post.caption}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    onNotify('Post link copied to clipboard');
  }

  return (
    <div className="mx-auto flex w-full max-w-[1040px] justify-center gap-10 px-0 pt-0 sm:px-4 md:pt-7 lg:px-8">
      {/* Main Feed Column */}
      <div className="w-full max-w-[600px] min-w-0">
        {/* Stories Strip */}
        <section
          aria-label="Stories"
          className="no-scrollbar flex items-start gap-4 overflow-x-auto border-b border-[#EDF0F6] bg-[#FCFDFE] px-4 py-4 sm:rounded-3xl sm:border sm:bg-white sm:shadow-[0_2px_10px_rgba(13,21,41,0.03)]"
        >
          {/* Your story */}
          <div className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => (ownStory ? onOpenStory(ownStory.id) : onAddStory())}
              className="relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087EFF]"
              aria-label={ownStory ? 'View your story' : 'Add to your story'}
            >
              <Avatar
                src={currentUser.avatar}
                alt={currentUser.name}
                size={64}
                ring={ownStory ? currentUser.storyRing : undefined}
                viewed={ownStory?.viewed}
              />
              {!ownStory && (
                <span
                  className="absolute right-0 bottom-0 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-white bg-[#087EFF] text-white shadow-sm"
                  aria-hidden="true"
                >
                  <Plus size={13} strokeWidth={3} />
                </span>
              )}
            </button>
            <span className="max-w-full truncate text-[11.5px] font-medium text-[#65718B]">
              Your story
            </span>
          </div>

          {orderedStories
            .filter((s) => s.authorId !== currentUser.id)
            .map((story) => {
              const author = membersById.get(story.authorId);
              if (!author) return null;
              return (
                <div
                  key={story.id}
                  className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenStory(story.id)}
                    className="rounded-full transition hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087EFF]"
                    aria-label={`View ${author.username}'s story`}
                  >
                    <Avatar
                      src={author.avatar}
                      alt={author.name}
                      size={64}
                      ring={author.storyRing ?? ['#00BCFA', '#006DFF']}
                      viewed={story.viewed}
                    />
                  </button>
                  <span className="max-w-full truncate text-[11.5px] font-medium text-[#0D1529]">
                    {author.username.split('.')[0]}
                  </span>
                </div>
              );
            })}
        </section>

        {/* Feed Posts */}
        <div className="mt-0 flex flex-col sm:mt-6 sm:gap-6">
          {feedPosts.length === 0 ? (
            <div className="mx-4 my-8 rounded-3xl border border-[#EDF0F6] bg-white p-10 text-center">
              <p className="text-[18px] font-bold text-[#0D1529]">Your feed is quiet</p>
              <p className="mt-2 text-[14px] text-[#7C879F]">
                Follow creators in Explore or share your first moment to bring Codexgram to life.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenExplore}
                  className="rounded-full bg-[#087EFF] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#006CE0]"
                >
                  Discover people
                </button>
                <button
                  type="button"
                  onClick={onOpenCompose}
                  className="rounded-full bg-[#F2F4F8] px-5 py-2.5 text-[14px] font-semibold text-[#0D1529] transition hover:bg-[#E7EAF0]"
                >
                  Create a post
                </button>
              </div>
            </div>
          ) : (
            feedPosts.map((post) => {
              const author = membersById.get(post.authorId);
              if (!author) return null;
              const postComments = comments.filter((c) => c.postId === post.id);
              const isOwn = post.authorId === currentUser.id;
              const menuOpen = menuPostId === post.id;
              const confirmDelete = confirmDeleteId === post.id;

              return (
                <article
                  key={post.id}
                  data-testid={`feed-post-${post.id}`}
                  className="border-b border-[#EDF0F6] bg-white sm:overflow-hidden sm:rounded-3xl sm:border sm:shadow-[0_4px_18px_rgba(13,21,41,0.04)]"
                >
                  {/* Post Header */}
                  <div className="flex items-center gap-3 px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(author.id)}
                      className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#087EFF]"
                      aria-label={`View ${author.username}'s profile`}
                    >
                      <Avatar
                        src={author.avatar}
                        alt={author.name}
                        size={40}
                        ring={storyByAuthor.has(author.id) ? author.storyRing : undefined}
                        viewed={storyByAuthor.get(author.id)?.viewed}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(author.id)}
                          className="truncate text-[14.5px] font-bold tracking-[-0.02em] text-[#0D1529] hover:text-[#087EFF]"
                        >
                          {author.username}
                        </button>
                        <span className="text-[12px] text-[#8190B3]">
                          · {relativeTime(post.createdAt)}
                        </span>
                      </div>
                      {post.location && (
                        <p className="flex items-center gap-1 truncate text-[12px] text-[#7C879F]">
                          <MapPin size={11} className="shrink-0" />
                          <span className="truncate">{post.location}</span>
                        </p>
                      )}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuPostId(menuOpen ? null : post.id);
                          setConfirmDeleteId(null);
                        }}
                        aria-label={`More options for ${author.username}'s post`}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-[#65718B] transition hover:bg-[#F2F4F8] hover:text-[#0D1529]"
                      >
                        <MoreHorizontal size={19} />
                      </button>

                      {menuOpen && (
                        <div className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-2xl border border-[#EDF0F6] bg-white p-1.5 shadow-[0_12px_28px_rgba(13,21,41,0.12)]">
                          <button
                            type="button"
                            onClick={() => {
                              setMenuPostId(null);
                              onOpenPost(post.id);
                            }}
                            className="flex w-full items-center rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-[#0D1529] hover:bg-[#F2F4F8]"
                          >
                            View post & comments
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuPostId(null);
                              onOpenProfile(author.id);
                            }}
                            className="flex w-full items-center rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-[#0D1529] hover:bg-[#F2F4F8]"
                          >
                            Go to profile
                          </button>
                          {isOwn && !confirmDelete && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(post.id)}
                              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium text-[#C4324C] hover:bg-[#FFF1F3]"
                            >
                              <Trash2 size={14} />
                              <span>Delete post</span>
                            </button>
                          )}
                          {isOwn && confirmDelete && (
                            <div className="mt-1 rounded-xl bg-[#FFF1F3] p-2">
                              <p className="mb-1.5 text-[12px] font-medium text-[#9F1D35]">
                                Delete this post?
                              </p>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeletePost(post.id);
                                    setMenuPostId(null);
                                    setConfirmDeleteId(null);
                                    onNotify('Post deleted');
                                  }}
                                  className="flex-1 rounded-lg bg-[#C4324C] px-2 py-1 text-[12px] font-semibold text-white"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="flex-1 rounded-lg bg-white px-2 py-1 text-[12px] font-medium text-[#0D1529]"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Post Media */}
                  <div className="cursor-pointer">
                    <PostMediaViewer
                      post={post}
                      showHeartBurst={burstPostId === post.id}
                      onDoubleClick={() => handleDoubleTap(post.id)}
                    />
                  </div>

                  {/* Actions & Caption */}
                  <div className="px-4 pt-3 pb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => onToggleLike(post.id)}
                          aria-label={
                            post.likedByMe
                              ? `Unlike ${author.username}'s post`
                              : `Like ${author.username}'s post`
                          }
                          aria-pressed={post.likedByMe}
                          className="flex items-center gap-1.5 text-[14px] font-semibold transition active:scale-90"
                        >
                          <Heart
                            size={22}
                            strokeWidth={2}
                            className={
                              post.likedByMe
                                ? 'fill-[#FF244E] text-[#FF244E]'
                                : 'text-[#0D1529] hover:text-[#FF244E]'
                            }
                          />
                          <span className="tabular-nums text-[#0D1529]">{post.likes}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenPost(post.id)}
                          aria-label={`Comment on ${author.username}'s post`}
                          className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0D1529] transition hover:text-[#087EFF]"
                        >
                          <MessageCircle size={21} strokeWidth={2} />
                          <span className="tabular-nums">{postComments.length}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShare(post, author)}
                          aria-label={`Share ${author.username}'s post`}
                          className="flex items-center text-[#0D1529] transition hover:text-[#087EFF]"
                        >
                          <Send size={19} strokeWidth={2} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onToggleBookmark(post.id);
                          onNotify(post.bookmarked ? 'Removed from saved' : 'Saved to profile');
                        }}
                        aria-label={post.bookmarked ? 'Remove bookmark' : 'Save post'}
                        aria-pressed={post.bookmarked}
                        className="text-[#0D1529] transition hover:text-[#087EFF] active:scale-90"
                      >
                        <Bookmark
                          size={21}
                          strokeWidth={2}
                          className={post.bookmarked ? 'fill-[#087EFF] text-[#087EFF]' : ''}
                        />
                      </button>
                    </div>

                    <div className="mt-2.5 space-y-1">
                      {post.title && (
                        <p className="text-[14.5px] font-semibold tracking-[-0.015em] text-[#0C1239]">
                          {post.title}
                        </p>
                      )}
                      <p className="text-[14px] leading-[1.45] text-[#0C1239]">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(author.id)}
                          className="mr-1.5 font-bold hover:text-[#087EFF]"
                        >
                          {author.username}
                        </button>
                        <RichCaption
                          text={post.caption}
                          members={members}
                          onOpenProfile={onOpenProfile}
                          onOpenExplore={onOpenExplore}
                        />
                      </p>
                      {post.tags.length > 0 && (
                        <p className="flex flex-wrap gap-x-2 pt-0.5 text-[13px] font-medium text-[#087EFF]">
                          {post.tags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={onOpenExplore}
                              className="hover:underline"
                            >
                              #{tag}
                            </button>
                          ))}
                        </p>
                      )}
                    </div>

                    {postComments.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenPost(post.id)}
                        className="mt-2 text-[13px] font-medium text-[#7C879F] hover:text-[#0D1529]"
                      >
                        View {postComments.length === 1 ? '1 comment' : `all ${postComments.length} comments`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Desktop Right Sidebar */}
      <aside className="hidden w-[300px] shrink-0 xl:block">
        <div className="sticky top-7 space-y-5">
          {/* Current User Card */}
          <div className="flex items-center gap-3 rounded-3xl border border-[#EDF0F6] bg-white p-4 shadow-[0_2px_10px_rgba(13,21,41,0.025)]">
            <button
              type="button"
              onClick={() => onOpenProfile(currentUser.id)}
              aria-label="Open your profile"
            >
              <Avatar src={currentUser.avatar} alt={currentUser.name} size={50} />
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onOpenProfile(currentUser.id)}
                className="block truncate text-[14.5px] font-bold text-[#0D1529] hover:text-[#087EFF]"
              >
                {currentUser.username}
              </button>
              <p className="truncate text-[13px] text-[#7C879F]">{currentUser.name}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenProfile(currentUser.id)}
              className="rounded-full bg-[#E8F1FF] px-3 py-1.5 text-[12px] font-semibold text-[#087EFF] transition hover:bg-[#DCEAFF]"
            >
              Profile
            </button>
          </div>

          {/* Suggested For You */}
          <div className="rounded-3xl border border-[#EDF0F6] bg-white p-4 shadow-[0_2px_10px_rgba(13,21,41,0.025)]">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="text-[13.5px] font-bold text-[#0D1529]">Suggested for you</h2>
              <button
                type="button"
                onClick={onOpenExplore}
                className="text-[12.5px] font-semibold text-[#087EFF] hover:underline"
              >
                See all
              </button>
            </div>
            <div className="space-y-3">
              {sidebarSuggestions.length === 0 ? (
                <p className="py-2 text-[12.5px] text-[#7C879F]">
                  No other members yet. Invite friends to join Codexgram.
                </p>
              ) : (
                sidebarSuggestions.map((person) => {
                  const isFollowing = followingIds.includes(person.id);
                  return (
                    <div key={person.id} className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(person.id)}
                        aria-label={`View ${person.username}`}
                      >
                        <Avatar src={person.avatar} alt={person.name} size={40} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(person.id)}
                          className="block truncate text-[13.5px] font-semibold text-[#0D1529] hover:text-[#087EFF]"
                        >
                          {person.username}
                        </button>
                        <p className="truncate text-[11.5px] text-[#7C879F]">{person.topic}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleFollow(person.id)}
                        className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${
                          isFollowing
                            ? 'bg-[#EEF1F6] text-[#54617D] hover:bg-[#E2E7F0]'
                            : 'bg-[#087EFF] text-white hover:bg-[#006CE0]'
                        }`}
                      >
                        {isFollowing ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
