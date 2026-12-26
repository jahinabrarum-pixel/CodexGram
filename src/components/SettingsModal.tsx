import { useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  LogOut,
  MessageSquareHeart,
  UserPen,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  username: string;
  displayName: string;
  feedbackCount: number;
  onClose: () => void;
  onOpenEdit: () => void;
  onOpenSaved: () => void;
  onSubmitFeedback: (input: { name: string; email: string; message: string }) => void;
  onSignOut: () => void;
}

export function SettingsModal({
  username,
  displayName,
  feedbackCount,
  onClose,
  onOpenEdit,
  onOpenSaved,
  onSubmitFeedback,
  onSignOut,
}: SettingsModalProps) {
  const [view, setView] = useState<'main' | 'feedback'>('main');
  const [fbName, setFbName] = useState(displayName);
  const [fbEmail, setFbEmail] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbError, setFbError] = useState<string | null>(null);

  function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fbMessage.trim()) {
      setFbError('Please describe your feedback or issue.');
      return;
    }
    onSubmitFeedback({ name: fbName, email: fbEmail, message: fbMessage });
    setFbMessage('');
    setFbError(null);
    setView('main');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E29]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[440px] overflow-hidden rounded-3xl bg-white shadow-[0_24px_54px_rgba(9,14,41,0.25)]">
        <div className="flex items-center justify-between border-b border-[#EDF0F6] px-5 py-4">
          <div className="flex items-center gap-2">
            {view === 'feedback' && (
              <button
                type="button"
                onClick={() => setView('main')}
                aria-label="Back to settings"
                className="rounded-full p-1 text-[#65718B] hover:bg-[#F2F4F8]"
              >
                <ChevronLeft size={19} />
              </button>
            )}
            <div>
              <h2 className="text-[17px] font-bold text-[#0D1529]">
                {view === 'feedback' ? 'Share feedback' : 'Settings'}
              </h2>
              <p className="text-[12px] text-[#7C879F]">@{username}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-full p-1.5 text-[#65718B] hover:bg-[#F2F4F8]"
          >
            <X size={18} />
          </button>
        </div>

        {view === 'feedback' ? (
          <form onSubmit={handleFeedbackSubmit} className="space-y-3 p-5">
            {fbError && (
              <div
                role="alert"
                className="rounded-2xl border border-[#FFD0DA] bg-[#FFF1F3] px-4 py-2.5 text-[13px] font-medium text-[#C4324C]"
              >
                {fbError}
              </div>
            )}
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[#65718B]">
                Name (optional)
              </span>
              <input
                type="text"
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-[#F4F5F7] px-3.5 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[#65718B]">
                Email (optional)
              </span>
              <input
                type="email"
                value={fbEmail}
                onChange={(e) => setFbEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-[#F4F5F7] px-3.5 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-[#65718B]">
                What happened or what would you improve?
              </span>
              <textarea
                value={fbMessage}
                onChange={(e) => {
                  setFbMessage(e.target.value);
                  setFbError(null);
                }}
                rows={4}
                maxLength={1000}
                placeholder="Share a note or report a problem..."
                className="w-full resize-none rounded-xl border border-[#E7EAF0] bg-[#F4F5F7] px-3.5 py-2.5 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="h-11 w-full rounded-full bg-[#087EFF] text-[14px] font-semibold text-white hover:bg-[#006CE0]"
            >
              Submit feedback
            </button>
          </form>
        ) : (
          <div className="space-y-2 p-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenEdit();
              }}
              className="flex w-full items-center gap-3 rounded-2xl bg-[#F5F6FA] px-4 py-3.5 text-left text-[14.5px] font-semibold text-[#0D1529] transition hover:bg-[#E8F1FF] hover:text-[#087EFF]"
            >
              <UserPen size={19} />
              <span>Edit profile</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSaved();
              }}
              className="flex w-full items-center gap-3 rounded-2xl bg-[#F5F6FA] px-4 py-3.5 text-left text-[14.5px] font-semibold text-[#0D1529] transition hover:bg-[#E8F1FF] hover:text-[#087EFF]"
            >
              <Bookmark size={19} />
              <span>Saved posts</span>
            </button>

            <button
              type="button"
              onClick={() => setView('feedback')}
              className="flex w-full items-center justify-between rounded-2xl bg-[#F5F6FA] px-4 py-3.5 text-left text-[14.5px] font-semibold text-[#0D1529] transition hover:bg-[#E8F1FF] hover:text-[#087EFF]"
            >
              <span className="flex items-center gap-3">
                <MessageSquareHeart size={19} />
                <span>Share feedback / Report a problem</span>
              </span>
              {feedbackCount > 0 && (
                <span className="rounded-full bg-[#E8F1FF] px-2 py-0.5 text-[11px] font-bold text-[#087EFF]">
                  {feedbackCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="flex w-full items-center gap-3 rounded-2xl bg-[#FFF5F7] px-4 py-3.5 text-left text-[14.5px] font-semibold text-[#C4324C] transition hover:bg-[#FFE8EC]"
            >
              <LogOut size={19} />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
