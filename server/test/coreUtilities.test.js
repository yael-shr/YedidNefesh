import test from 'node:test';
import assert from 'node:assert/strict';
import { extractYoutubeVideoId } from '../services/youtubeVideoService.js';
import { rankCandidatesDeterministically, withCtr } from '../services/advertisingCoreService.js';
import { calculateMaxLogValues } from '../services/feedScoringService.js';

test('extractYoutubeVideoId accepts common YouTube URLs', () => {
  assert.equal(
    extractYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ'),
    'dQw4w9WgXcQ'
  );
  assert.equal(
    extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    'dQw4w9WgXcQ'
  );
  assert.equal(extractYoutubeVideoId('invalid'), null);
});

test('withCtr calculates a bounded percentage', () => {
  assert.equal(withCtr({ impressionsCount: 10, clicksCount: 2 }).ctr, 20);
  assert.equal(withCtr({ impressionsCount: 0, clicksCount: 2 }).ctr, 0);
});

test('rankCandidatesDeterministically prefers category and lower spend', () => {
  const candidates = [
    { _id: 'a', budgetTotal: 100, spent: 80, createdAt: new Date('2025-01-01'), targetCategories: ['one'] },
    { _id: 'b', budgetTotal: 100, spent: 20, createdAt: new Date('2025-01-02'), targetCategories: ['one'] },
  ];
  const ranked = rankCandidatesDeterministically(candidates, 'one');
  assert.equal(String(ranked[0]._id), 'b');
});

test('calculateMaxLogValues normalizes views and likes', () => {
  const values = calculateMaxLogValues([
    { viewsCount: 99, likesCount: 9 },
    { viewsCount: 999, likesCount: 99 },
  ]);
  assert.ok(values.maxLogViews > values.maxLogLikes);
});
