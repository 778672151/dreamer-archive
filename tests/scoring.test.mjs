import test from 'node:test';
import assert from 'node:assert/strict';

import { questions } from '../src/data/questions/index.js';
import { score, resolveEnding } from '../src/core/engine.js';

const LEFT = { 笔法: 'FORK_P2', 站位: 'TEMP_P2', 取材: 'SRC_P2' };
const RIGHT = { 笔法: 'FORK_N2', 站位: 'TEMP_N2', 取材: 'SRC_N2' };

const attentionId = questions.find((q) => q.kind === 'attention').id;
const doorId = questions.find((q) => q.kind === 'door').id;

function fill(overrides = {}) {
  const answers = {};
  const forced = overrides.force || LEFT;
  for (const q of questions) {
    if (q.kind === 'force') answers[q.id] = { choice: forced[q.chapter] };
    else if (q.kind === 'likert') answers[q.id] = q.reverse ? 1 : 5;
    else if (q.kind === 'attention') answers[q.id] = 1;
    else if (q.kind === 'door') answers[q.id] = 'unknown';
  }
  return Object.assign(answers, overrides.answers || {});
}

function setMetric(answers, metric, value) {
  for (const q of questions) {
    if (q.kind === 'likert' && q.metric === metric) {
      answers[q.id] = q.reverse ? 6 - value : value;
    }
  }
  return answers;
}

test('全部选左极：类型码、百分比、清晰度', () => {
  const r = score(fill());
  assert.equal(r.typeCode, '改动渗');
  assert.equal(r.answered, 58);
  assert.equal(r.missing.length, 0);
  assert.equal(r.clarity, 100);
  assert.equal(r.quality.level, 'high');
  assert.equal(r.uncertain, false);
  for (const key of ['fork', 'template', 'source']) {
    assert.equal(r.axes[key].pct, 99);
    assert.equal(r.axes[key].side, 'left');
    assert.equal(r.axes[key].tie, false);
    assert.equal(r.axes[key].max, 24);
  }
  assert.deepEqual(r.metricPcts, { recall: 100, lucidity: 100, threat: 100, symbol: 100 });
});

test('全部选右极：类型码与百分比', () => {
  const r = score(fill({ force: RIGHT }));
  assert.equal(r.typeCode, '刻观平');
  for (const key of ['fork', 'template', 'source']) {
    assert.equal(r.axes[key].pct, 1);
    assert.equal(r.axes[key].side, 'right');
  }
  const ending = resolveEnding(r);
  assert.equal(ending.primary, '清醒的旁观者');
});

test('混合极：第三条组合也能算对', () => {
  const r = score(fill({ force: { 笔法: 'FORK_P2', 站位: 'TEMP_N2', 取材: 'SRC_P2' } }));
  assert.equal(r.typeCode, '改观渗');
  assert.equal(r.axes.fork.side, 'left');
  assert.equal(r.axes.template.side, 'right');
  assert.equal(r.axes.source.side, 'left');
});

test('反向题按 6 - raw 计分', () => {
  const answers = fill();
  setMetric(answers, 'recall', 1);
  const r = score(answers);
  assert.equal(r.metricPcts.recall, 0);
  assert.equal(r.quality.recallLow, true);
  assert.equal(r.quality.level, 'low');
});

test('单轴净分为 0 时标记为持平，百分比 50', () => {
  const answers = fill();
  const forkQuestions = questions.filter((q) => q.chapter === '笔法');
  forkQuestions.forEach((q, i) => {
    answers[q.id] = { choice: i < 6 ? 'FORK_P2' : 'FORK_N2' };
  });
  const r = score(answers);
  assert.equal(r.axes.fork.score, 0);
  assert.equal(r.axes.fork.pct, 50);
  assert.equal(r.axes.fork.tie, true);
  assert.equal(r.quality.tieCount, 1);
  assert.equal(r.quality.level, 'medium');
});

test('连续同位置作答会被标成直线作答', () => {
  const answers = fill();
  for (const q of questions.filter((q) => q.kind === 'force')) {
    answers[q.id] = { choice: q.options[0].token };
  }
  const r = score(answers);
  assert.equal(r.quality.straightLine, true);
  assert.equal(r.quality.level, 'low');
});

test('注意力题与低回想矛盾时降低稳定度', () => {
  const answers = fill();
  answers[attentionId] = 3;
  setMetric(answers, 'recall', 5);
  const r = score(answers);
  assert.equal(r.quality.attentionFail, true);
  assert.equal(r.quality.level, 'low');
  assert.match(r.attentionJoke, /每个人都会做梦/);
});

test('隐藏结局「清醒的旁观者」：旁观 + 高清醒 + 高回想', () => {
  const answers = fill({ force: { 笔法: 'FORK_P2', 站位: 'TEMP_N2', 取材: 'SRC_P2' } });
  setMetric(answers, 'lucidity', 5);
  setMetric(answers, 'recall', 5);
  setMetric(answers, 'threat', 3);
  const r = score(answers);
  const ending = resolveEnding(r);
  assert.equal(ending.primary, '清醒的旁观者');
  assert.equal(ending.secondary, null);
});

test('隐藏结局「逆流的人」：复刻 + 出手 + 高威胁梦密度', () => {
  const answers = fill({ force: { 笔法: 'FORK_N2', 站位: 'TEMP_P2', 取材: 'SRC_P2' } });
  setMetric(answers, 'threat', 5);
  setMetric(answers, 'lucidity', 3);
  setMetric(answers, 'recall', 3);
  const r = score(answers);
  const ending = resolveEnding(r);
  assert.equal(ending.primary, '逆流的人');
  assert.equal(ending.secondary, null);
});

test('「清醒的旁观者」不会在出手的人身上触发', () => {
  const answers = fill();
  setMetric(answers, 'lucidity', 5);
  setMetric(answers, 'recall', 5);
  assert.equal(resolveEnding(score(answers)).primary, null);
});

test('三轴都靠近中线时标记为不确定', () => {
  const answers = fill();
  for (const q of questions.filter((q) => q.kind === 'force')) {
    answers[q.id] = { choice: q.options[2].token };
  }
  const r = score(answers);
  assert.equal(r.uncertain, true);
  assert.equal(r.quality.tieCount, 3);
  assert.equal(r.quality.level, 'low');
});

test('梦之门映射到对应的一句话', () => {
  assert.match(score(fill({ answers: { [doorId]: 'nested' } })).doorLine, /还有一扇门/);
  assert.match(score(fill({ answers: { [doorId]: 'childhood' } })).doorLine, /小时候住过的地方/);
  assert.match(score(fill({ answers: { [doorId]: 'someone' } })).doorLine, /某个人/);
});

test('空白答卷不抛错，缺题被列出', () => {
  const r = score({});
  assert.equal(r.answered, 0);
  assert.equal(r.missing.length, 58);
  assert.equal(r.clarity, 0);
  assert.equal(r.quality.tieCount, 3);
  for (const key of Object.keys(r.axes)) {
    assert.equal(r.axes[key].pct, 50);
    assert.equal(Number.isNaN(r.axes[key].pct), false);
  }
  assert.equal(r.typeCode.length, 3);
});
