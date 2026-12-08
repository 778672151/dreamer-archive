// 分享文案：和分享卡同一条信息，但纯文本，方便贴进聊天框。

import { AXES } from '../data/weights.js';

const METRIC_ORDER = ['recall', 'lucidity', 'threat', 'symbol'];

export function buildShareText(result, data) {
  const axisLine = Object.keys(AXES)
    .map((key) => {
      const axis = result.axes[key];
      const meta = AXES[key];
      return `${meta.label}·${axis.sideName} ${axis.pct}%`;
    })
    .join(' ｜ ');

  const metricLine = METRIC_ORDER.map((key) => {
    const meta = result.metricPcts[key];
    const label = { recall: '回想', lucidity: '清醒', threat: '威胁梦', symbol: '象征' }[key];
    return `${label} ${meta}%`;
  }).join(' · ');

  return [
    `${data.name} · ${data.code}`,
    data.oneLiner,
    axisLine,
    metricLine,
    data.tags.map((tag) => `#${tag}`).join(' '),
    '',
    '梦者档案 · 你夜里是谁（解梦主题自我观察）',
    '仅供自我观察，不作诊断或预测。'
  ].join('\n');
}

export function shareFileName(data) {
  return `梦者档案-${data.name}.png`;
}
