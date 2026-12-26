import { useCallback, useEffect, useState } from 'react';
import type { ProfileGalleryTab, TabId } from './types';
import { useCodexgramStore } from './store/useCodexgramStore';
import { AppShell } from './components/AppShell';
import { HomeView } from './components/HomeView';
import { ExploreView } from './components/ExploreView';
import { MessagesView } from './components/MessagesView';
import { ProfileView } from './components/ProfileView';
import { PostDetailModal } from './components/PostDetailModal';
import { EditProfileModal } from './components/EditProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { ComposerModal } from './components/ComposerModal';
import { StoryViewerModal } from './components/StoryViewerModal';
import { ConnectionsModal } from './components/ConnectionsModal';
import { WelcomeScreen } from './components/WelcomeScreen';

export default function App() {
  const {
    state,
    authReady,
    isSignedIn,
    membersById,
    currentUser,
    totalUnread,
    subscribeToPostComments,
    subscribeToConversationMessages,
    toggleFollow,
    togglePostLike,
    setPostLiked,
    toggleBookmark,
    addComment,
    deleteComment,
    addPost,
    deletePost,
    addStory,
    markStoryViewed,
    startConversation,
    sendMessage,
    sendStoryReply,
    markConversationRead,
    updateOwnProfile,
    submitFeedback,
    signInWithGoogle,
    signOut,
  } = useCodexgramStore();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [viewedProfileId, setViewedProfileId] = useState<string>('');
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileGalleryTab>('posts');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [composerMode, setComposerMode] = useState<'post' | 'story' | 'video' | null>(null);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [connectionsKind, setConnectionsKind] = useState<'followers' | 'following' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab, viewedProfileId]);

  useEffect(() => {
    return subscribeToPostComments(selectedPostId);
  }, [selectedPostId, subscribeToPostComments]);

  useEffect(() => {
    return subscribeToConversationMessages(selectedConversationId);
  }, [selectedConversationId, subscribeToConversationMessages]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCFDFE]">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#E8F1FF] border-t-[#087EFF]" />
      </div>
    );
  }

  if (!isSignedIn || !currentUser) {
    return (
      <WelcomeScreen
        onGoogleSignIn={async () => {
          await signInWithGoogle();
          setActiveTab('home');
          notify('Signed in with Google');
        }}
      />
    );
  }

  function openProfile(memberId: string, tab: ProfileGalleryTab = 'posts') {
    setViewedProfileId(memberId);
    setProfileInitialTab(tab);
    setActiveTab('profile');
  }

  function handleMessageMember(memberId: string) {
    const convId = startConversation(memberId);
    if (!convId) return;
    setSelectedConversationId(convId);
    setActiveTab('messages');
  }

  const viewedMember = membersById.get(viewedProfileId || currentUser.id) ?? currentUser;
  const selectedPost = selectedPostId
    ? state.posts.find((p) => p.id === selectedPostId) ?? null
    : null;
  const selectedPostAuthor = selectedPost
    ? membersById.get(selectedPost.authorId) ?? null
    : null;

  const connectionMembers = (() => {
    if (!connectionsKind) return [];
    if (viewedMember.id === currentUser.id) {
      const ids =
        connectionsKind === 'followers' ? state.followerIds : state.followingIds;
      return ids
        .map((id) => membersById.get(id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m));
    }
    return state.members.filter((m) => m.id !== viewedMember.id).slice(0, 20);
  })();

  const hideMobileHeader =
    activeTab === 'messages' && selectedConversationId !== null;

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onOpenCompose={() => setComposerMode('post')}
      onOpenOwnProfile={() => openProfile(currentUser.id)}
      currentUser={currentUser}
      unreadCount={totalUnread}
      hideMobileHeader={hideMobileHeader}
    >
      {activeTab === 'home' && (
        <HomeView
          currentUser={currentUser}
          members={state.members}
          membersById={membersById}
          followingIds={state.followingIds}
          stories={state.stories}
          posts={state.posts}
          comments={state.comments}
          onToggleLike={togglePostLike}
          onForceLike={(postId) => setPostLiked(postId, true)}
          onToggleBookmark={toggleBookmark}
          onOpenPost={setSelectedPostId}
          onOpenProfile={(id) => openProfile(id)}
          onToggleFollow={toggleFollow}
          onDeletePost={deletePost}
          onOpenStory={setActiveStoryId}
          onAddStory={() => setComposerMode('story')}
          onOpenExplore={() => setActiveTab('explore')}
          onOpenCompose={() => setComposerMode('post')}
          onNotify={notify}
        />
      )}

      {activeTab === 'explore' && (
        <ExploreView
          currentUserId={currentUser.id}
          members={state.members}
          membersById={membersById}
          followingIds={state.followingIds}
          posts={state.posts}
          onToggleLike={togglePostLike}
          onToggleFollow={toggleFollow}
          onOpenPost={setSelectedPostId}
          onOpenProfile={(id) => openProfile(id)}
        />
      )}

      {activeTab === 'messages' && (
        <MessagesView
          currentUser={currentUser}
          members={state.members}
          membersById={membersById}
          conversations={state.conversations}
          messages={state.messages}
          selectedConversationId={selectedConversationId}
          onSelectConversation={setSelectedConversationId}
          onStartConversation={handleMessageMember}
          onSendMessage={sendMessage}
          onMarkRead={markConversationRead}
          onOpenProfile={(id) => openProfile(id)}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          key={`${viewedMember.id}-${profileInitialTab}`}
          state={state}
          member={viewedMember}
          isOwn={viewedMember.id === currentUser.id}
          isFollowing={state.followingIds.includes(viewedMember.id)}
          initialTab={profileInitialTab}
          showBack={viewedMember.id !== currentUser.id}
          onBack={() => setActiveTab('home')}
          onToggleFollow={toggleFollow}
          onMessage={handleMessageMember}
          onOpenEdit={() => setEditProfileOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenConnections={setConnectionsKind}
          onOpenPost={setSelectedPostId}
          onOpenCompose={(mode = 'post') => setComposerMode(mode)}
        />
      )}

      {selectedPost && selectedPostAuthor && (
        <PostDetailModal
          post={selectedPost}
          author={selectedPostAuthor}
          currentUser={currentUser}
          membersById={membersById}
          comments={state.comments.filter((c) => c.postId === selectedPost.id)}
          onClose={() => setSelectedPostId(null)}
          onTogglePostLike={togglePostLike}
          onToggleBookmark={toggleBookmark}
          onDeletePost={(id) => {
            deletePost(id);
            notify('Post deleted');
          }}
          onAddComment={addComment}
          onToggleCommentLike={() => notify('Comment likes coming soon')}
          onDeleteComment={(commentId) => deleteComment(commentId, selectedPost.id)}
          onOpenProfile={(id) => openProfile(id)}
        />
      )}

      {composerMode && (
        <ComposerModal
          initialMode={composerMode}
          members={state.members}
          currentUserId={currentUser.id}
          onClose={() => setComposerMode(null)}
          onPublishPost={(input) => {
            addPost(input);
            setActiveTab('home');
            notify(input.kind === 'video' ? 'Video published' : 'Post published');
          }}
          onPublishStory={(input) => {
            addStory(input);
            setActiveTab('home');
            notify('Story published');
          }}
        />
      )}

      {activeStoryId && (
        <StoryViewerModal
          stories={state.stories}
          initialStoryId={activeStoryId}
          membersById={membersById}
          currentUserId={currentUser.id}
          onClose={() => setActiveStoryId(null)}
          onMarkViewed={markStoryViewed}
          onSendReply={(peerId, text) => {
            sendStoryReply(peerId, text);
            notify('Reply sent in Messages');
          }}
        />
      )}

      {editProfileOpen && (
        <EditProfileModal
          member={currentUser}
          onClose={() => setEditProfileOpen(false)}
          onSave={(draft) => {
            updateOwnProfile(draft);
            notify('Profile updated');
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          username={currentUser.username}
          displayName={currentUser.name}
          feedbackCount={state.feedbackEntries?.length ?? 0}
          onClose={() => setSettingsOpen(false)}
          onOpenEdit={() => setEditProfileOpen(true)}
          onOpenSaved={() => openProfile(currentUser.id, 'saved')}
          onSubmitFeedback={(entry) => {
            submitFeedback(entry);
            notify('Thanks! Feedback submitted');
          }}
          onSignOut={() => {
            setSelectedPostId(null);
            setSelectedConversationId(null);
            setViewedProfileId('');
            signOut();
          }}
        />
      )}

      {connectionsKind && (
        <ConnectionsModal
          kind={connectionsKind}
          members={connectionMembers}
          currentUserId={currentUser.id}
          followingIds={state.followingIds}
          onToggleFollow={toggleFollow}
          onOpenProfile={(id) => openProfile(id)}
          onClose={() => setConnectionsKind(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0D1529] px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_10px_28px_rgba(13,21,41,0.28)] md:bottom-7"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
