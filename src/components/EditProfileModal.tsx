import { useRef, useState } from 'react';
import { AtSign, Camera, Link2, MapPin, MessageSquareText, User, X } from 'lucide-react';
import type { Member, ProfileDraft } from '../types';
import { validateProfile } from '../utils/socialRules';

interface EditProfileModalProps {
  member: Member;
  onSave: (draft: ProfileDraft) => void;
  onClose: () => void;
}

export function EditProfileModal({ member, onSave, onClose }: EditProfileModalProps) {
  const [draft, setDraft] = useState<ProfileDraft>({
    username: member.username,
    name: member.name,
    bio: member.bio,
    website: member.website,
    location: member.location,
    avatar: '',
  });
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewAvatar = draft.avatar || member.avatar;

  function updateField<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPG, PNG, or WebP image for your profile photo.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Choose a profile photo of 5 MB or less.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('avatar', reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validateProfile(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    onSave({
      ...draft,
      username: draft.username.trim(),
      name: draft.name.trim(),
      website: draft.website.trim(),
      location: draft.location.trim(),
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E29]/55 p-0 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#FCFDFE] sm:h-auto sm:max-h-[90vh] sm:max-w-[480px] sm:rounded-3xl sm:shadow-[0_24px_60px_rgba(9,14,41,0.28)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDF0F6] bg-white px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E7EAF0] bg-[#F0F2F5] text-[#0D1529] hover:bg-[#E7EAF0]"
          >
            <X size={18} />
          </button>
          <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#0D1529]">
            Edit Profile
          </h2>
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-xl bg-[#087EFF] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#006CE0]"
          >
            Save
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5">
          {/* Avatar */}
          <div className="mb-5 flex flex-col items-center">
            <div className="relative">
              <img
                src={previewAvatar}
                alt="Profile preview"
                className="h-28 w-28 rounded-full object-cover ring-2 ring-[#EDF0F6]"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute right-0 bottom-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#087EFF] text-white shadow-md hover:bg-[#006CE0]"
              >
                <Camera size={17} />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-2.5 text-[13.5px] font-semibold text-[#087EFF] hover:underline"
            >
              Change Photo
            </button>
            <p className="text-[11px] text-[#818CA5]">JPG, PNG up to 5MB</p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-[#FFD0DA] bg-[#FFF1F3] px-4 py-3 text-[13px] font-medium text-[#C4324C]"
            >
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Username */}
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                Username
              </span>
              <div className="flex items-center gap-3 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 focus-within:border-[#087EFF] focus-within:bg-white">
                <AtSign size={17} className="shrink-0 text-[#626D84]" />
                <input
                  type="text"
                  value={draft.username}
                  onChange={(e) => updateField('username', e.target.value)}
                  maxLength={30}
                  className="h-11 w-full bg-transparent text-[14.5px] text-[#0D1529] focus:outline-none"
                />
              </div>
              <span className="mt-1 block text-[11px] text-[#818CA5]">
                This is how people find you on Codexgram.
              </span>
            </label>

            {/* Display Name */}
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                Display Name
              </span>
              <div className="flex items-center gap-3 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 focus-within:border-[#087EFF] focus-within:bg-white">
                <User size={17} className="shrink-0 text-[#626D84]" />
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  maxLength={60}
                  className="h-11 w-full bg-transparent text-[14.5px] text-[#0D1529] focus:outline-none"
                />
              </div>
            </label>

            {/* Bio */}
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                Bio
              </span>
              <div className="relative flex items-start gap-3 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 py-3 focus-within:border-[#087EFF] focus-within:bg-white">
                <MessageSquareText size={17} className="mt-0.5 shrink-0 text-[#626D84]" />
                <textarea
                  value={draft.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  maxLength={150}
                  rows={3}
                  className="w-full resize-none bg-transparent pb-4 text-[14.5px] leading-snug text-[#0D1529] focus:outline-none"
                />
                <span className="absolute right-3.5 bottom-2 text-[11px] tabular-nums text-[#8490A8]">
                  {draft.bio.length}/150
                </span>
              </div>
            </label>

            {/* Website */}
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                Website
              </span>
              <div className="flex items-center gap-3 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 focus-within:border-[#087EFF] focus-within:bg-white">
                <Link2 size={17} className="shrink-0 text-[#626D84]" />
                <input
                  type="text"
                  value={draft.website}
                  onChange={(e) => updateField('website', e.target.value)}
                  placeholder="https://example.com"
                  className="h-11 w-full bg-transparent text-[14.5px] text-[#58647B] placeholder:text-[#9AA3B5] focus:outline-none"
                />
              </div>
            </label>

            {/* Location */}
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[#65718B]">
                Location
              </span>
              <div className="flex items-center gap-3 rounded-2xl border border-[#E7EAF0] bg-[#F4F5F7] px-4 focus-within:border-[#087EFF] focus-within:bg-white">
                <MapPin size={17} className="shrink-0 text-[#626D84]" />
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  maxLength={80}
                  className="h-11 w-full bg-transparent text-[14.5px] text-[#0D1529] focus:outline-none"
                />
              </div>
            </label>
          </div>

          <button
            type="submit"
            className="mt-6 h-11 w-full rounded-full bg-[#087EFF] text-[14.5px] font-semibold text-white shadow-[0_6px_16px_rgba(8,126,255,0.22)] transition hover:bg-[#006CE0]"
          >
            Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
