// All text goes through here: it is escaped, measured by estimate, and wrapped or shortened to its space.
import { TYPE, type Style } from './theme.mts'

// Advance widths in 1/1000 em, in the order of CHARS. Measured with headless Chrome on Windows: each installed font
// of a stack (serif: Palatino Linotype, Georgia, generic serif; mono: Cascadia Mono, Consolas, generic monospace;
// sans: system-ui, Segoe UI, generic sans-serif) set each character ten times in an SVG <text> with tabular-nums,
// at weights 400 and 600, read it with getComputedTextLength, and the widest result per character was kept.
// Raised where DejaVu, the usual fallback on Linux, needs more even with SAFETY: its bold serif, its regular sans, and
// its bold sans for the characters of a percentage, the only semibold sans text.
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i))
const CHARS = [
  ...range(32, 126),
  ...range(160, 255),
  ...'·×÷–—‘’“”•…‰′″←↑→↓−≤≥≠≈▲▼€™',
  // Greek and Cyrillic: several of their letters are far wider than the figure for unknown characters.
  ...range(0x384, 0x3ce).filter((c) => !/\p{Cn}/u.test(c)),
  ...range(0x400, 0x45f),
  ...'Ґґ',
]
const table = (widths: string): Map<string, number> => new Map(widths.trim().split(/\s+/).map((w, i) => [CHARS[i], Number(w)]))
const TABLES = {
  serif: table(`
    332 419 556 799 671 1000 860 292 451 451 500 799 332 396 332 472 702 663 663 663 663 663 663 663 677 663 368 368
    799 799 799 559 967 778 805 759 834 726 677 834 914 446 596 828 686 1055 871 834 717 834 798 688 709 834 778 1127
    809 732 696 451 606 451 799 704 500 618 666 580 666 606 410 666 693 362 347 660 362 1016 693 636 666 666 521 537
    440 693 567 864 588 563 541 613 500 613 799 332 419 671 671 671 671 500 564 500 953 552 611 799 396 953 704 477
    799 552 552 500 698 642 338 500 552 552 611 1072 1072 1072 559 778 778 778 778 778 778 1070 759 726 726 726 726
    446 446 446 446 834 871 834 834 834 834 834 799 834 834 834 834 834 732 721 724 618 618 618 618 618 618 929 580
    606 606 606 606 362 362 362 362 638 693 636 636 636 636 636 799 636 693 693 693 693 563 666 563 338 799 799 704
    1000 332 332 548 548 609 1000 1320 322 553 1000 799 1000 799 799 799 799 799 799 990 990 671 1000 501 501 779 368
    902 1073 631 923 936 961 461 779 805 677 740 726 696 914 834 447 828 779 1055 871 768 834 901 717 687 709 780 959
    810 1012 876 447 780 734 580 693 461 661 734 657 629 637 580 564 693 641 461 715 668 698 661 564 637 698 648 580
    702 641 661 862 627 897 907 461 661 637 661 907 1222 726 885 659 758 688 447 447 596 1145 1202 937 867 1422 774
    902 779 814 805 659 847 726 1250 687 922 922 867 842 1055 914 834 901 717 759 709 774 959 810 920 870 1290 1290
    912 1145 786 758 1226 840 618 636 662 584 636 606 962 608 718 718 688 672 828 711 637 700 666 580 591 610 876 589
    704 698 1024 1031 731 955 647 580 977 704 1073 606 685 584 580 537 362 362 347 941 967 693 688 1218 610 700 667
    589`),
  // The triangles come from a wider fallback font.
  mono: new Map(CHARS.map((c) => [c, '▲▼'.includes(c) ? 750 : 586])),
  sans: table(`
    303 382 475 799 606 955 801 262 372 372 477 799 303 402 303 414 663 663 663 663 663 663 663 663 663 663 334 334
    799 799 799 611 1016 723 723 723 734 667 611 778 736 292 557 723 611 925 768 778 667 778 723 667 611 723 667 966
    667 667 653 372 405 372 799 557 477 584 611 557 611 586 345 611 611 278 278 557 278 928 611 611 611 611 392 557
    374 611 564 780 564 564 500 606 321 606 799 303 382 606 606 606 606 321 557 477 953 449 583 799 344 953 553 477
    799 384 384 477 606 606 334 477 382 449 583 927 947 965 611 723 723 723 723 723 723 1000 723 667 667 667 667 292
    292 292 292 739 768 778 778 778 778 778 799 778 723 723 723 723 667 667 611 584 584 584 584 584 584 936 557 586
    586 586 586 278 278 278 278 611 611 611 611 611 611 611 799 611 611 611 611 611 564 611 564 334 799 799 557 1000
    303 303 500 500 562 1000 1279 258 480 1000 799 1000 799 799 799 799 799 799 990 990 606 1000 477 477 723 334 854
    907 475 826 928 844 322 723 723 602 720 668 653 736 779 293 723 669 925 768 651 779 737 668 619 612 668 822 668
    836 803 293 668 628 516 612 322 585 628 611 564 607 516 519 612 599 322 561 564 613 557 532 612 767 620 560 685
    574 585 724 577 770 846 322 585 612 585 846 668 670 886 581 720 668 293 293 557 1095 1064 876 677 769 636 735 723
    720 723 581 744 668 1026 627 769 769 677 717 925 736 779 737 668 723 612 636 843 668 779 704 1019 1042 871 980 720
    720 1040 723 584 619 616 500 659 586 859 507 620 620 576 636 741 623 612 623 612 557 556 564 876 564 649 582 872
    898 730 855 616 553 855 585 586 586 612 500 553 557 279 282 279 970 907 621 576 620 564 623 581 500`),
}
// Room for fonts that were not measured.
const SAFETY = 1.05
// How far text reaches below its baseline, in em: the deepest descender of the measured serif.
export const DESCENT = 0.28

