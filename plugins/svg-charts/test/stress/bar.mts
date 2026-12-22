import type { StressCases } from '../helpers.mts'

export default {
  equal: {
    title: 'Equal values keep their input order',
    data: [{ label: 'beta', value: 7 }, { label: 'alpha', value: 7 }, { label: 'gamma', value: 7 }],
  },
  'huge tiny': {
    title: 'Huge and tiny numbers share a chart',
    unit: 'bytes',
    callout: { value: '1T', label: 'largest' },
    data: [{ label: 'huge', value: 1234567890123.456 }, { label: 'one', value: 1 }, { label: 'tiny', value: 1e-7 }, { label: 'zero', value: 0 }],
  },
  'label collision': {
    fails: /data\[0\]\.label and data\[1\]\.label: both shorten to/,
    title: 'Two labels that shorten to the same text',
    data: [
      { label: 'the same very long beginning of a label, first variant, and then the same long ending of it', value: 2 },
      { label: 'the same very long beginning of a label, other variant, and then the same long ending of it', value: 1 },
    ],
  },
  'long text': {
    title: 'This title is long enough to wrap before it reaches the callout',
    source: "git log --since=\"1 week\" --numstat --format=\"\" main | awk '{ edits[$3] += $1 + $2 } END { for (f in edits) print edits[f], f }' | sort -rn | head -n 5",
    kicker: 'A long kicker naming the area of the work',
    subtitle: 'A subtitle that describes in some detail what was measured, so that it wraps',
    callout: { value: '1,204', label: 'edits to src/components/dashboard/widgets/RevenueBreakdownChart.tsx' },
    data: [
      { label: 'src/components/dashboard/widgets/RevenueBreakdownChart.tsx', value: 1204 },
      { label: 'C:\\Users\\someone\\projects\\a-very-long-project-name\\src\\index.ts', value: 800 },
      { label: 'A long label written as prose, with no path in it, that cannot possibly fit in the column', value: 402 },
      { label: 'src/AnExtremelyLongSingleFileNameThatDoesNotFitByItselfAtAllEvenWithoutDirectories.test.ts', value: 77 },
      { label: 'short', value: 1 },
    ],
  },
  'max rows': {
    title: 'Twenty rows, the most a bar chart takes',
    subtitle: 'Response time per endpoint',
    unit: 'ms',
    callout: { value: '2,000 ms', label: 'slowest endpoint' },
    data: Array.from({ length: 20 }, (_, i) => ({ label: `/api/v1/endpoint-${i + 1}`, value: 100 * (i + 1) })),
  },
  'non latin': {
    title: '各ファイルの編集回数は先週大きく増えました。これは長いタイトルなので折り返されます',
    source: 'بيانات تجريبية · 샘플 데이터 🧪',
    kicker: 'Ärger · éléments',
    subtitle: 'Изменения по файлам за последнюю неделю · Αλλαγές ανά αρχείο',
    callout: { value: '30回', label: '編集が最も多いファイル 🔥' },
    data: [
      { label: 'ソース/設定/とても長いファイル名のテストです一二三四五六七八九十.ts', value: 30 },
      { label: 'Файл с очень длинным названием на русском языке', value: 21 },
      { label: '🚀🔥✨ emoji 👨‍👩‍👧‍👦 🇫🇷', value: 14 },
      { label: 'مرحبا بالعالم', value: 9 },
      { label: '1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣1️⃣', value: 8 },
      { label: '🐱‍🚀🐱‍🚀🐱‍🚀🐱‍🚀🐱‍🚀🐱‍🚀🐱‍🚀🐱‍🚀 ❤⚠☎✈❤⚠☎✈', value: 7 },
      { label: 'ЩЮЖШМФЩЮЖШМФЩЮЖШМФЩЮЖШМФ ΩΨΦΞΜΩΨΦ', value: 6 },
      { label: 'Café Zürich — naïve façade', value: 3 },
    ],
  },
  one: { title: 'One row and nothing optional', data: [{ label: 'only', value: 5 }] },
  'title too long': {
    fails: /title: too long to fit in 3 lines/,
    title: 'A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on A title that goes on and on',
    data: [{ label: 'a', value: 1 }],
  },
  'too many': {
    fails: /data: expected an array of 1 to 20 rows, received an array of 21/,
    title: 'Too many rows',
    data: Array.from({ length: 21 }, (_, i) => ({ label: `row ${i}`, value: i })),
  },
  'value too wide': {
    fails: /data: the values are too wide/,
    title: 'A value too wide to print',
    unit: 'requests per second per connected client, averaged over the whole of the run',
    data: [{ label: 'enormous', value: 5 }],
  },
  'wide glyphs': {
    title: 'WWW MMMMMMM WWWWWWWWW MMMMMMMM WWW',
    source: '012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789',
    kicker: 'WWWWWWWWWWWWWWWWWW',
    subtitle: '@@@@@@@@@@@@ %%%%%%%%%%%% mmmmmmmmmmmm WWWWWWWWWWWW',
    callout: { value: 'WWWW', label: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW' },
    unit: 'MW',
    data: [
      { label: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', value: 4444444444 },
      { label: '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@', value: 888888888 },
      { label: 'MMMM', value: 1 },
    ],
  },
  zeros: {
    title: 'Every value is zero',
    unit: '%',
    data: [{ label: 'first', value: 0 }, { label: 'second', value: 0 }, { label: 'third', value: 0 }],
  },
} satisfies StressCases
