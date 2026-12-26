# Codexgram Security Specification

## 1. Data Invariants
1. **Identity Integrity**: A user may only create/update their own public profile (`/users/{userId}`) and private info (`/users/{userId}/private/info`) when `request.auth.uid == userId` and `email_verified == true`.
2. **PII Isolation**: Emails and onboarding state live strictly inside `/users/{userId}/private/info` and are never stored on `/users/{userId}`. Feedback entries (`/feedback/{feedbackId}`) can only be read by their author.
3. **Post Ownership & Atomic Likes**: Posts can only be created with `authorId == request.auth.uid`, `likesCount == 0`, `commentsCount == 0`, and `createdAt == request.time`. Only the post author can edit caption/location/title/tags/taggedUserIds/topic or delete the post. Liking a post must atomically write `/posts/{postId}/likes/{uid}` and increment `likesCount` by exactly `1` (verified via `getAfter`).
4. **Master Gate Subcollections**: Comments and likes require the parent post to exist. Direct messages require the sender/reader to be inside the parent conversation's 2-member `participantIds` list.
5. **Follow Integrity**: Follow edges use deterministic ID `{followerId}_{followingId}`, forbid self-follows, and can only be created or deleted by `followerId`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`; `createdAt` is immutable on update.
7. **Bounds & Strict Keys**: Every string, array, and ID is validated for type, regex, and max length (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Identity Spoofing on Post Create**: `{ "authorId": "other_uid", "image": "https://x.com/a.jpg", "location": "", "caption": "spoof", "tags": [], "topic": "Travel", "kind": "image", "visibility": "public", "likesCount": 0, "commentsCount": 0, "createdAt": "server", "updatedAt": "server" }`
2. **Shadow / Ghost Field on User Profile**: `{ "username": "alice", "name": "Alice", "isAdmin": true, ... }`
3. **PII Leak (Read Another User's Private Info)**: `GET /users/victim_uid/private/info` by `attacker_uid`
4. **Unverified Email Write**: Creating a post with `request.auth.token.email_verified == false`
5. **ID Poisoning**: Creating `/posts/<200-char-invalid-id!@#>`
6. **Client-Forged Like Inflation**: Updating `/posts/{postId}` to `{ "likesCount": 999999, "updatedAt": "server" }`
7. **Non-Atomic Like Counter Update**: Updating `likesCount` by `+1` without creating `/posts/{postId}/likes/{uid}` in the same batch
8. **Self-Follow Edge**: Creating `/follows/uid_uid` with `{ "followerId": "uid", "followingId": "uid" }`
9. **DM Eavesdropping**: Listing `/conversations/{convId}/messages` when `request.auth.uid` is not in `participantIds`
10. **DM Sender Forgery**: Creating a message in a valid conversation with `senderId: "peer_uid"`
11. **Oversized Caption / Value Poisoning**: Creating a post with a 1,000-char caption (`maxLength: 400`) or invalid `topic: "Hacked"`
12. **Mutating Immutable `createdAt` / Cross-User Comment Delete**: Updating `createdAt` on a post or deleting another user's comment

## 3. Verification
See `firestore.rules.test.ts` (static structural & logic assertions run with `node:test`) and ESLint check via `@firebase/eslint-plugin-security-rules`.
