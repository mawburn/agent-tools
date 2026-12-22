import type { StressCases } from '../helpers.mts'

export default {
  equal: {
    data: [
      { label: 'Stage reached', from: 6, to: 6, better: 'up' },
      { label: 'Gold', from: 0, to: 0, better: 'down' },
      { label: 'Errors', from: 5, to: 5, better: 'up' },
    ],
  },
  'huge tiny': {
    data: [
      { label: 'Huge', from: 1e12, to: 2e12, better: 'up' },
      { label: 'Tiny', from: 4e-12, to: 2e-12, better: 'down' },
      { label: 'Jump from nearly nothing', from: 1, to: 1000000, better: 'down' },
    ],
  },
  'label collision': {
    fails: /data\[0\]\.label and data\[1\]\.label: both shorten to/,
    data: [
      { label: 'Time spent waiting for the database server to answer, replica A', from: 1, to: 2, better: 'up' },
      { label: 'Time spent waiting for the database server to answer, replica B', from: 1, to: 2, better: 'up' },
      { label: 'C', from: 1, to: 2, better: 'up' },
    ],
  },
  'long text': {
    title: 'A very long title that keeps on going about the results of this branch compared with the main branch over many runs',
    subtitle: 'A long subtitle describing what was measured across two hundred bot runs on both branches of the repository',
    data: [
      {
        label: 'Median time spent waiting for the database server replica to answer a query',
        from: 84000.5,
        to: 123456.75,
        better: 'down',
        unit: 'ms CPU',
      },
      { label: 'src/very-long-directory/another-long-directory/deeper/manifest.ts', from: 10, to: 30, better: 'up' },
      { label: 'Short', from: 1, to: 2, better: 'up' },
    ],
  },
  negative: { fails: /data\[0\]\.from: expected a finite number, 0 or more, received -1/, data: [{ label: 'A', from: -1, to: 2, better: 'up' }] },
  'non latin': {
    title: '更安全的战斗,更深入的探索',
    data: [
      { label: '每场战斗的平均死亡次数和其他统计数据以及更多内容', from: 2.4, to: 1.6, better: 'down', unit: '次' },
      { label: 'Достигнутый этап прохождения', from: 6, to: 8, better: 'up' },
      { label: 'Χρυσός στο στάδιο πέντε 🎮', from: 1840, to: 1520, better: 'up' },
    ],
  },
  one: { data: [{ label: 'Deaths per battle', from: 2.4, to: 1.6, better: 'down' }] },
  'shared unit': { fails: /unit: .*set unit on each tile/, unit: 'ms', data: [{ label: 'A', from: 1, to: 2, better: 'up' }] },
  'too many': {
    fails: /data: expected an array of 1 to 3 tiles, received an array of 4/,
    data: [
      { label: 'A', from: 1, to: 2, better: 'up' },
      { label: 'B', from: 1, to: 2, better: 'up' },
      { label: 'C', from: 1, to: 2, better: 'up' },
      { label: 'D', from: 1, to: 2, better: 'up' },
    ],
  },
  'too wide': {
    fails: /data\[0\]\.to: too wide for its tile/,
    data: [
      { label: 'A', from: 1, to: 2, better: 'up', unit: 'requests per second per connected client, averaged over the whole of the run' },
      { label: 'B', from: 1, to: 2, better: 'up' },
      { label: 'C', from: 1, to: 2, better: 'up' },
    ],
  },
  two: {
    data: [
      { label: 'Build time', from: 120, to: 95, better: 'down', unit: 's' },
      { label: 'Bundle size', from: 310, to: 355, better: 'down', unit: 'KB' },
    ],
  },
  zeros: {
    data: [
      { label: 'From zero', from: 0, to: 5, better: 'up', unit: 'ms' },
      { label: 'To zero', from: 5, to: 0, better: 'down' },
      { label: 'Both zero', from: 0, to: 0, better: 'up' },
    ],
  },
} satisfies StressCases
