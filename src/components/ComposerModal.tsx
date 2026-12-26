import { useState } from 'react';
import {
  Film,
  Layers,
  Link2,
  MapPin,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { ExploreTopic, Member } from '../types';
import { EXPLORE_TOPICS } from '../utils/socialRules';
import { Avatar } from './Avatar';

const POST_TOPICS = EXPLORE_TOPICS.filter(
  (t): t is Exclude<ExploreTopic, 'All'> => t !== 'All',
);

function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface ComposerModalProps {
  initialMode: 'post' | 'story' | 'video';
  members: Member[];
  currentUserId: string;
  onClose: () => void;
  onPublishPost: (input: {
    image: string;
    images?: string[];
    videoUrl?: string;
    kind?: 'image' | 'video';
    caption: string;
    location: string;
    topic: Exclude<ExploreTopic, 'All'>;
    taggedUserIds?: string[];
  }) => void;
  onPublishStory: (input: { image: string; caption: string }) => void;
}

export function ComposerModal({
  initialMode,
  members,
  currentUserId,
  onClose,
  onPublishPost,
  onPublishStory,
}: ComposerModalProps) {
  const [mode, setMode] = useState<'post' | 'story' | 'video'>(initialMode);
  const [urlInput, setUrlInput] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [topic, setTopic] = useState<Exclude<ExploreTopic, 'All'>>('Travel');
  const [taggedIds, setTaggedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const taggableMembers = members.filter((m) => m.id !== currentUserId);
  const previewImage = images[0] ?? '';

  function handleAddImageUrl() {
    const trimmed = urlInput.trim();
    if (!isValidHttpUrl(trimmed)) {
      setError('Enter a valid https:// or http:// image URL.');
      return;
    }
    if (trimmed.length > 500) {
      setError('Image URL must be 500 characters or fewer.');
      return;
    }
    if (mode === 'story') {
      setImages([trimmed]);
    } else {
      if (images.length >= 5) {
        setError('You can include up to 5 photos per carousel.');
        return;
      }
      if (!images.includes(trimmed)) {
        setImages((prev) => [...prev, trimmed]);
      }
    }
    setUrlInput('');
    setError(null);
  }

  function handleRemoveImage(url: string) {
    setImages((prev) => prev.filter((item) => item !== url));
  }

  function toggleTaggedMember(memberId: string) {
    setTaggedIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'video') {
      const cleanVideo = videoUrl.trim();
      const cleanPoster = posterUrl.trim();
      if (!isValidHttpUrl(cleanVideo) || cleanVideo.length > 500) {
        setError('Enter a valid HTTPS video URL (under 500 characters).');
        return;
      }
      if (!isValidHttpUrl(cleanPoster) || cleanPoster.length > 500) {
        setError('Enter a valid HTTPS cover image URL (under 500 characters).');
        return;
      }
      if (!caption.trim()) {
        setError('Write a short caption before sharing your video.');
        return;
      }
      onPublishPost({
        image: cleanPoster,
        videoUrl: cleanVideo,
        kind: 'video',
        caption,
        location,
        topic,
        taggedUserIds: taggedIds,
      });
      onClose();
      return;
    }

    const finalImages =
      images.length > 0
        ? images
        : isValidHttpUrl(urlInput.trim()) && urlInput.trim().length <= 500
          ? [urlInput.trim()]
          : [];

    if (finalImages.length === 0) {
      setError('Add at least one valid image URL first.');
      return;
    }
    if (mode === 'post' && !caption.trim()) {
      setError('Write a short caption before sharing your post.');
      return;
    }
    if (mode === 'post') {
      onPublishPost({
        image: finalImages[0],
        images: finalImages,
        kind: 'image',
        caption,
        location,
        topic,
        taggedUserIds: taggedIds,
      });
    } else {
      onPublishStory({ image: finalImages[0], caption });
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E29]/55 p-0 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'story' ? 'Add Story' : mode === 'video' ? 'Share Video' : 'Create Post'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-white sm:h-auto sm:max-h-[90vh] sm:max-w-[560px] sm:rounded-3xl sm:shadow-[0_24px_60px_rgba(9,14,41,0.28)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#EDF0F6] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2F4F8] text-[#0D1529] hover:bg-[#E7EAF0]"
          >
            <X size={18} />
          </button>

          <div
            role="tablist"
            aria-label="Composer mode"
            className="flex rounded-full bg-[#F2F4F8] p-1"
          >
            {(['post', 'video', 'story'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mode === tab}
                onClick={() => {
                  setMode(tab);
                  setError(null);
                }}
                className={`rounded-full px-3.5 py-1 text-[13px] font-semibold capitalize transition ${
                  mode === tab
                    ? 'bg-white text-[#0D1529] shadow-sm'
                    : 'text-[#65718B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-full bg-[#087EFF] px-4 py-1.5 text-[13.5px] font-semibold text-white hover:bg-[#006CE0]"
          >
            Share
          </button>
        </div>

        {/* Body */}
        <form id="composer-form" onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto px-5 py-3.5">
          {error && (
            <div
              role="alert"
              className="mb-3 rounded-2xl border border-[#FFD0DA] bg-[#FFF1F3] px-4 py-2.5 text-[13px] font-medium text-[#C4324C]"
            >
              {error}
            </div>
          )}

          {mode === 'video' ? (
            <div className="mb-3.5 space-y-3">
              {isValidHttpUrl(videoUrl) && (
                <div className="relative aspect-[16/9] max-h-[220px] w-full overflow-hidden rounded-2xl bg-black">
                  <video
                    src={videoUrl.trim()}
                    poster={isValidHttpUrl(posterUrl) ? posterUrl.trim() : undefined}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#65718B]">
                  <Film size={14} />
                  <span>Video URL (MP4 / WebM)</span>
                </span>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://example.com/clip.mp4"
                  maxLength={500}
                  className="h-10 w-full rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#65718B]">
                  <Link2 size={14} />
                  <span>Cover Image URL</span>
                </span>
                <input
                  type="url"
                  value={posterUrl}
                  onChange={(e) => {
                    setPosterUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://example.com/cover.jpg"
                  maxLength={500}
                  className="h-10 w-full rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
                />
              </label>
            </div>
          ) : (
            <div className="mb-3.5 space-y-3">
              {previewImage && (
                <div className="relative aspect-[16/9] max-h-[220px] w-full overflow-hidden rounded-2xl bg-[#F2F4F8]">
                  <img
                    src={previewImage}
                    alt="Post preview"
                    className="h-full w-full object-cover"
                  />
                  {mode === 'post' && images.length > 1 && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-sm">
                      <Layers size={13} />
                      <span>{images.length} photos</span>
                    </span>
                  )}
                </div>
              )}

              <div>
                <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#65718B]">
                  <Link2 size={14} />
                  <span>
                    {mode === 'story' ? 'Story image URL' : 'Image URL (add 1–5 for a carousel)'}
                  </span>
                </span>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="https://example.com/photo.jpg"
                    maxLength={500}
                    className="h-10 flex-1 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-[#E8F1FF] px-4 text-[13px] font-semibold text-[#087EFF] hover:bg-[#DCEAFF]"
                  >
                    <Plus size={15} />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {images.length > 0 && (
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {images.map((url, idx) => (
                    <div key={url} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E7EAF0]">
                      <img src={url} alt={`Photo ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(url)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Caption */}
          <label className="mb-3 block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
              {mode === 'story' ? 'Story note (optional)' : 'Caption (supports @mentions and #hashtags)'}
            </span>
            <textarea
              value={caption}
              onChange={(e) => {
                setCaption(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                mode === 'story'
                  ? 'Add a quick note to your story...'
                  : 'Write a caption... use @username or #topic'
              }
              rows={2}
              maxLength={400}
              className="w-full resize-none rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 py-3 text-[14px] text-[#0D1529] placeholder:text-[#8A90A7] focus:border-[#087EFF] focus:bg-white focus:outline-none"
            />
          </label>

          {mode !== 'story' && (
            <>
              {/* Location */}
              <label className="mb-3 block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                  Location
                </span>
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 focus-within:border-[#087EFF] focus-within:bg-white">
                  <MapPin size={16} className="shrink-0 text-[#65718B]" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Add a location"
                    maxLength={80}
                    className="h-10 w-full bg-transparent text-[14px] text-[#0D1529] focus:outline-none"
                  />
                </div>
              </label>

              {/* Tag People (only when real members exist) */}
              {taggableMembers.length > 0 && (
                <div className="mb-3">
                  <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[#65718B]">
                    <Users size={14} />
                    <span>Tag people</span>
                  </span>
                  <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                    {taggableMembers.slice(0, 10).map((person) => {
                      const selected = taggedIds.includes(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => toggleTaggedMember(person.id)}
                          aria-pressed={selected}
                          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition ${
                            selected
                              ? 'border-[#087EFF] bg-[#E8F1FF] text-[#087EFF]'
                              : 'border-[#E7EAF0] bg-white text-[#54617D] hover:bg-[#F2F4F8]'
                          }`}
                        >
                          <Avatar src={person.avatar} alt={person.name} size={20} />
                          <span>{person.username}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Topic */}
              <div>
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                  Topic
                </span>
                <div className="flex flex-wrap gap-2">
                  {POST_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopic(t)}
                      className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                        topic === t
                          ? 'bg-[#087EFF] text-white'
                          : 'bg-[#EEF1F6] text-[#54617D] hover:bg-[#E2E7F0]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </form>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-[#EDF0F6] bg-white px-5 py-3">
          <button
            type="submit"
            form="composer-form"
            className="h-11 w-full rounded-full bg-[#087EFF] text-[14.5px] font-semibold text-white shadow-[0_6px_16px_rgba(8,126,255,0.24)] transition hover:bg-[#006CE0]"
          >
            {mode === 'story' ? 'Share to Story' : mode === 'video' ? 'Share Video' : 'Share Post'}
          </button>
        </div>
      </div>
    </div>
  );
}
