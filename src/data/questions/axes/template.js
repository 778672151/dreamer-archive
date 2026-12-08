// 站位轴：出手 ↔ 旁观
// 12 题，威胁情境与日常情境各 6 题；一半正向显示，一半反向显示。
export const templateItems = [
  { facet: '威胁情境', scale: 'template', dir: 'fwd', prompt: '梦里被追时，你——' },
  { facet: '威胁情境', scale: 'template', dir: 'rev', prompt: '梦里和人起冲突时，你——' },
  { facet: '威胁情境', scale: 'template', dir: 'fwd', prompt: '梦里遇到坠落、被困或考试这类危险时，你——' },
  { facet: '威胁情境', scale: 'template', dir: 'rev', prompt: '梦里有人冤枉你时，你——' },
  { facet: '威胁情境', scale: 'template', dir: 'fwd', prompt: '梦里一扇门打不开、门后有声音时，你——' },
  { facet: '威胁情境', scale: 'template', dir: 'rev', prompt: '梦里有人向你求助时，你——' },

  { facet: '日常情境', scale: 'template', dir: 'fwd', prompt: '梦里需要做一个决定时，你——' },
  { facet: '日常情境', scale: 'template', dir: 'rev', prompt: '梦里迷路、找不到方向时，你——' },
  { facet: '日常情境', scale: 'template', dir: 'fwd', prompt: '梦里所有人等你发言时，你——' },
  { facet: '日常情境', scale: 'template', dir: 'rev', prompt: '梦里有人对你说难听的话时，你——' },
  { facet: '日常情境', scale: 'template', dir: 'fwd', prompt: '梦里你要去一个没去过的地方时，你——' },
  { facet: '日常情境', scale: 'template', dir: 'rev', prompt: '梦里事情突然转向时，你——' }
];
