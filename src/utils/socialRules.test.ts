import test from 'node:test';
import assert from 'node:assert/strict';
import type { CodexgramState } from '../types';
import {
  addCommentState,
  addFeedbackState,
  addPostState,
  deleteCommentState,
  deletePostState,
  ensureConversationState,
  extractTaggedMemberIds,
  filterExplorePosts,
  getMemberCounts,
  getPostMediaList,
  getTaggedPosts,
  getTotalUnreadCount,
  getVideoPosts,
  markConversationReadState,
  relativeTime,
  sendMessageState,
  sortComments,
  toggleBookmarkState,
  toggleFollowState,
  togglePostLikeState,
  updateOwnProfileState,
  validateProfile,
} from './socialRules';

function makeState(): CodexgramState {
  return {
    currentUserId: 'me',
    members: [
      {
        id: 'me',
        username: 'you.studio',
        name: 'You',
        bio: 'Testing Codexgram.',
        location: 'Lisbon',
        website: 'https://example.com',
        avatar: '/avatar-me.png',
        topic: 'Design',
        isOwn: true,
        baseFollowers: 0,
        baseFollowing: 0,
      },
      {
        id: 'alex',
        username: 'alex.rivera',
        name: 'Alex Rivera',
        bio: 'Slow mornings.',
        location: 'Lisbon',
        website: '',
        avatar: '/avatar-alex.png',
        topic: 'Travel & Nature',
        baseFollowers: 42,
        baseFollowing: 18,
      },
    ],
    followingIds: ['alex'],
    followerIds: ['alex'],
    posts: [
      {
        id: 'p1',
        authorId: 'alex',
        image: '/lake.png',
        location: 'Lake Louise, Canada',
        caption: 'Morning views at Lake Louise',
        tags: ['travel', 'nature'],
        topic: 'Travel',
        createdAt: 1000,
        likes: 124,
        likedByMe: false,
        bookmarked: false,
        kind: 'image',
      },
      {
        id: 'p2',
        authorId: 'me',
        image: '/coffee.png',
        location: 'Lisbon',
        caption: 'Flat white morning',
        tags: ['food', 'coffee'],
        topic: 'Food',
        createdAt: 2000,
        likes: 12,
        likedByMe: false,
        bookmarked: false,
        kind: 'image',
      },
    ],
    comments: [
      {
        id: 'c1',
        postId: 'p1',
        authorId: 'alex',
        text: 'First!',
        createdAt: 100,
        likes: 1,
        likedByMe: false,
      },
      {
        id: 'c2',
        postId: 'p1',
        authorId: 'me',
        text: 'Great light!',
        createdAt: 200,
        likes: 0,
        likedByMe: false,
      },
    ],
    stories: [],
    conversations: [
      { id: 'conv-alex', peerId: 'alex', unreadCount: 2, updatedAt: 500 },
    ],
    messages: [],
  };
}

test('validateProfile enforces username, name, bio, and url constraints', () => {
  assert.equal(
    validateProfile({
      username: 'maya.chen',
      name: 'Maya Chen',
      bio: 'Photographer',
      website: 'https://maya.example.com',
      location: 'Kyoto',
    }),
    null,
  );
  assert.match(
    validateProfile({
      username: 'a!',
      name: 'Maya',
      bio: '',
      website: '',
      location: '',
    }) ?? '',
    /3–30/,
  );
  assert.match(
    validateProfile({
      username: 'maya.chen',
      name: '   ',
      bio: '',
      website: '',
      location: '',
    }) ?? '',
    /display name/,
  );
  assert.match(
    validateProfile({
      username: 'maya.chen',
      name: 'Maya',
      bio: 'x'.repeat(151),
      website: '',
      location: '',
    }) ?? '',
    /150/,
  );
  assert.match(
    validateProfile({
      username: 'maya.chen',
      name: 'Maya',
      bio: '',
      website: 'ftp://invalid',
      location: '',
    }) ?? '',
    /website URL/,
  );
});

test('togglePostLikeState and toggleBookmarkState update immutably', () => {
  const s1 = makeState();
  const s2 = togglePostLikeState(s1, 'p1');
  assert.equal(s1.posts[0].likes, 124);
  assert.equal(s2.posts[0].likes, 125);
  assert.equal(s2.posts[0].likedByMe, true);

  const s3 = togglePostLikeState(s2, 'p1');
  assert.equal(s3.posts[0].likes, 124);
  assert.equal(s3.posts[0].likedByMe, false);

  const s4 = toggleBookmarkState(s3, 'p1');
  assert.equal(s4.posts[0].bookmarked, true);
});

test('toggleFollowState updates counts for both own and peer profiles', () => {
  const s1 = makeState();
  assert.equal(getMemberCounts(s1, 'alex').followersCount, 43);
  assert.equal(getMemberCounts(s1, 'me').followingCount, 1);

  const s2 = toggleFollowState(s1, 'alex');
  assert.equal(getMemberCounts(s2, 'alex').followersCount, 42);
  assert.equal(getMemberCounts(s2, 'me').followingCount, 0);
});

