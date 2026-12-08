// 五级评定标签：数组顺序固定为 +2 → -2。
// 反向题由 index.js 反转显示，token 仍跟着原来的权重走。
export const SCALES = {
  forkLook: [
    { token: 'FORK_P2', text: '完全不像现实里的样子' },
    { token: 'FORK_P1', text: '大部分不像' },
    { token: 'FORK_0', text: '一半像，一半不像' },
    { token: 'FORK_N1', text: '大部分像' },
    { token: 'FORK_N2', text: '几乎一模一样' }
  ],
  forkPlot: [
    { token: 'FORK_P2', text: '完全变了样' },
    { token: 'FORK_P1', text: '变了大半' },
    { token: 'FORK_0', text: '变了一半' },
    { token: 'FORK_N1', text: '大体还是原样' },
    { token: 'FORK_N2', text: '几乎原样重演' }
  ],
  template: [
    { token: 'TEMP_P2', text: '几乎一直在行动' },
    { token: 'TEMP_P1', text: '多半会行动' },
    { token: 'TEMP_0', text: '一半行动，一半看着' },
    { token: 'TEMP_N1', text: '多半只是看着' },
    { token: 'TEMP_N2', text: '几乎完全是个旁观者' }
  ],
  sourceFreq: [
    { token: 'SRC_P2', text: '几乎每天' },
    { token: 'SRC_P1', text: '一周好几次' },
    { token: 'SRC_0', text: '有时' },
    { token: 'SRC_N1', text: '很少' },
    { token: 'SRC_N2', text: '几乎没有' }
  ],
  sourceLink: [
    { token: 'SRC_P2', text: '几乎都能对应上' },
    { token: 'SRC_P1', text: '多数能对应' },
    { token: 'SRC_0', text: '一半一半' },
    { token: 'SRC_N1', text: '多数对不上' },
    { token: 'SRC_N2', text: '几乎像另一个世界' }
  ]
};
