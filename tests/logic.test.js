import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recommendLevel, resolveStartLevel, recommendModeId} from '../js/difficulty.js';
import {computeStreak, dailyProgress, aggregateWeekly} from '../js/stats.js';
import {nextGlyph} from '../js/modes/marker.js';
import {hasSafetyAck} from '../js/storage.js';

const run = (ts, symptomScore, extra = {}) => ({mode:'vor',ts,level:3,completed:true,symptomScore,...extra});
test('난이도와 증상 경계', () => {
  assert.equal(recommendLevel([], 'vor', false), 3);
  assert.equal(recommendLevel([run(1, 0, {completed:false})], 'vor', false), 2);
  assert.equal(recommendLevel([run(1, 6)], 'vor', false), 3);
  assert.equal(recommendLevel([run(1, 8)], 'vor', false), 2);
  assert.equal(recommendLevel([run(1, null),run(2, null)], 'vor', false), 3);
  assert.equal(recommendLevel([run(2, 5),run(1, null)], 'vor', false), 4);
  assert.equal(recommendLevel([run(1, null,{score:20})], 'vor', true), 3);
  assert.equal(recommendLevel([run(1, 5,{score:15})], 'vor', true), 4);
  assert.deepEqual(resolveStartLevel({sessions:[run(1,8)],mode:'vor',bulkLevel:5,reduceMotion:true}),{level:1,source:'bulk',capped:true});
  assert.equal(recommendModeId([]), 'vor');
});
test('월 경계와 손상 데이터', () => {
  const sessions = [{date:'2026-02-28',durationSec:'60'},{date:'2026-03-01',durationSec:120},{date:'2026-03-01',durationSec:'broken'}];
  assert.equal(computeStreak(sessions,'2026-03-01'),2);
  assert.equal(dailyProgress(sessions,'2026-03-01').minutes,2);
  assert.equal(aggregateWeekly(sessions,'2026-03-01')[5].date,'2026-02-28');
});
test('글자 반복 방지와 모션 감소', () => {
  assert.notEqual(nextGlyph('E', () => 0, false), 'E');
  assert.equal(nextGlyph('K', () => 0, true),'K');
});
test('안전 확인은 정확히 30일 뒤 만료', () => {
  const ttl = 30 * 86400000;
  assert.equal(hasSafetyAck({safetyAck:true},ttl),false);
  assert.equal(hasSafetyAck({safetyAck:true,safetyAckTs:1},ttl),true);
  assert.equal(hasSafetyAck({safetyAck:true,safetyAckTs:1},ttl+1),false);
});

test('모드 추천은 최근 증상과 가중치 동률을 반영', () => {
  const entries=[{id:'pursuit',weight:1},{id:'vor',weight:2}];
  assert.equal(recommendModeId([run(1,0)],entries),'vor');
  assert.equal(recommendModeId([run(1,6)],entries),'pursuit');
});

test('새 미완료 세션이 비점수형 연속 완료를 끊음', () => {
  const sessions=[run(4,2),run(1,0),run(3,0,{completed:false}),run(2,2)];
  assert.equal(recommendLevel(sessions,'vor',false),3);
  assert.equal(recommendLevel(sessions,'vor',false,2),2);
});
