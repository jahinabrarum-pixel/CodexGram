interface AvatarProps {
  src: string;
  alt: string;
  size?: number;
  ring?: [string, string];
  viewed?: boolean;
  online?: boolean;
  className?: string;
}

export function Avatar({
  src,
  alt,
  size = 40,
  ring,
  viewed = false,
  online = false,
  className = '',
}: AvatarProps) {
  const showRing = Boolean(ring);
  const ringPadding = size >= 60 ? 3 : 2;
  const innerSize = showRing ? size - ringPadding * 2 - 4 : size;
  const dotSize = Math.min(16, Math.max(9, Math.round(size * 0.2)));

  if (showRing) {
    const bg = viewed
      ? '#DDE3EE'
      : `linear-gradient(135deg, ${ring![0]}, ${ring![1]})`;
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
        style={{ width: size, height: size, background: bg, padding: ringPadding }}
      >
        <span className="inline-flex h-full w-full items-center justify-center rounded-full bg-white p-[2px]">
          <img
            src={src}
            alt={alt}
            className="rounded-full object-cover"
            style={{ width: innerSize, height: innerSize }}
          />
        </span>
        {online && (
          <span
            className="absolute right-0 bottom-0 rounded-full border-2 border-white bg-[#18CB2E]"
            style={{ width: dotSize, height: dotSize }}
            aria-hidden="true"
          />
        )}
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        className="h-full w-full rounded-full object-cover ring-1 ring-[#EDF0F6]"
      />
      {online && (
        <span
          className="absolute right-0 bottom-0 rounded-full border-2 border-white bg-[#18CB2E]"
          style={{ width: dotSize, height: dotSize }}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
