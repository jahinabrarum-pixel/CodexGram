import { useState } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import type { PostItem } from '../types';
import { getPostMediaList } from '../utils/socialRules';

interface PostMediaViewerProps {
  post: PostItem;
  aspectClass?: string;
  showHeartBurst?: boolean;
  onDoubleClick?: () => void;
  darkBg?: boolean;
}

export function PostMediaViewer({
  post,
  aspectClass = 'aspect-[4/3.6]',
  showHeartBurst = false,
  onDoubleClick,
  darkBg = false,
}: PostMediaViewerProps) {
  const mediaList = getPostMediaList(post);
  const [index, setIndex] = useState(0);
  const safeIndex = Math.min(index, mediaList.length - 1);
  const hasCarousel = post.kind !== 'video' && mediaList.length > 1;

  return (
    <div
      className={`relative w-full overflow-hidden select-none ${aspectClass} ${
        darkBg ? 'bg-[#0C1239]' : 'bg-[#F2F4F8]'
      }`}
      onDoubleClick={onDoubleClick}
    >
      {post.kind === 'video' && post.videoUrl ? (
        <video
          src={post.videoUrl}
          controls
          playsInline
          className="h-full w-full bg-black object-contain"
        />
      ) : (
        <img
          src={mediaList[safeIndex]}
          alt={post.title ?? post.caption}
          className="h-full w-full object-cover"
        />
      )}

      {hasCarousel && (
        <>
          <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[11.5px] font-semibold tabular-nums text-white backdrop-blur-sm">
            {safeIndex + 1}/{mediaList.length}
          </span>

          {safeIndex > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIndex((i) => Math.max(0, i - 1));
              }}
              aria-label="Previous photo"
              className="absolute top-1/2 left-3 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#0D1529] shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronLeft size={18} />
            </button>
          )}

          {safeIndex < mediaList.length - 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIndex((i) => Math.min(mediaList.length - 1, i + 1));
              }}
              aria-label="Next photo"
              className="absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#0D1529] shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronRight size={18} />
            </button>
          )}

          <div
            className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5"
            aria-label="Carousel slide indicators"
          >
            {mediaList.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                aria-label={`View photo ${i + 1}`}
                aria-current={i === safeIndex ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'
                }`}
              />
            ))}
          </div>
        </>
      )}

      {showHeartBurst && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <Heart
            size={88}
            className="animate-heart-pop fill-white text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.3)]"
          />
        </div>
      )}
    </div>
  );
}
