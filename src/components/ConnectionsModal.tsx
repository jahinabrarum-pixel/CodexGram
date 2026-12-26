import { X } from 'lucide-react';
import type { Member } from '../types';
import { Avatar } from './Avatar';

interface ConnectionsModalProps {
  kind: 'followers' | 'following';
  members: Member[];
  currentUserId: string;
  followingIds: string[];
  onToggleFollow: (memberId: string) => void;
  onOpenProfile: (memberId: string) => void;
  onClose: () => void;
}

export function ConnectionsModal({
  kind,
  members,
  currentUserId,
  followingIds,
  onToggleFollow,
  onOpenProfile,
  onClose,
}: ConnectionsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E29]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={kind === 'followers' ? 'Followers' : 'Following'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[76vh] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_54px_rgba(9,14,41,0.25)]">
        <div className="flex items-center justify-between border-b border-[#EDF0F6] px-5 py-4">
          <h2 className="text-[17px] font-bold text-[#0D1529]">
            {kind === 'followers' ? 'Followers' : 'Following'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close list"
            className="rounded-full p-1.5 text-[#65718B] hover:bg-[#F2F4F8]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {members.length === 0 ? (
            <p className="py-10 text-center text-[13.5px] text-[#7C879F]">
              No {kind} yet.
            </p>
          ) : (
            <div className="space-y-1">
              {members.map((member) => {
                const isOwn = member.id === currentUserId;
                const isFollowing = followingIds.includes(member.id);
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 hover:bg-[#F5F6FA]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProfile(member.id);
                      }}
                      aria-label={`View ${member.username}`}
                    >
                      <Avatar src={member.avatar} alt={member.name} size={44} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProfile(member.id);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[14px] font-semibold text-[#0D1529]">
                        {member.username}
                      </p>
                      <p className="truncate text-[12.5px] text-[#7C879F]">{member.name}</p>
                    </button>
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={() => onToggleFollow(member.id)}
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                          isFollowing
                            ? 'bg-[#EEF1F6] text-[#54617D] hover:bg-[#E2E7F0]'
                            : 'bg-[#087EFF] text-white hover:bg-[#006CE0]'
                        }`}
                      >
                        {isFollowing ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
