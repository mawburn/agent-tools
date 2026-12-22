import type { StressCases } from '../helpers.mts'

export default {
  equal: {
    unit: '%',
    data: [{ label: 'a', before: 100, after: 100 }, { label: 'b', before: 100, after: 100 }, { label: 'c', before: 100, after: 100 }],
  },
  'huge tiny': {
    data: [
      { label: 'huge', before: 2.5e9, after: 4e9 },
      { label: 'tiny', before: 0.0001, after: 0.0002 },
      { label: 'small', before: 1, after: 3000000 },
    ],
  },
  'label collision': {
    fails: /data\[0\]\.label and data\[1\]\.label: both shorten to/,
    data: [
      { label: 'Time spent waiting for the database server, replica A', before: 1, after: 2 },
      { label: 'Time spent waiting for the database server, replica B', before: 2, after: 1 },
    ],
  },
  'long text': {
    title: 'A very long title about how every screen in the application now opens much faster than before',
    source: 'sample data · npm run preview -- --loads 20 --throttle 4x --profile cold-cache --report full',
    subtitle: 'A long subtitle that describes what was measured, on which machine, how many times, and which percentile was taken from the runs',
    kicker: 'before and after',
    unit: 'milliseconds',
    callout: { value: '−51%', label: 'the title screen, which was the slowest of all' },
    data: [
      { label: 'Time to first frame on the very long settings screen with every panel open', before: 1530, after: 890 },
      { label: 'src/components/dashboard/widgets/revenue/RevenueBreakdownChart.tsx', before: 1240, after: 610 },
    ],
  },
  'max rows': {
    unit: 'ms',
    data: [
      { label: 'Screen 1', before: 1200, after: 300 },
      { label: 'Screen 2', before: 240, after: 1080 },
      { label: 'Screen 3', before: 1140, after: 350 },
      { label: 'Screen 4', before: 320, after: 1040 },
      { label: 'Screen 5', before: 1080, after: 400 },
      { label: 'Screen 6', before: 400, after: 1000 },
      { label: 'Screen 7', before: 1020, after: 450 },
      { label: 'Screen 8', before: 480, after: 960 },
      { label: 'Screen 9', before: 960, after: 500 },
      { label: 'Screen 10', before: 560, after: 920 },
      { label: 'Screen 11', before: 900, after: 550 },
      { label: 'Screen 12', before: 640, after: 880 },
      { label: 'Screen 13', before: 840, after: 600 },
      { label: 'Screen 14', before: 720, after: 840 },
      { label: 'Screen 15', before: 780, after: 650 },
      { label: 'Screen 16', before: 800, after: 800 },
      { label: 'Screen 17', before: 720, after: 700 },
      { label: 'Screen 18', before: 880, after: 760 },
      { label: 'Screen 19', before: 660, after: 750 },
      { label: 'Screen 20', before: 960, after: 720 },
    ],
  },
  mixed: {
    unit: 'ms',
    data: [
      { label: 'Faster', before: 900, after: 300 },
      { label: 'Slower', before: 300, after: 900 },
      { label: 'Same', before: 500, after: 500 },
      { label: 'Nearly same', before: 500, after: 501 },
      { label: 'Tiny rise', before: 1000, after: 1001 },
      { label: 'Tiny fall', before: 1000, after: 999 },
      { label: 'From zero', before: 0, after: 5 },
      { label: 'To zero', before: 800, after: 0 },
      { label: 'Both zero', before: 0, after: 0 },
      { label: 'Almost gone', before: 1000, after: 2 },
      { label: 'Tenfold', before: 90, after: 900 },
      { label: 'Close', before: 600, after: 620 },
    ],
  },
  negative: { fails: /data\[0\]\.before: expected a finite number, 0 or more/, data: [{ label: 'a', before: -1, after: 2 }] },
  'non latin': {
    unit: 'мс',
    data: [
      { label: 'Главный экран настроек', before: 1530, after: 890 },
      { label: '读取地图画面并加载所有资源文件', before: 610, after: 1240 },
      { label: 'Οθόνη μάχης', before: 500, after: 500 },
      { label: '🚀 launch', before: 300, after: 200 },
      { label: 'شاشة البداية', before: 200, after: 260 },
    ],
  },
  one: { data: [{ label: 'Only row', before: 5, after: 9 }] },
  tiny: { unit: 's', data: [{ label: 'a', before: 0.004, after: 0.008 }, { label: 'b', before: 0.012, after: 0.003 }] },
  'too many': {
    fails: /data: expected an array of 1 to 20 rows, received an array of 21/,
    data: Array.from({ length: 21 }, (_, i) => ({ label: `r${i}`, before: 1, after: 2 })),
  },
  'too wide': {
    fails: /data: the labels and values leave too little room for the plot/,
    unit: 'requests per second',
    data: [{ label: 'A label that is long enough to take the whole label column', before: 0.000001, after: 9e14 }],
  },
  zeros: { data: [{ label: 'a', before: 0, after: 0 }, { label: 'b', before: 0, after: 0 }] },
} satisfies StressCases
