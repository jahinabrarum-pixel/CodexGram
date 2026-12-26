import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const rules = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8'),
);

test('firestore.rules enforces rules_version 2 and default-deny safety net', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('every blueprint collection path has an explicit match block', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 10);
  for (const collectionPath of paths) {
    const segment = collectionPath.split('/').filter(Boolean).slice(-2).join('/');
    assert.ok(
      rules.includes(segment.split('/')[0]),
      `Expected match rule for collection path ${collectionPath}`,
    );
  }
});

test('rules enforce Eight Pillars guards (email_verified, isValidId, getAfter, affectedKeys, request.time)', () => {
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /getAfter\(/);
  assert.match(rules, /existsAfter\(/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.doesNotMatch(rules, /allow read:\s*if isSignedIn\(\);/);
  assert.doesNotMatch(rules, /allow list:\s*if isSignedIn\(\);/);
});
