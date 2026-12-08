// 取材轴：渗透 ↔ 平行
// 12 题，白天素材进入梦的频率 6 题、梦与现实的相似度 6 题；一半反向显示。
export const sourceItems = [
  { facet: '进入频率', scale: 'sourceFreq', dir: 'fwd', prompt: '白天见过的人，当晚出现在梦里——' },
  { facet: '进入频率', scale: 'sourceFreq', dir: 'rev', prompt: '白天去过的地方，当晚出现在梦里——' },
  { facet: '进入频率', scale: 'sourceFreq', dir: 'fwd', prompt: '白天发生的事，当晚出现在梦里——' },
  { facet: '进入频率', scale: 'sourceFreq', dir: 'rev', prompt: '白天听过或说过的话，当晚出现在梦里——' },
  { facet: '进入频率', scale: 'sourceFreq', dir: 'fwd', prompt: '白天强烈的情绪，当晚在梦里延续——' },
  { facet: '进入频率', scale: 'sourceFreq', dir: 'rev', prompt: '白天正在担心的事，当晚进入梦里——' },

  { facet: '现实相似度', scale: 'sourceLink', dir: 'fwd', prompt: '梦里的人，和现实里认识的人——' },
  { facet: '现实相似度', scale: 'sourceLink', dir: 'rev', prompt: '梦里的地方，和现实里去过的地点——' },
  { facet: '现实相似度', scale: 'sourceLink', dir: 'fwd', prompt: '梦里的情节，和最近发生的事——' },
  { facet: '现实相似度', scale: 'sourceLink', dir: 'rev', prompt: '梦里的情绪，和白天没处理完的情绪——' },
  { facet: '现实相似度', scale: 'sourceLink', dir: 'fwd', prompt: '梦的整体氛围，和最近的生活状态——' },
  { facet: '现实相似度', scale: 'sourceLink', dir: 'rev', prompt: '梦里的物品，和现实里用过的东西——' }
];
