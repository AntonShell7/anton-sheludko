import test from 'node:test';
import assert from 'node:assert/strict';
import { compareAchievements, collectionCovers } from '../lib/award-presentation.mjs';
import { COLLECTIONS } from '../lib/achievement-meta.mjs';

const award = (title, overrides = {}) => ({ title, year:2026, category:'Hockey', language:'en', preview:{}, ...overrides });

test('collections follow the requested order and present results before participation', () => {
  assert.deepEqual(COLLECTIONS.map(group => group.title), ['IT Awards', 'Olympiads', 'Hockey Awards', 'Other Awards']);
  const entries = [
    award('AI Olympiad — qualifying stage', { category:'Olympiad' }),
    award('DANO — first qualifying round', { category:'Olympiad', year:2024 }),
    award('DANO — second qualifying round', { category:'Olympiad' }),
    award('DANO — first qualifying round', { category:'Olympiad' }),
  ].sort(compareAchievements);
  assert.equal(entries[0].title, 'DANO — second qualifying round');
  assert.deepEqual(entries.slice(1,3).map(record => record.year), [2026,2024]);
  assert.equal(entries.at(-1).title, 'AI Olympiad — qualifying stage');
});

test('hockey cover includes the red first-place diploma and avoids the two purple-series covers', () => {
  const records = [
    award('Children of Primorye — Phygital Hockey'),
    award('Children of Primorye — 3×3 Hockey'),
    award('Far Eastern Championship — U12', { language:'ru' }),
    award('Far Eastern Championship — U12'),
    award('Shenyang Revitalization Cup'),
  ];
  const covers = collectionCovers(records);
  assert.equal(covers.length, 3);
  assert.equal(covers[0].title, 'Far Eastern Championship — U12');
  assert.equal(covers[0].language, 'en');
  assert.equal(covers.filter(record => record.title.startsWith('Children of Primorye')).length, 1);
});

test('a translation and its original never occupy two cover positions', () => {
  const covers = collectionCovers([
    award('School Chess Championship', { category:'Other', language:'en' }),
    award('School Chess Championship', { category:'Other', language:'ru' }),
    award('Municipal Futsal Competition', { category:'Other', language:'ru' }),
    award('School Recognition', { category:'Other', language:'ru' }),
  ]);
  assert.equal(covers.length,3);
  assert.equal(new Set(covers.map(record => record.title)).size,3);
  assert.equal(covers[0].language,'en');
});
