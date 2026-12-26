import { useMemo, useState } from 'react';
import { ChevronRight, Film, Heart, Layers, Search, X } from 'lucide-react';
import type { ExploreTopic, Member, PostItem } from '../types';
import {
  EXPLORE_TOPICS,
  filterExplorePosts,
  filterMembers,
} from '../utils/socialRules';
import { Avatar } from './Avatar';

interface ExploreViewProps {
  currentUserId: string;
  members: Member[];
  membersById: Map<string, Member>;
  followingIds: string[];
  posts: PostItem[];
  onToggleLike: (postId: string) => void;
  onToggleFollow: (memberId: string) => void;
  onOpenPost: (postId: string) => void;
  onOpenProfile: (memberId: string) => void;
}

export function ExploreView({
  currentUserId,
  members,
  membersById,
  followingIds,
  posts,
  onToggleLike,
  onToggleFollow,
  onOpenPost,
  onOpenProfile,
}: ExploreViewProps) {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<ExploreTopic>('All');
  const [showAllPeople, setShowAllPeople] = useState(false);

  const otherMembers = useMemo(
    () => members.filter((m) => m.id !== currentUserId),
    [members, currentUserId],
  );

  const filteredPeople = useMemo(
    () => filterMembers(otherMembers, query),
    [otherMembers, query],
  );

  const visiblePeople = showAllPeople ? filteredPeople : filteredPeople.slice(0, 6);

  const filteredPosts = useMemo(
    () => filterExplorePosts(posts, membersById, topic, query),
    [posts, membersById, topic, query],
  );

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 pt-4 md:pt-7 lg:px-8">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[#0D1529]">
            Explore
          </h1>
          <p className="text-[13.5px] text-[#7C879F]">
            Discover moments, topics, and creators across Codexgram
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-[320px]">
          <Search
            size={17}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7C879F]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, posts, or topics..."
            aria-label="Search people, posts, or topics"
            className="h-11 w-full rounded-full border border-[#E7EAF0] bg-[#F2F4F8] pr-9 pl-10 text-[14px] text-[#0D1529] placeholder:text-[#7C879F] transition focus:border-[#087EFF] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-0.5 text-[#7C879F] hover:bg-[#E7EAF0] hover:text-[#0D1529]"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Suggested For You Strip */}
      <section aria-label="Suggested people" className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#0D1529]">
            Suggested for you
          </h2>
          {filteredPeople.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllPeople((prev) => !prev)}
              className="flex items-center gap-0.5 text-[13px] font-semibold text-[#087EFF] hover:underline"
            >
              <span>{showAllPeople ? 'Show less' : 'See all'}</span>
              <ChevronRight size={14} />
            </button>
          )}
        </div>

        {visiblePeople.length === 0 ? (
          <p className="rounded-2xl border border-[#EDF0F6] bg-white px-4 py-5 text-center text-[13.5px] text-[#7C879F]">
            {query.trim()
              ? `No creators match “${query}”.`
              : 'No other creators yet. Invite friends to join Codexgram.'}
          </p>
        ) : (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:overflow-visible">
            {visiblePeople.map((person) => {
              const isFollowing = followingIds.includes(person.id);
              return (
                <div
                  key={person.id}
                  className="flex w-[132px] shrink-0 flex-col items-center rounded-2xl border border-[#EDF0F6] bg-white p-3.5 text-center shadow-[0_2px_8px_rgba(13,21,41,0.03)] sm:w-auto"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(person.id)}
                    aria-label={`View ${person.username}`}
                    className="rounded-full transition hover:scale-[1.04]"
                  >
                    <Avatar src={person.avatar} alt={person.name} size={56} online={person.isOnline} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProfile(person.id)}
                    className="mt-2 w-full truncate text-[12.5px] font-bold text-[#0D1529] hover:text-[#087EFF]"
                  >
                    {person.username}
                  </button>
                  <p className="mb-2.5 w-full truncate text-[11px] text-[#7C879F]">
                    {person.topic}
                  </p>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(person.id)}
                    aria-pressed={isFollowing}
                    className={`w-full rounded-full py-1.5 text-[12px] font-semibold transition ${
                      isFollowing
                        ? 'bg-[#EEF1F6] text-[#54617D] hover:bg-[#E2E7F0]'
                        : 'bg-[#087EFF] text-white hover:bg-[#006CE0]'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Topic Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter by topic"
        className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1"
      >
        {EXPLORE_TOPICS.map((item) => {
          const active = topic === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTopic(item)}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                active
                  ? 'bg-[#087EFF] text-white shadow-[0_4px_12px_rgba(8,126,255,0.22)]'
                  : 'bg-[#EEF1F6] text-[#54617D] hover:bg-[#E3E8F0]'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* 3-Column Visual Grid */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl border border-[#EDF0F6] bg-white px-6 py-16 text-center">
          <p className="text-[16px] font-bold text-[#0D1529]">No posts found</p>
          <p className="mt-1.5 text-[13.5px] text-[#7C879F]">
            Try a different search term or switch back to All topics.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTopic('All');
            }}
            className="mt-4 rounded-full bg-[#E8F1FF] px-4 py-2 text-[13px] font-semibold text-[#087EFF] hover:bg-[#DCEAFF]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div
          data-testid="explore-grid"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"
        >
          {filteredPosts.map((post) => {
            const author = membersById.get(post.authorId);
            if (!author) return null;
            return (
              <div
                key={post.id}
                className="group overflow-hidden rounded-2xl border border-[#EDF0F6] bg-white shadow-[0_3px_10px_rgba(20,35,60,0.05)] transition hover:shadow-[0_8px_22px_rgba(20,35,60,0.1)]"
              >
                <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#F2F4F8]">
                  <button
                    type="button"
                    onClick={() => onOpenPost(post.id)}
                    className="block h-full w-full focus:outline-none"
                    aria-label={`Open ${post.title ?? post.caption} by ${author.username}`}
                  >
                    <img
                      src={post.image}
                      alt={post.title ?? post.caption}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  {/* Gradient overlay for legible chips */}
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45"
                    aria-hidden="true"
                  />

                  {/* Top Author Pill */}
                  <button
                    type="button"
                    onClick={() => onOpenProfile(author.id)}
                    className="absolute top-2.5 left-2.5 flex max-w-[74%] items-center gap-1.5 rounded-full bg-black/25 py-1 pr-2.5 pl-1 text-white backdrop-blur-sm transition hover:bg-black/40"
                    aria-label={`View ${author.username}`}
                  >
                    <img
                      src={author.avatar}
                      alt=""
                      className="h-5 w-5 rounded-full border border-white/80 object-cover"
                    />
                    <span className="truncate text-[11.5px] font-semibold">
                      {author.username}
                    </span>
                  </button>

                  {post.kind === 'video' && (
                    <span
                      aria-label="Video post"
                      className="pointer-events-none absolute top-2.5 right-2.5 flex h-6.5 w-6.5 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
                    >
                      <Film size={13} />
                    </span>
                  )}
                  {post.kind !== 'video' && post.images && post.images.length > 1 && (
                    <span
                      aria-label={`${post.images.length} photos`}
                      className="pointer-events-none absolute top-2.5 right-2.5 flex h-6.5 w-6.5 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
                    >
                      <Layers size={13} />
                    </span>
                  )}

                  {/* Bottom Like Action */}
                  <button
                    type="button"
                    onClick={() => onToggleLike(post.id)}
                    aria-label={
                      post.likedByMe
                        ? `Unlike ${post.title ?? post.caption}`
                        : `Like ${post.title ?? post.caption}`
                    }
                    aria-pressed={post.likedByMe}
                    className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-sm transition hover:bg-black/40"
                  >
                    <Heart
                      size={14}
                      className={
                        post.likedByMe ? 'fill-[#FF4565] text-[#FF4565]' : 'text-white'
                      }
                    />
                    <span className="tabular-nums">{post.likes}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPost(post.id)}
                  className="block w-full px-3 py-2.5 text-left"
                >
                  <p className="line-clamp-2 text-[12.5px] leading-[1.35] font-medium text-[#0D1529]">
                    {post.title ?? post.caption}
                  </p>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