test('filterExplorePosts filters by topic and search query', () => {
  const state = makeState();
  const membersMap = new Map(state.members.map((m) => [m.id, m]));
  assert.equal(filterExplorePosts(state.posts, membersMap, 'All', '').length, 2);
  assert.equal(filterExplorePosts(state.posts, membersMap, 'Food', '').length, 1);
  assert.equal(filterExplorePosts(state.posts, membersMap, 'All', 'louise').length, 1);
  assert.equal(filterExplorePosts(state.posts, membersMap, 'All', 'alex.rivera').length, 1);
  assert.equal(filterExplorePosts(state.posts, membersMap, 'Pets', '').length, 0);
});

test('comments can be added, sorted, and only own comments deleted', () => {
  let state = makeState();
  state = addCommentState(state, 'p1', '  So crisp!  ', 300, 'c3');
  assert.equal(state.comments.length, 3);
  assert.equal(sortComments(state.comments, 'desc')[0].id, 'c3');
  assert.equal(sortComments(state.comments, 'asc')[0].id, 'c1');

  // Cannot delete another user's comment
  state = deleteCommentState(state, 'c1');
  assert.equal(state.comments.length, 3);

  // Can delete own comment
  state = deleteCommentState(state, 'c3');
  assert.equal(state.comments.length, 2);
});

test('posts can be added and only own posts deleted with cascading comments', () => {
  let state = makeState();
  state = addPostState(
    state,
    { image: '/new.png', caption: 'Golden hour', location: 'Porto', topic: 'Travel' },
    3000,
    'p3',
  );
  assert.equal(state.posts[0].id, 'p3');
  assert.equal(getMemberCounts(state, 'me').postsCount, 2);

  // Cannot delete another member's post
  state = deletePostState(state, 'p1');
  assert.equal(state.posts.length, 3);

  // Can delete own post
  state = deletePostState(state, 'p3');
  assert.equal(state.posts.length, 2);
});

test('messaging handles unread counts, creation, and sending', () => {
  let state = makeState();
  assert.equal(getTotalUnreadCount(state), 2);
  state = markConversationReadState(state, 'conv-alex');
  assert.equal(getTotalUnreadCount(state), 0);

  const ensured = ensureConversationState(state, 'alex', 900);
  assert.equal(ensured.conversationId, 'conv-alex');

  state = sendMessageState(state, 'conv-alex', 'See you soon!', undefined, 1200, 'm1');
  assert.equal(state.messages.length, 1);
  assert.equal(state.conversations[0].updatedAt, 1200);
});

test('updateOwnProfileState updates profile only when valid', () => {
  const s1 = makeState();
  const invalid = updateOwnProfileState(s1, {
    username: 'x',
    name: 'You',
    bio: '',
    website: '',
    location: '',
  });
  assert.equal(invalid.members[0].username, 'you.studio');

  const valid = updateOwnProfileState(s1, {
    username: 'new.handle',
    name: 'New Name',
    bio: 'Updated bio',
    website: 'https://codexgram.app',
    location: 'Porto',
  });
  assert.equal(valid.members[0].username, 'new.handle');
  assert.equal(valid.members[0].location, 'Porto');
});

test('relativeTime formats accurately', () => {
  const now = 10_000_000;
  assert.equal(relativeTime(now - 20_000, now), 'Just now');
  assert.equal(relativeTime(now - 5 * 60_000, now), '5m');
  assert.equal(relativeTime(now - 3 * 3600_000, now), '3h');
  assert.equal(relativeTime(now - 2 * 86400_000, now), '2d');
});

test('tagging, carousels, videos, and feedback rules work cleanly', () => {
  let state = makeState();
  const tagged = extractTaggedMemberIds('Walk with @alex.rivera and @nobody', state.members);
  assert.deepEqual(tagged, ['alex']);

  state = addPostState(
    state,
    {
      image: '/a.png',
      images: ['/a.png', '/b.png'],
      caption: 'Weekend frames with @alex.rivera #coastal',
      location: 'Porto',
      topic: 'Travel',
    },
    5000,
    'p-carousel',
  );
  const created = state.posts[0];
  assert.deepEqual(getPostMediaList(created), ['/a.png', '/b.png']);
  assert.ok(created.tags.includes('coastal'));
  assert.equal(getTaggedPosts(state.posts, 'alex').length, 1);

  state = addPostState(
    state,
    {
      image: '/poster.png',
      videoUrl: 'blob:demo',
      kind: 'video',
      caption: 'Ocean waves clip',
      location: 'Lisbon',
      topic: 'Nature',
    },
    6000,
    'p-video',
  );
  assert.equal(getVideoPosts(state.posts, 'me').length, 1);

  state = addFeedbackState(
    state,
    { name: 'Elena', email: 'elena@example.com', message: 'Love the carousel!' },
    7000,
    'fb-1',
  );
  assert.equal(state.feedbackEntries?.length, 1);
  assert.equal(state.feedbackEntries?.[0].message, 'Love the carousel!');
});
