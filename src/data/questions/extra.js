// 收尾两题：一题校验作答是否认真，一题只留一句话，都不进三轴。
export const attentionItem = {
  kind: 'attention',
  prompt: '我从来没有做过梦。',
  options: [
    { value: 1, pos: 'A', text: '完全不符合' },
    { value: 2, pos: 'B', text: '不太符合' },
    { value: 3, pos: 'C', text: '比较符合' },
    { value: 4, pos: 'D', text: '非常符合' }
  ],
  joke: '每个人都会做梦，差别只在记不记得。'
};

export const doorItem = {
  kind: 'door',
  prompt: '如果梦里有一扇门，你更想推开哪一扇？',
  options: [
    { value: 'childhood', pos: 'A', text: '门后是小时候住过的地方' },
    { value: 'unknown', pos: 'B', text: '门后是还没发生的事' },
    { value: 'someone', pos: 'C', text: '门后站着某个人' },
    { value: 'nested', pos: 'D', text: '门后还有一扇门' }
  ],
  lines: {
    childhood: '门后是你小时候住过的地方，东西还摆在原来的位置。',
    unknown: '门后是还没发生的事。',
    someone: '门后站着某个人。',
    nested: '门后还有一扇门。'
  }
};
