import { stegaClean } from '@sanity/client/stega'

/**
 * Small helpers for v2 query results. Every reference in v2 is weak, so an array
 * of dereferenced docs can hold nulls; `compact` drops them (never filter with
 * `[defined(@)]` in GROQ: on a weak-ref deref it nulls every element).
 */
export function compact<T>(items: ReadonlyArray<T | null | undefined> | null | undefined): T[] {
  return (items ?? []).filter((it): it is T => it != null)
}

/** Stega-clean a string used in logic, a URL, or a comparison. Empty -> null. */
export function clean(value: string | null | undefined): string | null {
  if (value == null) return null
  const v = stegaClean(value)
  return typeof v === 'string' && v.trim() !== '' ? v : null
}

/** Stega-clean a value then coerce to a finite number, or null. */
export function cleanNumber(value: unknown): number | null {
  const v = stegaClean(value)
  if (v == null || v === '') return null
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

/** Collapse whitespace and cut at `max` characters on a word boundary. */
export function excerpt(text: string | null | undefined, max = 160): string | null {
  if (!text) return null
  const t = text.replace(/\s+/g, ' ').trim()
  if (!t) return null
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).trimEnd()}…`
}

/** Has at least one item after compaction. */
export function any(items: ReadonlyArray<unknown> | null | undefined): boolean {
  return compact(items).length > 0
}

/** True when a Portable Text value has at least one block. */
export function hasBody(value: ReadonlyArray<unknown> | null | undefined): boolean {
  return Array.isArray(value) && value.length > 0
}

/** Metadata description from plain text (155 chars, as before). */
export function metaDescription(text: string | null | undefined): string | undefined {
  return excerpt(text, 155) ?? undefined
}

/**
 * The first `maxWords` words of a Portable Text value as plain paragraphs, for a
 * lead/teaser. Only body paragraphs count (headings, list items, tables and
 * embeds are skipped). The last paragraph gets an ellipsis when the text is cut.
 */
export function leadParagraphs(value: ReadonlyArray<unknown> | null | undefined, maxWords = 100): string[] {
  const out: string[] = []
  let left = maxWords
  for (const raw of value ?? []) {
    if (left <= 0) break
    const b = raw as { _type?: string; style?: string; listItem?: string; children?: Array<{ text?: string }> }
    if (b._type !== 'block' || (b.style && b.style !== 'normal') || b.listItem) continue
    const words = (b.children ?? [])
      .map((c) => c.text ?? '')
      .join('')
      .split(/\s+/)
      .filter(Boolean)
    if (words.length === 0) continue
    const take = words.slice(0, left)
    left -= take.length
    const truncated = take.length < words.length || (left <= 0 && raw !== value?.[value.length - 1])
    out.push(take.join(' ') + (truncated ? '…' : ''))
  }
  return out
}
