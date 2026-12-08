import test from 'node:test';
import assert from 'node:assert/strict';

import { questions, chapters, likertOptions, counts } from '../src/data/questions/index.js';
import { tokenWeights, AXES } from '../src/data/weights.js';
import { results, hidden } from '../src/data/results.js';

const FORCE_CHAPTERS = ['笔法', '站位', '取材'];
const TOKENS = {
  fork: ['FORK_P2', 'FORK_P1', 'FORK_0', 'FORK_N1', 'FORK_N2'],
  template: ['TEMP_P2', 'TEMP_P1', 'TEMP_0', 'TEMP_N1', 'TEMP_N2'],
  source: ['SRC_P2', 'SRC_P1', 'SRC_0', 'SRC_N1', 'SRC_N2']
};

function axisKeyOf(chapter) {
  return Object.keys(AXES).find((key) => AXES[key].label === chapter);
}

test('58 题，编号连续，章节顺序正确', () => {
  assert.equal(questions.length, 58);
  assert.deepEqual(counts, { perAxis: 12, perMetric: 5, total: 58 });
  questions.forEach((q, i) => {
    assert.equal(q.id, `Q${String(i + 1).padStart(2, '0')}`);
  });

  const range = (from, to) => questions.slice(from, to);
  assert.deepEqual(new Set(range(0, 12).map((q) => q.chapter)), new Set(['笔法']));
  assert.deepEqual(new Set(range(12, 24).map((q) => q.chapter)), new Set(['站位']));
  assert.deepEqual(new Set(range(24, 36).map((q) => q.chapter)), new Set(['取材']));
  assert.deepEqual(new Set(range(36, 56).map((q) => q.chapter)), new Set(['速写']));
  assert.deepEqual(new Set(range(56, 58).map((q) => q.chapter)), new Set(['最后两问']));
  assert.equal(chapters.length, 5);
});

test('36 道五级评定：每轴 12 题、五个同质选项、正反各半', () => {
  const forceQuestions = questions.filter((q) => q.kind === 'force');
  assert.equal(forceQuestions.length, 36);

  const perAxis = {};
  const positionTotals = { A: 0, B: 0, C: 0, D: 0, E: 0 };
  const perAxisPositions = {};

  for (const q of forceQuestions) {
    const axisKey = axisKeyOf(q.chapter);
    assert.ok(axisKey, `${q.id} 的章节没有对应轴`);
    perAxis[q.chapter] = (perAxis[q.chapter] || 0) + 1;
    perAxisPositions[axisKey] ||= { A: 0, B: 0, C: 0, D: 0, E: 0 };

    assert.equal(q.options.length, 5, `${q.id} 应有 5 个选项`);
    assert.deepEqual(q.options.map((o) => o.pos), ['A', 'B', 'C', 'D', 'E']);

    const tokens = q.options.map((o) => o.token);
    assert.deepEqual(new Set(tokens), new Set(TOKENS[axisKey]), `${q.id} 的 token 集合不对`);
    assert.equal(new Set(tokens).size, 5, `${q.id} 的 token 不应重复`);

    const weights = q.options.map((o) => tokenWeights[o.token].value).sort((a, b) => a - b);
    assert.deepEqual(weights, [-2, -1, 0, 1, 2], `${q.id} 的权重应覆盖五档`);
    for (const option of q.options) {
      assert.equal(tokenWeights[option.token].axis, axisKey, `${q.id} 的 token 跨轴`);
      positionTotals[option.pos] += 1;
      perAxisPositions[axisKey][option.pos] += 1;
    }

    const poleToken = q.dir === 'fwd' ? TOKENS[axisKey][0] : TOKENS[axisKey][4];
    assert.equal(q.options[0].token, poleToken, `${q.id} 的显示方向与 dir 不一致`);
  }

  for (const chapter of FORCE_CHAPTERS) assert.equal(perAxis[chapter], 12);
  for (const axisKey of Object.keys(TOKENS)) {
    assert.deepEqual(perAxisPositions[axisKey], { A: 12, B: 12, C: 12, D: 12, E: 12 });
  }
  for (const pos of Object.keys(positionTotals)) {
    assert.equal(positionTotals[pos], 36, `位置 ${pos} 出现 ${positionTotals[pos]} 次`);
  }

  for (const chapter of FORCE_CHAPTERS) {
    const items = forceQuestions.filter((q) => q.chapter === chapter);
    assert.equal(items.filter((q) => q.dir === 'fwd').length, 6, `${chapter} 正向题应为 6`);
    assert.equal(items.filter((q) => q.dir === 'rev').length, 6, `${chapter} 反向题应为 6`);
    const facets = new Set(items.map((q) => q.facet));
    assert.equal(facets.size, 2, `${chapter} 应覆盖两个内容面`);
    for (const facet of facets) {
      assert.equal(items.filter((q) => q.facet === facet).length, 6, `${chapter}/${facet} 应为 6 题`);
    }
  }
});

test('20 道频率题：每指标 5 题，1 道反向，五档标签', () => {
  const likert = questions.filter((q) => q.kind === 'likert');
  assert.equal(likert.length, 20);
  assert.deepEqual(likertOptions.map((o) => o.value), [1, 2, 3, 4, 5]);
  assert.deepEqual(likertOptions.map((o) => o.label), ['从不', '很少', '有时', '经常', '几乎总是']);

  for (const metric of ['recall', 'lucidity', 'threat', 'symbol']) {
    const items = likert.filter((q) => q.metric === metric);
    assert.equal(items.length, 5, `${metric} 应有 5 题`);
    assert.equal(items.filter((q) => q.reverse).length, 1, `${metric} 应有 1 道反向题`);
    for (const q of items) {
      assert.equal(typeof q.text, 'string');
      assert.ok(q.text.length >= 8, `${q.id} 题干太短`);
    }
  }
});

