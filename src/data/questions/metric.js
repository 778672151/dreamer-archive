// 四个指标：每个 5 题，过去一个月的频率自评。
// reverse 题在 engine 里按 6 - raw 计分。
export const metricItems = [
  { metric: 'recall', reverse: false, text: '醒来后，我能说出梦里至少两个具体画面。' },
  { metric: 'recall', reverse: false, text: '醒来几分钟内，我还能记住梦里的细节。' },
  { metric: 'recall', reverse: true, text: '大多数早上，我完全不记得夜里做过梦。' },
  { metric: 'recall', reverse: false, text: '我会把记得的梦记下来，或讲给别人听。' },
  { metric: 'recall', reverse: false, text: '我能回忆起梦里出现的人或地方的名字。' },

  { metric: 'lucidity', reverse: false, text: '我在梦里意识到「这是梦」。' },
  { metric: 'lucidity', reverse: false, text: '我能在梦里决定自己下一步做什么。' },
  { metric: 'lucidity', reverse: false, text: '我能改变梦里的场景或自己的样子。' },
  { metric: 'lucidity', reverse: true, text: '梦里的我完全被情节推着走，没法自己做主。' },
  { metric: 'lucidity', reverse: false, text: '我会在梦里检查眼前的东西是不是真的，比如看手或看钟。' },

  { metric: 'threat', reverse: false, text: '我梦见被追、被堵住或逃不掉。' },
  { metric: 'threat', reverse: false, text: '我梦见坠落、溺水或身体失控。' },
  { metric: 'threat', reverse: false, text: '我梦见考试、迟到或当众出丑。' },
  { metric: 'threat', reverse: false, text: '梦里的危险让我心跳加快、出汗或喊出声。' },
  { metric: 'threat', reverse: true, text: '我的梦大多平和，很少出现危险场面。' },

  { metric: 'symbol', reverse: false, text: '醒来后，我会琢磨梦里的某个东西代表什么。' },
  { metric: 'symbol', reverse: false, text: '反复出现的梦，我会记下来或反复想。' },
  { metric: 'symbol', reverse: false, text: '我会把梦里的人或物，和现实里的人或事联系起来。' },
  { metric: 'symbol', reverse: true, text: '梦就是一堆画面，我不太去找它的意义。' },
  { metric: 'symbol', reverse: false, text: '我会和别人讨论梦的含义，或去查解梦。' }
];