const WIDE = '\\u1100-\\u115F\\u2E80-\\u303E\\u3041-\\u33FF\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uA000-\\uA4CF\\uAC00-\\uD7A3\\uF900-\\uFAFF\\uFE30-\\uFE4F\\uFF00-\\uFF60\\uFFE0-\\uFFE6\\u{20000}-\\u{3FFFD}'
const IS_WIDE = new RegExp(`[${WIDE}]`, 'u')
const STARTS_WIDE = new RegExp(`^[${WIDE}]`, 'u')
// U+20E3 makes a keycap out of a digit.
const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|\p{Regional_Indicator}|\u20E3/u
const STANDARD_EMOJI = /^\p{RGI_Emoji}$/v
const PICTOGRAPH = /\p{Extended_Pictographic}/u
const INVISIBLE = /[\p{Mn}\p{Me}\p{Cf}]/u
// A fixed locale, so that the machine's own cannot change the output.
const segmenter = new Intl.Segmenter('en')
const graphemes = (s: string) => Array.from(segmenter.segment(s), (part) => part.segment)

function em(grapheme: string, font: keyof typeof TABLES) {
  if (EMOJI.test(grapheme)) {
    // A joined sequence that is not a standard emoji can be drawn as its separate parts.
    const parts = STANDARD_EMOJI.test(grapheme) ? 1 : [...grapheme].filter((c) => PICTOGRAPH.test(c)).length || 1
    return 1400 * parts
  }
  let sum = 0
  for (const c of grapheme) {
    if (!INVISIBLE.test(c)) sum += IS_WIDE.test(c) ? 1000 : (TABLES[font].get(c) ?? (PICTOGRAPH.test(c) ? 1400 : 900))
  }
  return sum
}

export function width(s: string, style: Style) {
  const { font, size, spacing } = TYPE[style]
  return graphemes(s).reduce((sum, g) => sum + ((em(g, font) * SAFETY) / 1000 + spacing) * size, 0)
}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// A drive letter, /, \\, ./, ../ or ~/.
const PATH_START = /^(?:[A-Za-z]:|~|\.{1,2})?[\\/]/
const EXTENSION = /\.\w{1,8}$/

export const isPath = (s: string) =>
  PATH_START.test(s) ||
  (/[\\/]/.test(s) && (!s.includes(' ') || /[\\/][^\\/ ]+\.\w{1,8}$/.test(s) || /^[^ \\/]+[\\/].*\.[A-Za-z]\w{0,7}$/.test(s)))

// A word in prose that is clearly a path, which "and/or" is not.
const namesAFile = (word: string) => isPath(word) && (PATH_START.test(word) || EXTENSION.test(word) || /[\\/].*[\\/]/.test(word))

