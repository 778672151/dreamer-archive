// 权重表：所有计分只从这里取数，改方向只改这张表。
// 每条轴 12 道五级评定，五级分别落在 +2 / +1 / 0 / -1 / -2。
export const tokenWeights = {
  // 笔法轴：改写 ↔ 复刻
  FORK_P2: { axis: 'fork', value: 2 },
  FORK_P1: { axis: 'fork', value: 1 },
  FORK_0: { axis: 'fork', value: 0 },
  FORK_N1: { axis: 'fork', value: -1 },
  FORK_N2: { axis: 'fork', value: -2 },
  // 站位轴：出手 ↔ 旁观
  TEMP_P2: { axis: 'template', value: 2 },
  TEMP_P1: { axis: 'template', value: 1 },
  TEMP_0: { axis: 'template', value: 0 },
  TEMP_N1: { axis: 'template', value: -1 },
  TEMP_N2: { axis: 'template', value: -2 },
  // 取材轴：渗透 ↔ 平行
  SRC_P2: { axis: 'source', value: 2 },
  SRC_P1: { axis: 'source', value: 1 },
  SRC_0: { axis: 'source', value: 0 },
  SRC_N1: { axis: 'source', value: -1 },
  SRC_N2: { axis: 'source', value: -2 }
};

export const AXES = {
  fork: {
    key: 'fork',
    label: '笔法',
    left: 'MX',
    right: 'RP',
    leftName: '改写',
    rightName: '复刻',
    codeLeft: '改',
    codeRight: '刻',
    define: '梦拿到白天的素材后，是重写还是照抄',
    tieLabel: '这条线这次几乎持平'
  },
  template: {
    key: 'template',
    label: '站位',
    left: 'ACT',
    right: 'OBS',
    leftName: '出手',
    rightName: '旁观',
    codeLeft: '动',
    codeRight: '观',
    define: '梦里的你是行动者还是观察者',
    tieLabel: '这条线这次几乎持平'
  },
  source: {
    key: 'source',
    label: '取材',
    left: 'PEN',
    right: 'PAR',
    leftName: '渗透',
    rightName: '平行',
    codeLeft: '渗',
    codeRight: '平',
    define: '白天的人和事，进不进夜里',
    tieLabel: '这条线这次几乎持平'
  }
};

export const METRICS = {
  recall: { name: '回想力', note: '醒来能把梦带回来多少' },
  lucidity: { name: '清醒力', note: '梦里认出「这是梦」的容易程度' },
  threat: { name: '威胁梦密度', note: '梦里出现被追、被压、被卡住的频率' },
  symbol: { name: '象征倾向', note: '会不会琢磨梦里的东西在暗示什么' }
};

export const MAX_WEIGHT = 2;
