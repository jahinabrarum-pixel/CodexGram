import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronLeft,
  ImagePlus,
  MessageSquarePlus,
  Search,
  Send,
  X,
} from 'lucide-react';
import type { ConversationItem, Member, MessageItem } from '../types';
import { filterMembers, inboxTime, messageTime } from '../utils/socialRules';
import { Avatar } from './Avatar';

interface MessagesViewProps {
  currentUser: Member;
  members: Member[];
  membersById: Map<string, Member>;
  conversations: ConversationItem[];
  messages: MessageItem[];
  selectedConversationId: string | null;
  onSelectConversation: (conversationId: string | null) => void;
  onStartConversation: (peerId: string) => void;
  onSendMessage: (conversationId: string, text: string, image?: string) => void;
  onMarkRead: (conversationId: string) => void;
  onOpenProfile: (memberId: string) => void;
}

export function MessagesView({
  currentUser,
  members,
  membersById,
  conversations,
  messages,
  selectedConversationId,
  onSelectConversation,
  onStartConversation,
  onSendMessage,
  onMarkRead,
  onOpenProfile,
}: MessagesViewProps) {
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatQuery, setNewChatQuery] = useState('');
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);

  const sortedConversations = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations],
  );

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedConversations;
    return sortedConversations.filter((conv) => {
      const peer = membersById.get(conv.peerId);
      const last = messages
        .filter((m) => m.conversationId === conv.id)
        .sort((a, b) => b.createdAt - a.createdAt)[0];
      return (
        (peer?.username.toLowerCase().includes(q) ?? false) ||
        (peer?.name.toLowerCase().includes(q) ?? false) ||
        (last?.text.toLowerCase().includes(q) ?? false)
      );
    });
  }, [sortedConversations, search, membersById, messages]);

  const activeConv = sortedConversations.find((c) => c.id === selectedConversationId) ?? null;
  const activePeer = activeConv ? membersById.get(activeConv.peerId) ?? null : null;

  const activeMessages = useMemo(() => {
    if (!activeConv) return [];
    return messages
      .filter((m) => m.conversationId === activeConv.id)
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [messages, activeConv]);

  useEffect(() => {
    if (activeConv && activeConv.unreadCount > 0) {
      onMarkRead(activeConv.id);
    }
  }, [activeConv, onMarkRead]);

  useEffect(() => {
    const el = messagesScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeMessages.length, activeConv?.id]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConv) return;
    if (!draft.trim() && !attachment) return;
    onSendMessage(activeConv.id, draft, attachment ?? undefined);
    setDraft('');
    setAttachment(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachment(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  const candidateMembers = useMemo(
    () =>
      filterMembers(
        members.filter((m) => m.id !== currentUser.id),
        newChatQuery,
      ),
    [members, currentUser.id, newChatQuery],
  );

  return (
    <div className="flex h-[calc(100vh-56px-62px)] w-full overflow-hidden bg-white md:h-screen">
      {/* Inbox List Pane */}
      <section
        aria-label="Messages inbox"
        className={`flex w-full shrink-0 flex-col border-r border-[#EDF0F6] bg-[#FCFDFE] md:w-[340px] lg:w-[360px] ${
          activeConv ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-5 pb-3">
          <div>
            <h1 className="text-[22px] font-bold tracking-[-0.03em] text-[#0D1529]">
              Messages
            </h1>
            <p className="text-[12.5px] text-[#7C879F]">Direct conversations</p>
          </div>
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            aria-label="New message"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8F1FF] text-[#087EFF] transition hover:bg-[#DCEAFF]"
          >
            <MessageSquarePlus size={19} />
          </button>
        </div>

        <div className="px-4 pb-3">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7C879F]"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations..."
              aria-label="Search conversations"
              className="h-10 w-full rounded-full border border-[#E7EAF0] bg-[#F2F4F8] pr-4 pl-9 text-[13.5px] text-[#0D1529] placeholder:text-[#7C879F] focus:border-[#087EFF] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-4">
          {filteredConversations.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[14px] font-semibold text-[#0D1529]">No conversations found</p>
              <p className="mt-1 text-[12.5px] text-[#7C879F]">
                Start a new message with any member.
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const peer = membersById.get(conv.peerId);
              if (!peer) return null;
              const convMessages = messages
                .filter((m) => m.conversationId === conv.id)
                .sort((a, b) => b.createdAt - a.createdAt);
              const last = convMessages[0];
              const isSelected = activeConv?.id === conv.id;
              const previewText = last
                ? last.text || (last.image ? 'Sent a photo' : '')
                : `Say hello to ${peer.username}`;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition ${
                    isSelected
                      ? 'bg-[#E8F1FF]'
                      : 'hover:bg-[#F2F4F8]'
                  }`}
                >
                  <Avatar src={peer.avatar} alt={peer.name} size={50} online={peer.isOnline} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-[14.5px] text-[#0D1529] ${
                          conv.unreadCount > 0 ? 'font-bold' : 'font-semibold'
                        }`}
                      >
                        {peer.username}
                      </span>
                      <span className="shrink-0 text-[11.5px] text-[#8190B3]">
                        {inboxTime(conv.updatedAt)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-[13px] ${
                          conv.unreadCount > 0
                            ? 'font-semibold text-[#0C1239]'
                            : 'text-[#7C879F]'
                        }`}
                      >
                        {last?.senderId === currentUser.id ? `You: ${previewText}` : previewText}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#087EFF] px-1.5 text-[10.5px] font-bold text-white">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Active Chat Thread Pane */}
      <section
        aria-label="Conversation thread"
        className={`flex min-w-0 flex-1 flex-col bg-[#FCFDFE] ${
          activeConv ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activeConv || !activePeer ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F1FF] text-[#087EFF]">
              <MessageSquarePlus size={28} />
            </div>
            <h2 className="text-[19px] font-bold text-[#0D1529]">Your Messages</h2>
            <p className="mt-1.5 max-w-[300px] text-[14px] text-[#7C879F]">
              Select a conversation from the left or start a new chat with a Codexgram member.
            </p>
            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              className="mt-5 rounded-full bg-[#087EFF] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#006CE0]"
            >
              Send message
            </button>
          </div>
        ) : (
          <>
            {/* Thread Header */}
            <header className="flex h-[68px] shrink-0 items-center gap-3 border-b border-[#EDF0F6] bg-white px-4">
              <button
                type="button"
                onClick={() => onSelectConversation(null)}
                aria-label="Back to messages"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#0D1529] hover:bg-[#F2F4F8] md:hidden"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                type="button"
                onClick={() => onOpenProfile(activePeer.id)}
                className="flex min-w-0 items-center gap-3 text-left"
              >
                <Avatar
                  src={activePeer.avatar}
                  alt={activePeer.name}
                  size={44}
                  online={activePeer.isOnline}
                />
                <div className="min-w-0">
                  <p className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-[#090E29]">
                    {activePeer.username}
                  </p>
                  <p className="text-[12px] text-[#8A90A7]">
                    {activePeer.isOnline ? 'Online' : activePeer.location || 'Demo member'}
                  </p>
                </div>
              </button>
            </header>

            {/* Messages Scroll Area */}
            <div ref={messagesScrollRef} className="flex-1 overflow-y-auto px-4 py-4">
              <p className="mb-4 text-center text-[11.5px] font-medium text-[#8990A8]">
                Today · Demo conversation stored locally
              </p>

              {activeMessages.length === 0 ? (
                <p className="py-10 text-center text-[13.5px] text-[#7C879F]">
                  Say hello to {activePeer.username}.
                </p>
              ) : (
                <div className="space-y-3">
                  {activeMessages.map((msg) => {
                    const outgoing = msg.senderId === currentUser.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${outgoing ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`flex max-w-[82%] items-end gap-2 sm:max-w-[70%] ${
                            outgoing ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          {!outgoing && (
                            <Avatar src={activePeer.avatar} alt={activePeer.name} size={30} />
                          )}
                          <div className={`flex flex-col ${outgoing ? 'items-end' : 'items-start'}`}>
                            {msg.image && (
                              <button
                                type="button"
                                onClick={() => setLightboxImage(msg.image!)}
                                className="mb-1 overflow-hidden rounded-2xl border border-[#EDF0F6]"
                                aria-label="View shared photo"
                              >
                                <img
                                  src={msg.image}
                                  alt="Shared attachment"
                                  className="max-h-[220px] w-full max-w-[280px] object-cover"
                                />
                              </button>
                            )}
                            {msg.text && (
                              <div
                                className={`rounded-2xl px-4 py-2.5 text-[14px] leading-[1.45] ${
                                  outgoing
                                    ? 'bg-[#087EFF] text-white'
                                    : 'bg-[#F2F3F6] text-[#0C112D]'
                                }`}
                              >
                                {msg.text}
                              </div>
                            )}
                          </div>
                        </div>
                        <div
                          className={`mt-1 flex items-center gap-1 text-[11px] text-[#8A90A7] ${
                            outgoing ? 'mr-1' : 'ml-9'
                          }`}
                        >
                          <span>{messageTime(msg.createdAt)}</span>
                          {outgoing &&
                            (msg.read ? (
                              <CheckCheck size={14} className="text-[#087EFF]" />
                            ) : (
                              <Check size={14} className="text-[#8A90A7]" />
                            ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Attachment Preview */}
            {attachment && (
              <div className="flex items-center gap-3 border-t border-[#EDF0F6] bg-[#F5F6FA] px-4 py-2.5">
                <img
                  src={attachment}
                  alt="Attachment preview"
                  className="h-12 w-12 rounded-xl object-cover"
                />
                <span className="flex-1 text-[13px] font-medium text-[#65718B]">
                  Photo ready to send
                </span>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  aria-label="Remove attachment"
                  className="rounded-full p-1.5 text-[#65718B] hover:bg-[#E7EAF0]"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="flex shrink-0 items-center gap-2.5 border-t border-[#EDF0F6] bg-white px-4 py-3"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach photo"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1F3F6] text-[#0D1529] transition hover:bg-[#E7EAF0]"
              >
                <ImagePlus size={20} />
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message..."
                aria-label="Message"
                maxLength={1000}
                className="h-11 flex-1 rounded-full bg-[#F1F3F6] px-4 text-[14px] text-[#0C112D] placeholder:text-[#8A90A7] focus:bg-[#ECEFF5] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim() && !attachment}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#087EFF] text-white transition hover:bg-[#006CE0] disabled:opacity-40"
              >
                <Send size={18} />
              </button>
            </form>
          </>
        )}
      </section>

      {/* New Message Modal */}
      {newChatOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E29]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="New message"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNewChatOpen(false);
          }}
        >
          <div className="flex max-h-[80vh] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_50px_rgba(9,14,41,0.25)]">
            <div className="flex items-center justify-between border-b border-[#EDF0F6] px-5 py-4">
              <h2 className="text-[17px] font-bold text-[#0D1529]">New message</h2>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                aria-label="Close new message dialog"
                className="rounded-full p-1.5 text-[#65718B] hover:bg-[#F2F4F8]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="px-4 py-3">
              <input
                type="search"
                value={newChatQuery}
                onChange={(e) => setNewChatQuery(e.target.value)}
                placeholder="Search name or username..."
                aria-label="Search members to message"
                className="h-11 w-full rounded-2xl border border-[#E7EAF0] bg-[#F2F4F8] px-4 text-[14px] text-[#0D1529] focus:border-[#087EFF] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-4">
              {candidateMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    onStartConversation(member.id);
                    setNewChatOpen(false);
                    setNewChatQuery('');
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-[#F2F4F8]"
                >
                  <Avatar src={member.avatar} alt={member.name} size={46} online={member.isOnline} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-semibold text-[#0D1529]">
                      {member.username}
                    </p>
                    <p className="truncate text-[12.5px] text-[#7C879F]">{member.name}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D18]/90 p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close photo"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X size={20} />
          </button>
          <img
            src={lightboxImage}
            alt="Full size attachment"
            className="max-h-[86vh] max-w-[92vw] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