// The last part of a path with its separator, also when the path ends in one.
const fileName = (path: string) => path.slice(Math.max(path.lastIndexOf('/', path.length - 2), path.lastIndexOf('\\', path.length - 2)))

// How many of the leading parts fit in the space.
function fit(parts: string[], style: Style, space: number) {
  let count = 0
  let used = 0
  while (count < parts.length && used + width(parts[count], style) <= space) used += width(parts[count++], style)
  return count
}

export function shorten(s: string, style: Style, max: number): string {
  if (width(s, style) <= max) return s
  const room = max - width('…', style)
  const parts = graphemes(s)
  if (!isPath(s)) {
    // Prose that holds a path gives up the middle of the path rather than its own end, if the filename then fits.
    const [path] = s.split(' ').filter(namesAFile).sort((a, b) => width(b, style) - width(a, style))
    if (path) {
      const space = max - (width(s, style) - width(path, style))
      if (width('…' + fileName(path), style) <= space) return s.replace(path, () => shorten(path, style, space))
    }
    return parts.slice(0, fit(parts, style, room)).join('').trimEnd() + '…'
  }

  // A path keeps its filename, then as much of the start as still fits.
  const file = fileName(s)
  const slash = s.length - file.length
  if (slash > 0 && width(file, style) <= room) {
    const dirs = graphemes(s.slice(0, slash))
    return dirs.slice(0, fit(dirs, style, room - width(file, style))).join('') + '…' + file
  }
  // The filename alone is too wide: keep both of its ends, so the extension survives.
  const head = parts.slice(0, fit(parts, style, room / 2)).join('')
  const reversed = parts.toReversed()
  const tail = reversed.slice(0, fit(reversed, style, room - width(head, style))).reverse().join('')
  return head + '…' + tail
}

// Lines break at spaces, and between CJK characters because those scripts have no spaces. A token is made of whole
// graphemes, so that a mark never parts from its letter.
function tokenize(s: string) {
  const tokens: string[] = []
  let open = false
  for (const g of graphemes(s)) {
    const alone = g === ' ' || STARTS_WIDE.test(g)
    if (open && !alone) tokens[tokens.length - 1] += g
    else tokens.push(g)
    open = !alone
  }
  return tokens
}

// The lines, or null when the text needs more of them than allowed.
export function wrap(s: string, style: Style, max: number, maxLines: number) {
  const lines: string[] = []
  let line = ''
  let used = 0
  const end = () => {
    if (line.trim()) lines.push(line.trimEnd())
    line = ''
    used = 0
  }
  const add = (part: string, w: number) => {
    line += part
    used += w
  }
  for (const token of tokenize(s)) {
    const w = width(token, style)
    if (used + w <= max) {
      add(token, w)
      continue
    }
    end()
    if (token === ' ') continue
    if (w <= max) {
      add(token, w)
      continue
    }
    for (const g of graphemes(token)) {
      const gw = width(g, style)
      if (used + gw > max) end()
      add(g, gw)
    }
  }
  end()
  return lines.length <= maxLines ? lines : null
}

// The space a text is expected to fill. `name` is its place in the spec, for messages; `max` is the width it was given.
export interface Box {
  name: string
  value: string
  max: number
  x0: number
  x1: number
  y0: number
  y1: number
}

interface TextOptions {
  style: Style
  x: number
  y: number
  anchor?: 'start' | 'middle' | 'end'
  max: number
  name: string
}

export type DrawText = (value: string, options: TextOptions) => string

// Draws text and records the box it is expected to fill, so that the card can be checked before it is written.
export function createText() {
  const boxes: Box[] = []
  const text: DrawText = (value, { style, x, y, anchor = 'start', max, name }) => {
    const w = width(value, style)
    const { size } = TYPE[style]
    const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x
    // Cap height to descender: the empty line height around text may touch without harm.
    boxes.push({ name, value, max, x0, x1: x0 + w, y0: y - size * 0.75, y1: y + size * DESCENT })
    const align = anchor === 'start' ? '' : ` text-anchor="${anchor}"`
    // data-max is the space the text was given; tools/overlap.mts compares the measured width with it.
    return `<text class="${style}" x="${x}" y="${y}"${align} data-max="${Math.ceil(max)}">${esc(value)}</text>`
  }
  return { boxes, text }
}
