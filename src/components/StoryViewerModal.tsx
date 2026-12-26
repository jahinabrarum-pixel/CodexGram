import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Send, X } from 'lucide-react';
import type { Member, StoryItem } from '../types';
import { relativeTime } from '../utils/socialRules';
import { Avatar } from './Avatar';

interface StoryViewerModalProps {
  stories: StoryItem[];
  initialStoryId: string;
  membersById: Map<string, Member>;
  currentUserId: string;
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
  onSendReply: (peerId: string, text: string) => void;
}

export function StoryViewerModal({
  stories,
  initialStoryId,
  membersById,
  currentUserId,
  onClose,
  onMarkViewed,
  onSendReply,
}: StoryViewerModalProps) {
  const initialIndex = Math.max(
    0,
    stories.findIndex((s) => s.id === initialStoryId),
  );
  const [index, setIndex] = useState(initialIndex);
  const [reply, setReply] = useState('');
  const [paused, setPaused] = useState(false);
  const [sentFeedback, setSentFeedback] = useState(false);

  const story = stories[index];
  const author = story ? membersById.get(story.authorId) : null;
  const isTyping = reply.trim().length > 0;
  const isPaused = paused || isTyping;

  useEffect(() => {
    if (story) {
      onMarkViewed(story.id);
    }
  }, [story?.id, onMarkViewed]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setTimeout(() => {
      if (index < stories.length - 1) {
        setIndex((i) => i + 1);
      } else {
        onClose();
      }
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [index, stories.length, onClose, isPaused]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && index < stories.length - 1) setIndex((i) => i + 1);
      if (e.key === 'ArrowLeft' && index > 0) setIndex((i) => i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, stories.length, onClose]);

  if (!story || !author) return null;

  function handleReplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim() || !author || author.id === currentUserId) return;
    onSendReply(author.id, reply.trim());
    setReply('');
    setSentFeedback(true);
    window.setTimeout(() => setSentFeedback(false), 1800);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D18]/92 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${author.username}'s story`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close story viewer"
        className="absolute top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25"
      >
        <X size={21} />
      </button>

      {/* Prev / Next Desktop Buttons */}
      {index > 0 && (
        <button
          type="button"
          onClick={() => setIndex((i) => i - 1)}
          aria-label="Previous story"
          className="absolute left-6 z-20 hidden h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 sm:flex"
        >
          <ChevronLeft size={24} />
        </button>
      )}
      {index < stories.length - 1 && (
        <button
          type="button"
          onClick={() => setIndex((i) => i + 1)}
          aria-label="Next story"
          className="absolute right-6 z-20 hidden h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 sm:flex"
        >
          <ChevronRight size={24} />
        </button>
      )}

      {/* Story Card */}
      <div className="relative h-full w-full overflow-hidden bg-[#0D1529] sm:h-[min(88vh,740px)] sm:max-w-[420px] sm:rounded-3xl sm:shadow-2xl">
        <img src={story.image} alt={story.caption} className="h-full w-full object-cover" />

        {/* Gradients */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/75 to-transparent" />

        {/* Progress Bars */}
        <div className="absolute inset-x-3 top-3 flex gap-1.5">
          {stories.map((s, idx) => (
            <div key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              {idx < index && <div className="h-full w-full bg-white" />}
              {idx === index && (
                <div
                  key={story.id}
                  className="h-full w-full origin-left bg-white"
                  style={{
                    animation: 'story-progress 6.5s linear forwards',
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-4 top-7 flex items-center gap-3">
          <Avatar src={author.avatar} alt={author.name} size={38} />
          <div className="min-w-0 flex-1 text-white">
            <p className="truncate text-[14px] font-bold">{author.username}</p>
            <p className="text-[11.5px] text-white/75">{relativeTime(story.createdAt)}</p>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={isPaused ? 'Resume story' : 'Pause story'}
            className="z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm hover:bg-black/55"
          >
            {isPaused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>

        {/* Tap Zones */}
        <button
          type="button"
          onClick={() => (index > 0 ? setIndex((i) => i - 1) : onClose())}
          aria-label="Previous story area"
          className="absolute inset-y-20 left-0 w-1/3 cursor-pointer"
        />
        <button
          type="button"
          onClick={() => (index < stories.length - 1 ? setIndex((i) => i + 1) : onClose())}
          aria-label="Next story area"
          className="absolute inset-y-20 right-0 w-1/3 cursor-pointer"
        />

        {/* Caption & Reply */}
        <div className="absolute inset-x-4 bottom-5 space-y-3">
          {story.caption && (
            <p className="text-[14.5px] font-medium leading-snug text-white drop-shadow">
              {story.caption}
            </p>
          )}
          {author.id !== currentUserId && (
            <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder={sentFeedback ? 'Reply sent!' : `Reply to ${author.username}...`}
                aria-label={`Reply to ${author.username}'s story`}
                className="h-11 flex-1 rounded-full border border-white/30 bg-black/35 px-4 text-[13.5px] text-white placeholder:text-white/70 backdrop-blur-sm focus:border-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!reply.trim()}
                aria-label="Send story reply"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#087EFF] text-white disabled:opacity-45"
              >
                <Send size={17} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
