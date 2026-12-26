import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Bookmark,
  Heart,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import type { CommentItem, CommentSortOrder, Member, PostItem } from '../types';
import { relativeTime, sortComments } from '../utils/socialRules';
import { Avatar } from './Avatar';
import { PostMediaViewer } from './PostMediaViewer';
import { RichCaption } from './RichCaption';

interface PostDetailModalProps {
  post: PostItem;
  author: Member;
  currentUser: Member;
  membersById: Map<string, Member>;
  comments: CommentItem[];
  onClose: () => void;
  onTogglePostLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onToggleCommentLike: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  onOpenProfile: (memberId: string) => void;
}

export function PostDetailModal({
  post,
  author,
  currentUser,
  membersById,
  comments,
  onClose,
  onTogglePostLike,
  onToggleBookmark,
  onDeletePost,
  onAddComment,
  onToggleCommentLike,
  onDeleteComment,
  onOpenProfile,
}: PostDetailModalProps) {
  const [text, setText] = useState('');
  const [order, setOrder] = useState<CommentSortOrder>('desc');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const sortedComments = sortComments(comments, order);
  const isOwnPost = post.authorId === currentUser.id;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onAddComment(post.id, text);
    setText('');
    setReplyingTo(null);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E29]/60 p-0 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Post by ${author.username}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-white sm:h-[min(86vh,720px)] sm:max-w-[980px] sm:flex-row sm:rounded-3xl sm:shadow-[0_24px_60px_rgba(9,14,41,0.3)]">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close post"
          className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0D1529] shadow-sm backdrop-blur-sm transition hover:bg-white"
        >
          <X size={19} />
        </button>

        {/* Left Image / Carousel / Video Column */}
        <div className="relative flex max-h-[42vh] w-full shrink-0 items-center justify-center bg-[#0C1239] sm:max-h-none sm:w-[54%]">
          <PostMediaViewer
            post={post}
            aspectClass="h-full w-full min-h-[260px]"
            darkBg
          />
        </div>

        {/* Right Details & Comments Column */}
        <div className="flex min-h-0 flex-1 flex-col bg-white">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-[#EDF0F6] px-4 py-3.5 pr-14">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile(author.id);
              }}
              aria-label={`View ${author.username}`}
            >
              <Avatar src={author.avatar} alt={author.name} size={40} />
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProfile(author.id);
                }}
                className="truncate text-[14.5px] font-bold text-[#0D1529] hover:text-[#087EFF]"
              >
                {author.username}
              </button>
              {post.location && (
                <p className="flex items-center gap-1 truncate text-[12px] text-[#7C879F]">
                  <MapPin size={11} />
                  <span>{post.location}</span>
                </p>
              )}
            </div>
            {isOwnPost && !confirmDeletePost && (
              <button
                type="button"
                onClick={() => setConfirmDeletePost(true)}
                aria-label="Delete post"
                className="rounded-full p-2 text-[#C4324C] hover:bg-[#FFF1F3]"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>

          {confirmDeletePost && (
            <div className="flex items-center justify-between border-b border-[#FFD6DE] bg-[#FFF1F3] px-4 py-2.5 text-[13px]">
              <span className="font-medium text-[#9F1D35]">Delete this post permanently?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeletePost(post.id);
                    onClose();
                  }}
                  className="rounded-full bg-[#C4324C] px-3 py-1 text-[12px] font-semibold text-white"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeletePost(false)}
                  className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-[#0D1529]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Scrollable Caption + Comments */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {/* Caption Block */}
            <div className="mb-4 flex gap-3 pb-4 border-b border-[#EDF0F6]">
              <Avatar src={author.avatar} alt={author.name} size={36} />
              <div className="min-w-0 flex-1 space-y-1">
                {post.title && (
                  <p className="text-[14.5px] font-bold text-[#0C1239]">{post.title}</p>
                )}
                <p className="text-[14px] leading-relaxed text-[#0C1239]">
                  <span className="mr-1.5 font-bold">{author.username}</span>
                  <RichCaption
                    text={post.caption}
                    members={Array.from(membersById.values())}
                    onOpenProfile={(id) => {
                      onClose();
                      onOpenProfile(id);
                    }}
                  />
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[12px] text-[#8190B3]">
                  <span>{relativeTime(post.createdAt)}</span>
                  {post.tags.map((tag) => (
                    <span key={tag} className="font-medium text-[#087EFF]">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Post Quick Actions */}
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onTogglePostLike(post.id)}
                  aria-label={post.likedByMe ? 'Unlike post' : 'Like post'}
                  aria-pressed={post.likedByMe}
                  className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0D1529]"
                >
                  <Heart
                    size={21}
                    className={
                      post.likedByMe ? 'fill-[#FF244E] text-[#FF244E]' : 'text-[#0D1529]'
                    }
                  />
                  <span className="tabular-nums">{post.likes}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleBookmark(post.id)}
                  aria-label={post.bookmarked ? 'Remove bookmark' : 'Save post'}
                  aria-pressed={post.bookmarked}
                  className="text-[#0D1529]"
                >
                  <Bookmark
                    size={20}
                    className={post.bookmarked ? 'fill-[#087EFF] text-[#087EFF]' : ''}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                className="flex items-center gap-1.5 rounded-full bg-[#F2F4F8] px-3 py-1.5 text-[12px] font-semibold text-[#65718B] transition hover:bg-[#E7EAF0]"
              >
                <ArrowDownUp size={13} />
                <span>{order === 'desc' ? 'Newest' : 'Oldest'}</span>
              </button>
            </div>

            {/* Comments Header */}
            <h3 className="mb-3 text-[14px] font-bold text-[#0C1239]">
              Comments ({sortedComments.length})
            </h3>

            {sortedComments.length === 0 ? (
              <p className="py-6 text-center text-[13.5px] text-[#7C879F]">
                Start the conversation.
              </p>
            ) : (
              <div className="space-y-4">
                {sortedComments.map((comment) => {
                  const commenter = membersById.get(comment.authorId);
                  if (!commenter) return null;
                  const isOwnComment = comment.authorId === currentUser.id;
                  return (
                    <div key={comment.id} className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProfile(commenter.id);
                        }}
                        aria-label={`View ${commenter.username}`}
                      >
                        <Avatar src={commenter.avatar} alt={commenter.name} size={36} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenProfile(commenter.id);
                            }}
                            className="truncate text-[13.5px] font-bold text-[#0C1239] hover:text-[#087EFF]"
                          >
                            {commenter.username}
                          </button>
                          <span className="text-[11.5px] text-[#8190B3]">
                            {relativeTime(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[13.5px] leading-[1.4] text-[#0C1239]">
                          {comment.text}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-[12px] font-medium text-[#8190B3]">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingTo(commenter.username);
                              setText(`@${commenter.username} `);
                              inputRef.current?.focus();
                            }}
                            className="hover:text-[#0D1529]"
                          >
                            Reply
                          </button>
                          {comment.likes > 0 && (
                            <span className="tabular-nums">{comment.likes} likes</span>
                          )}
                          {isOwnComment && (
                            <button
                              type="button"
                              onClick={() => onDeleteComment(comment.id)}
                              className="text-[#C4324C] hover:underline"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleCommentLike(comment.id)}
                        aria-label={comment.likedByMe ? 'Unlike comment' : 'Like comment'}
                        aria-pressed={comment.likedByMe}
                        className="mt-1 p-1"
                      >
                        <Heart
                          size={15}
                          className={
                            comment.likedByMe
                              ? 'fill-[#FF244E] text-[#FF244E]'
                              : 'text-[#8190B3] hover:text-[#FF244E]'
                          }
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Comment Composer */}
          <div className="border-t border-[#EDF0F6] bg-white px-4 py-3">
            {replyingTo && (
              <div className="mb-2 flex items-center justify-between text-[12px] text-[#7C879F]">
                <span>Replying to @{replyingTo}</span>
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(null);
                    setText('');
                  }}
                  aria-label="Cancel reply"
                  className="rounded-full p-0.5 hover:bg-[#F2F4F8]"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
              <Avatar src={currentUser.avatar} alt={currentUser.name} size={34} />
              <input
                ref={inputRef}
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add a comment..."
                aria-label="Add a comment"
                maxLength={500}
                className="h-10 flex-1 rounded-full border border-[#E5EAF5] bg-[#F5F6FA] px-4 text-[14px] text-[#0C1239] placeholder:text-[#8796B8] focus:border-[#087EFF] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim()}
                className="h-10 rounded-2xl bg-[#087EFF] px-4 text-[14px] font-semibold text-white transition hover:bg-[#006CE0] disabled:opacity-45"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
