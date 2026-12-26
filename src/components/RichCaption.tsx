import type { Member } from '../types';

interface RichCaptionProps {
  text: string;
  members: Member[];
  onOpenProfile: (memberId: string) => void;
  onOpenExplore?: () => void;
}

export function RichCaption({
  text,
  members,
  onOpenProfile,
  onOpenExplore,
}: RichCaptionProps) {
  const byUsername = new Map(members.map((m) => [m.username.toLowerCase(), m.id]));
  const parts = text.split(/(\s+)/);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('@') && part.length > 1) {
          const clean = part.slice(1).replace(/[.,!?;:]+$/, '');
          const trailing = part.slice(1 + clean.length);
          const memberId = byUsername.get(clean.toLowerCase());
          if (memberId) {
            return (
              <span key={idx}>
                <button
                  type="button"
                  onClick={() => onOpenProfile(memberId)}
                  className="font-semibold text-[#087EFF] hover:underline"
                >
                  @{clean}
                </button>
                {trailing}
              </span>
            );
          }
        }
        if (part.startsWith('#') && part.length > 1 && onOpenExplore) {
          const clean = part.slice(1).replace(/[.,!?;:]+$/, '');
          const trailing = part.slice(1 + clean.length);
          return (
            <span key={idx}>
              <button
                type="button"
                onClick={onOpenExplore}
                className="font-medium text-[#087EFF] hover:underline"
              >
                #{clean}
              </button>
              {trailing}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}