test('两道场外题：注意力题四档，梦之门四个方向', () => {
  const attention = questions[56];
  const door = questions[57];
  assert.equal(attention.kind, 'attention');
  assert.deepEqual(attention.options.map((o) => o.value), [1, 2, 3, 4]);
  assert.equal(door.kind, 'door');
  assert.deepEqual(door.options.map((o) => o.value), ['childhood', 'unknown', 'someone', 'nested']);
  for (const key of door.options.map((o) => o.value)) {
    assert.ok(door.lines[key], `缺少 ${key} 的梦之门文案`);
  }
});

test('题库文案没有占位符和网络梗残留', () => {
  const blob = JSON.stringify(questions);
  assert.doesNotMatch(blob, /undefined|NaN|TODO|Lorem|placeholder/i);
  for (const q of questions) {
    const prompt = q.kind === 'likert' ? q.text : q.prompt;
    assert.ok(prompt.length >= 8 && prompt.length <= 90, `${q.id} 题干长度异常：${prompt.length}`);
    if (q.kind === 'force' || q.kind === 'attention' || q.kind === 'door') {
      for (const option of q.options) {
        assert.ok(option.text && option.text.length <= 44, `${q.id} 有选项过长或为空`);
      }
    }
  }
});

test('八套主结果齐全：组合、字段、搭子对称', () => {
  const codes = Object.keys(results);
  assert.equal(codes.length, 8);
  const expected = new Set();
  for (const a of ['改', '刻']) for (const b of ['动', '观']) for (const c of ['渗', '平']) expected.add(a + b + c);
  assert.deepEqual(new Set(codes), expected);

  const names = new Set();
  for (const [code, data] of Object.entries(results)) {
    assert.equal(data.code, code);
    assert.ok(data.name.length >= 2 && data.name.length <= 4);
    assert.equal(names.has(data.name), false, `重名：${data.name}`);
    names.add(data.name);

    assert.ok(data.oneLiner.length >= 10);
    assert.ok(data.intro.length >= 40);
    assert.deepEqual(Object.keys(data.cards), ['今夜梦里', '醒来之后', '关系里', '卡住时', '生活态度']);
    for (const text of Object.values(data.cards)) assert.ok(text.length >= 15);
    assert.equal(data.scenes.length, 3);
    for (const scene of data.scenes) {
      assert.ok(scene.time && scene.text);
    }
    assert.equal(data.symbols.length, 3);
    for (const symbol of data.symbols) assert.ok(symbol.name && symbol.reading);
    assert.equal(data.tags.length, 4);
    assert.equal(new Set(data.tags).size, 4);
    for (const field of ['skill', 'drain', 'misread', 'task', 'translation', 'comment', 'matchNote', 'clashNote', 'shareQuote']) {
      assert.ok(data[field] && data[field].length >= 8, `${code}.${field} 缺失`);
    }

    const match = results[data.matchCode];
    const clash = results[data.clashCode];
    assert.ok(match, `${code} 的搭子 ${data.matchCode} 不存在`);
    assert.ok(clash, `${code} 的相克 ${data.clashCode} 不存在`);
    assert.equal(match.name, data.match);
    assert.equal(clash.name, data.clash);
    assert.equal(match.matchCode, code, `${code} 与 ${data.matchCode} 的搭子关系不对称`);
    assert.equal(clash.clashCode, code, `${code} 与 ${data.clashCode} 的相克关系不对称`);
  }
});

test('两个隐藏结局字段完整、名字不与主类型冲突', () => {
  assert.equal(Object.keys(hidden).length, 2);
  const names = new Set(Object.values(results).map((r) => r.name));
  for (const [key, data] of Object.entries(hidden)) {
    assert.equal(data.code, key);
    assert.equal(names.has(data.name), false);
    assert.equal(Object.keys(data.cards).length, 5);
    assert.equal(data.scenes.length, 3);
    assert.equal(data.symbols.length, 3);
    assert.equal(data.tags.length, 4);
    for (const field of ['oneLiner', 'intro', 'skill', 'drain', 'misread', 'task', 'comment', 'matchNote', 'clashNote', 'shareQuote']) {
      assert.ok(data[field] && data[field].length >= 8, `${key}.${field} 缺失`);
    }
  }
});

test('结果文案不写死诊断与吉凶判断', () => {
  const blob = JSON.stringify({ results, hidden });
  assert.doesNotMatch(blob, /心理疾病|精神疾病|抑郁症|焦虑症|一定能治|包治/);
  assert.doesNotMatch(blob, /undefined|NaN|TODO|Lorem/i);
});

test('结果文案不使用“不是……而是……”式对偶和引号金句', () => {
  const blob = JSON.stringify({ results, hidden });
  assert.doesNotMatch(blob, /不是/);
  assert.doesNotMatch(blob, /而是/);
  assert.doesNotMatch(blob, /其实你|你以为|骨子里|天生|注定/);
  for (const data of [...Object.values(results), ...Object.values(hidden)]) {
    assert.doesNotMatch(data.comment, /^「|」$/);
  }
});
