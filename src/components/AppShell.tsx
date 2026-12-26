import type { ReactNode } from 'react';
import {
  Compass,
  Home,
  MessageCircle,
  PlusSquare,
  Search,
  User,
} from 'lucide-react';
import type { Member, TabId } from '../types';
import { codexgramMark } from '../data/seed';
import { Avatar } from './Avatar';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenCompose: () => void;
  onOpenOwnProfile: () => void;
  currentUser: Member;
  unreadCount: number;
  hideMobileHeader?: boolean;
  hideMobileBottomNav?: boolean;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
  { id: 'profile', label: 'Profile', icon: User },
];

export function AppShell({
  activeTab,
  onSelectTab,
  onOpenCompose,
  onOpenOwnProfile,
  currentUser,
  unreadCount,
  hideMobileHeader = false,
  hideMobileBottomNav = false,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#FCFDFE] text-[#0D1529]">
      {/* Desktop Left Rail */}
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-[236px] flex-col border-r border-[#EDF0F6] bg-[#FCFDFE] px-4 py-6 lg:flex"
        aria-label="Primary navigation"
      >
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="mb-8 flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5 text-left transition hover:bg-[#F2F4F8]"
          aria-label="Codexgram Home"
        >
          <img
            src={codexgramMark}
            alt="Codexgram logo"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <span className="text-[22px] font-bold tracking-[-0.04em] text-[#0D1529]">
            Codexgram
          </span>
        </button>

        <nav className="flex flex-1 flex-col gap-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'profile') onOpenOwnProfile();
                  else onSelectTab(id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`group flex w-full items-center gap-3.5 rounded-2xl px-3 py-3 text-[15px] transition ${
                  active
                    ? 'bg-[#E8F1FF] font-semibold text-[#087EFF]'
                    : 'font-medium text-[#0D1529] hover:bg-[#F2F4F8]'
                }`}
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  {id === 'profile' ? (
                    <span
                      className={`rounded-full p-[1.5px] ${
                        active ? 'ring-2 ring-[#087EFF]' : ''
                      }`}
                    >
                      <Avatar src={currentUser.avatar} alt={currentUser.name} size={24} />
                    </span>
                  ) : (
                    <Icon
                      size={22}
                      strokeWidth={active ? 2.4 : 1.9}
                      className={active ? 'text-[#087EFF]' : 'text-[#0D1529]'}
                    />
                  )}
                  {id === 'messages' && unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FF244E] px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenCompose}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#087EFF] px-4 py-3 text-[14.5px] font-semibold text-white shadow-[0_6px_16px_rgba(8,126,255,0.24)] transition hover:bg-[#006CE0] active:scale-[0.99]"
          >
            <PlusSquare size={18} strokeWidth={2.2} />
            <span>Create Post</span>
          </button>
        </nav>

        <div className="mt-auto rounded-2xl border border-[#EDF0F6] bg-[#F5F6FA] p-3">
          <button
            type="button"
            onClick={onOpenOwnProfile}
            className="flex w-full items-center gap-2.5 text-left"
          >
            <Avatar src={currentUser.avatar} alt={currentUser.name} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold text-[#0D1529]">
                {currentUser.username}
              </p>
              <p className="truncate text-[12px] text-[#7C879F]">{currentUser.name}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Tablet Compact Rail (md -> lg) */}
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col items-center border-r border-[#EDF0F6] bg-[#FCFDFE] py-5 md:flex lg:hidden"
        aria-label="Compact navigation"
      >
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="mb-7 rounded-2xl p-1.5 transition hover:bg-[#F2F4F8]"
          aria-label="Codexgram Home"
        >
          <img
            src={codexgramMark}
            alt="Codexgram logo"
            className="h-9 w-9 object-contain"
          />
        </button>

        <nav className="flex flex-1 flex-col items-center gap-2">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'profile') onOpenOwnProfile();
                  else onSelectTab(id);
                }}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-12 w-12 items-center justify-center rounded-2xl transition ${
                  active
                    ? 'bg-[#E8F1FF] text-[#087EFF]'
                    : 'text-[#0D1529] hover:bg-[#F2F4F8]'
                }`}
              >
                {id === 'profile' ? (
                  <span className={active ? 'rounded-full ring-2 ring-[#087EFF]' : ''}>
                    <Avatar src={currentUser.avatar} alt={currentUser.name} size={26} />
                  </span>
                ) : (
                  <Icon size={23} strokeWidth={active ? 2.4 : 1.9} />
                )}
                {id === 'messages' && unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#FF244E] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenCompose}
            aria-label="Create post"
            className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#087EFF] text-white shadow-[0_6px_14px_rgba(8,126,255,0.25)] transition hover:bg-[#006CE0]"
          >
            <PlusSquare size={21} strokeWidth={2.2} />
          </button>
        </nav>
      </aside>

      {/* Mobile Top Header */}
      {!hideMobileHeader && (
        <header className="sticky top-0 z-30 flex h-[56px] items-center justify-between border-b border-[#EDF0F6] bg-[#FCFDFE]/95 px-4 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2"
            aria-label="Codexgram Home"
          >
            <img
              src={codexgramMark}
              alt="Codexgram logo"
              className="h-8 w-8 object-contain"
            />
            <span className="text-[20px] font-bold tracking-[-0.04em] text-[#0D1529]">
              Codexgram
            </span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('explore')}
              aria-label="Search Explore"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2F4F8] text-[#0D1529] transition hover:bg-[#E7EAF0]"
            >
              <Search size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={onOpenCompose}
              aria-label="Create a post"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F1FF] text-[#087EFF] transition hover:bg-[#DCEAFF]"
            >
              <PlusSquare size={18} strokeWidth={2.2} />
            </button>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="min-h-screen md:pl-[76px] lg:pl-[236px]">
        <div className={hideMobileBottomNav ? '' : 'pb-[72px] md:pb-10'}>
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      {!hideMobileBottomNav && (
        <nav
          className="fixed inset-x-0 bottom-0 z-30 flex h-[62px] items-center justify-around border-t border-[#EDF0F6] bg-[#FCFDFE]/95 px-2 backdrop-blur-md md:hidden"
          aria-label="Bottom navigation"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === 'profile') onOpenOwnProfile();
                  else onSelectTab(id);
                }}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-12 min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl transition ${
                  active ? 'text-[#087EFF]' : 'text-[#65718B]'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  {id === 'profile' ? (
                    <span
                      className={`rounded-full p-[1px] ${
                        active ? 'ring-2 ring-[#087EFF]' : ''
                      }`}
                    >
                      <Avatar src={currentUser.avatar} alt={currentUser.name} size={23} />
                    </span>
                  ) : (
                    <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
                  )}
                  {id === 'messages' && unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF244E] px-1 text-[9.5px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10.5px] ${active ? 'font-semibold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
