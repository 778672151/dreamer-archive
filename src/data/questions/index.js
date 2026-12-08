// 题目装配：三条轴各 12 道五级评定，四个指标各 5 道频率题，最后两题。
import { forkItems } from './axes/fork.js';
import { templateItems } from './axes/template.js';
import { sourceItems } from './axes/source.js';
import { SCALES } from './axes/scales.js';
import { metricItems } from './metric.js';
import { attentionItem, doorItem } from './extra.js';

export const likertOptions = [
  { value: 1, label: '从不' },
  { value: 2, label: '很少' },
  { value: 3, label: '有时' },
  { value: 4, label: '经常' },
  { value: 5, label: '几乎总是' }
];

export const chapters = [
  {
    id: '笔法',
    title: '第一章 · 梦的笔法',
    note: '回想最近一个月记得的梦。没有对应情节时，按最接近的印象选。'
  },
  {
    id: '站位',
    title: '第二章 · 梦里的你',
    note: '还是最近一个月的梦。凭第一反应选，不用推敲。'
  },
  {
    id: '取材',
    title: '第三章 · 梦的取材',
    note: '最后一段：梦和白天之间，隔得有多远。'
  },
  {
    id: '速写',
    title: '第四章 · 梦的速写',
    note: '下面按过去一个月的实际情况作答：从不、很少、有时、经常、几乎总是。'
  },
  {
    id: '最后两问',
    title: '最后两问',
    note: '两个收尾问题。它们不计入三轴，只用于校验和一句留言。'
  }
];

let seq = 0;
function nextId() {
  seq += 1;
  return `Q${String(seq).padStart(2, '0')}`;
}

function gradedOptions(scaleKey, dir) {
  const base = SCALES[scaleKey];
  const ordered = dir === 'rev' ? base.slice().reverse() : base;
  return ordered.map((option, i) => ({ ...option, pos: 'ABCDE'[i] }));
}

function axisQuestions(items, chapter) {
  return items.map((item) => ({
    id: nextId(),
    kind: 'force',
    chapter,
    facet: item.facet,
    prompt: item.prompt,
    dir: item.dir,
    options: gradedOptions(item.scale, item.dir)
  }));
}

const axisBank = [
  ...axisQuestions(forkItems, '笔法'),
  ...axisQuestions(templateItems, '站位'),
  ...axisQuestions(sourceItems, '取材')
];

const metricBank = metricItems.map((item) => ({
  id: nextId(),
  kind: 'likert',
  chapter: '速写',
  metric: item.metric,
  reverse: item.reverse,
  text: item.text
}));

export const questions = [
  ...axisBank,
  ...metricBank,
  { ...attentionItem, id: nextId(), chapter: '最后两问' },
  { ...doorItem, id: nextId(), chapter: '最后两问' }
];

export const counts = {
  perAxis: forkItems.length,
  perMetric: metricItems.length / 4,
  total: questions.length
};
