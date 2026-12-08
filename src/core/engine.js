// 纯计分：不读 DOM、不读时间、不随机。
// 输入 answers：{ Q01: { choice: 'FORK_P2' }, ..., Q37: 4, ... }
// 输出：三轴分数与偏向、四个指标、清晰度、类型码、稳定度、隐藏结局、梦之门那句话。
//
// 设计要点：
// - 每条轴 12 题，五级权重 +2/+1/0/-1/-2，单轴满分 24。
// - 题型固定、选项同质，不做「四种不同行为」的迫选。
// - 指标按过去一个月的频率作答，反向题在计分时翻转。
// - 稳定度是内部自检，不是信度系数：只标出明显乱答、近中线、低回想三类情况。

import { questions } from '../data/questions/index.js';
import { tokenWeights, AXES, METRICS } from '../data/weights.js';

const AXIS_KEYS = ['fork', 'template', 'source'];
const FORCE_KIND = 'force';

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function axisInit() {
  return {
    score: 0,
    max: 0,
    n: 0,
    last3: [],
    evidence: null
  };
}

function metricInit() {
  return { sum: 0, n: 0 };
}

function longestRunOf(list) {
  if (!list.length) return 0;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < list.length; i += 1) {
    if (list[i] === list[i - 1]) run += 1;
    else run = 1;
    if (run > longest) longest = run;
  }
  return longest;
}

export function score(answers = {}) {
  const axes = { fork: axisInit(), template: axisInit(), source: axisInit() };
  const metrics = { recall: metricInit(), lucidity: metricInit(), threat: metricInit(), symbol: metricInit() };
  const missing = [];
  const axisTrace = [];
  const metricTrace = [];
  let answered = 0;

  for (const q of questions) {
    const raw = answers[q.id];
    const has = raw !== undefined && raw !== null && raw !== '';
    if (!has) {
      missing.push(q.id);
      continue;
    }
    answered += 1;

    if (q.kind === FORCE_KIND) {
      const token = typeof raw === 'string' ? raw : raw.choice;
      const weight = tokenWeights[token];
      if (!weight) throw new Error(`未知的选项 token: ${token}`);
      const ax = axes[weight.axis];
      ax.score += weight.value;
      ax.max += Math.max(...q.options.map((o) => Math.abs(tokenWeights[o.token].value)));
      ax.n += 1;
      ax.last3.push(weight.value);
      if (ax.last3.length > 3) ax.last3.shift();

      const chosenIndex = q.options.findIndex((o) => o.token === token);
      if (chosenIndex >= 0) axisTrace.push(chosenIndex);

      const chosen = q.options[chosenIndex];
      const absW = Math.abs(weight.value);
      if (absW > 0 && (!ax.evidence || absW > ax.evidence.absW)) {
        ax.evidence = {
          qid: q.id,
          prompt: q.prompt,
          text: chosen ? chosen.text : '',
          weight: weight.value,
          absW
        };
      }
    } else if (q.kind === 'likert' && q.metric) {
      const value = Number(raw);
      if (!Number.isFinite(value)) continue;
      const keyed = q.reverse ? 6 - value : value;
      metrics[q.metric].sum += keyed;
      metrics[q.metric].n += 1;
      metricTrace.push(clamp(Math.round(value), 1, 5) - 1);
    }
  }

  AXIS_KEYS.forEach((key) => {
    const ax = axes[key];
    const meta = AXES[key];
    let side;
    if (ax.score > 0) side = 'left';
    else if (ax.score < 0) side = 'right';
    else {
      const net = ax.last3.reduce((s, v) => s + v, 0);
      side = net >= 0 ? 'left' : 'right';
    }
    const pct = ax.max === 0 ? 50 : clamp(Math.round(50 + (ax.score / ax.max) * 50), 1, 99);
    ax.side = side;
    ax.sideName = side === 'left' ? meta.leftName : meta.rightName;
    ax.sideCode = side === 'left' ? meta.codeLeft : meta.codeRight;
    ax.pct = pct;
    ax.otherPct = 100 - pct;
    ax.strength = Math.max(pct, 100 - pct);
    ax.tie = Math.abs(ax.score) <= 3;
    ax.zero = ax.score === 0;
    delete ax.last3;
  });

  const clarity = Math.round(
    (AXIS_KEYS.reduce(
      (sum, key) => sum + (axes[key].max ? Math.abs(axes[key].score) / axes[key].max : 0),
      0
    ) /
      AXIS_KEYS.length) *
      100
  );

  const metricPcts = {};
  Object.keys(METRICS).forEach((key) => {
    const m = metrics[key];
    const mean = m.n ? m.sum / m.n : 3;
    metricPcts[key] = clamp(Math.round(((mean - 1) / 4) * 100), 0, 100);
  });
  const pctList = Object.values(metricPcts);
  const spread = Math.max(...pctList) - Math.min(...pctList);

  const typeCode = AXIS_KEYS.map((key) => axes[key].sideCode).join('');
  const doorQ = questions.find((q) => q.kind === 'door');
  const attentionQ = questions.find((q) => q.kind === 'attention');
  const doorKey = doorQ ? answers[doorQ.id] || null : null;
  const doorLine = doorKey && doorQ ? doorQ.lines[doorKey] || null : null;
  const attentionRaw = attentionQ ? Number(answers[attentionQ.id]) : NaN;
  const attentionJoke = attentionQ && attentionRaw >= 3 ? attentionQ.joke : null;

  const tieCount = AXIS_KEYS.filter((key) => axes[key].tie).length;
  const recallPct = metricPcts.recall;
  const longestAxisRun = longestRunOf(axisTrace);
  const straightLine = longestAxisRun >= 12;
  const metricFlat = metricTrace.length >= 20 && new Set(metricTrace).size === 1;
  const attentionFail = Number.isFinite(attentionRaw) && attentionRaw >= 3 && recallPct >= 40;
  const recallLow = recallPct < 30;

  let level = 'high';
  if (tieCount === 1 || recallPct < 40 || metricFlat) level = 'medium';
  if (attentionFail || straightLine || tieCount >= 2 || recallPct < 25) level = 'low';

  const quality = {
    level,
    tieCount,
    straightLine,
    metricFlat,
    attentionFail,
    recallLow,
    longestAxisRun
  };

  return {
    answered,
    total: questions.length,
    missing,
    axes,
    metrics,
    metricPcts,
    spread,
    clarity,
    typeCode,
    uncertain: tieCount >= 2,
    quality,
    doorKey,
    doorLine,
    attentionJoke
  };
}

export function resolveEnding(result) {
  const { axes, metricPcts } = result;
  const strong = (key, side) => axes[key].side === side && axes[key].strength >= 60;
  const confident = !result.quality || result.quality.level !== 'low';

  const hidden = [];
  if (
    confident &&
    strong('template', 'right') &&
    metricPcts.lucidity >= 70 &&
    metricPcts.recall >= 70
  ) {
    hidden.push('清醒的旁观者');
  }
  if (
    confident &&
    strong('fork', 'right') &&
    strong('template', 'left') &&
    metricPcts.threat >= 70
  ) {
    hidden.push('逆流的人');
  }

  return {
    primary: hidden[0] || null,
    secondary: hidden[1] || null,
    all: hidden
  };
}
