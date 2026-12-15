import Link from 'next/link'

import {
  PortableText,
  type PortableTextBlock,
  type PortableTextComponents,
} from '@portabletext/react'

import { blockPlainText, slugifyHeading } from '@/lib/spot-sections'

import { RichTable, type RichTableBlockValue } from './RichTable'
import { lightboxTrigger } from '@/components/ui/lightbox'

/**
 * The single Portable Text renderer for v2 content.
 *
 * Covers everything the v2 dataset holds (census 2026-12):
 * - Block styles: normal, h2–h4, codeLine, and blocks with no style (treated as
 *   normal). The schema also allows h1, h5, h6 and blockquote, so those render too.
 * - Lists: bullet (levels 1–2) and number.
 * - Decorators: strong, em, plus code, underline and strike-through from the schema.
 * - Annotation: link (`#anchor` and `/path` stay in-app; others open a new tab).
 * - Objects: richTableBlock, figure, youtube, mapEmbed, callout, image.
 *
 * Heading ids:
 * - Inside a section (`section` prop set), h3 and h4 get positional ids:
 *   `s{n}-{h3}` and `s{n}-{h3}-{h4}`, counted from 1 within that section's body.
 *   This is the rule the content's in-page links were written against.
 * - Everywhere else, headings get slug ids (`h-…`), matching `headingsOf()`
 *   so a table of contents built from the same value lines up.
 *
 * Unknown block types, styles and marks: in development, a console warning naming
 * the doc `code` and a dashed placeholder; in production, nothing.
 */

const isDev = process.env.NODE_ENV !== 'production'

type Block = PortableTextBlock & {
  _key?: string
  _type: string
  style?: string
  listItem?: string
  children?: Array<{ _type?: string; text?: string; marks?: string[] }>
}

export type PortableBodyValue = ReadonlyArray<unknown> | null | undefined

interface SectionContext {
  /** Section number used in positional ids (from `sectionNumber`). */
  n: number
}

/** `s(\d+)` prefix of a section anchor, else its 1-based position. */
export function sectionNumber(anchor: string | null | undefined, index: number): number {
  const m = /^s(\d+)/.exec(anchor ?? '')
  return m ? Number(m[1]) : index + 1
}

/** Warn once per (doc, kind, name) in dev; never in production. */
const warned = new Set<string>()
function warnUnknown(docCode: string, kind: string, name: string | undefined) {
  if (!isDev) return
  const key = `${docCode}|${kind}|${name}`
  if (warned.has(key)) return
  warned.add(key)
  console.warn(`[PortableBody] unknown ${kind} "${name ?? '(none)'}" in doc ${docCode}`)
}

function DevPlaceholder({ label, inline }: { label: string; inline?: boolean }) {
  if (!isDev) return null
  const Tag = inline ? 'span' : 'div'
  return (
    <Tag
      data-unknown={label}
      className="my-2 block rounded border border-dashed border-red-dark px-2 py-1 font-mono text-xs text-red-dark"
    >
      unknown {label}
    </Tag>
  )
}

/**
 * Heading id for every heading block, keyed by `_key`. Computed in one pass so
 * positional counters follow document order.
 */
function headingIds(blocks: Block[], section: SectionContext | undefined): Map<string, string> {
  const ids = new Map<string, string>()
  const used = new Map<string, number>()
  let h3 = 0
  let h4 = 0
  blocks.forEach((b, i) => {
    if (b._type !== 'block' || !b.style || !/^h[1-6]$/.test(b.style)) return
    const key = b._key ?? `i${i}`
    if (section && b.style === 'h3') {
      h3 += 1
      h4 = 0
      ids.set(key, `s${section.n}-${h3}`)
      return
    }
    if (section && b.style === 'h4') {
      h4 += 1
      ids.set(key, `s${section.n}-${h3}-${h4}`)
      return
    }
    const base = slugifyHeading(blockPlainText(b))
    const seen = used.get(base) ?? 0
    used.set(base, seen + 1)
    ids.set(key, seen ? `${base}-${seen + 1}` : base)
  })
  return ids
}

/**
 * TOC entries for a section body: its h3 headings with the same positional ids
 * `PortableBody` assigns (`s{n}-{h3}`), so the TOC cannot drift from the render.
 */
export function sectionHeadings(
  body: PortableBodyValue,
  n: number,
): Array<{ id: string; title: string }> {
  if (!Array.isArray(body)) return []
  const blocks = (body as Block[]).filter((b) => b && typeof b === 'object')
  const ids = headingIds(blocks, { n })
  return blocks
    .filter((b) => b._type === 'block' && b.style === 'h3')
    .map((b, i) => ({ id: ids.get(b._key ?? `i${blocks.indexOf(b)}`) ?? `s${n}-${i + 1}`, title: blockPlainText(b) }))
}

/** Fold runs of `codeLine` blocks into one synthetic block rendered as <pre>. */
function groupCodeLines(blocks: Block[]): Block[] {
  const out: Block[] = []
  for (const b of blocks) {
    if (b._type === 'block' && b.style === 'codeLine') {
      const prev = out[out.length - 1] as (Block & { lines?: Block[] }) | undefined
      if (prev?._type === 'codeLineGroup') {
        prev.lines!.push(b)
        continue
      }
      out.push({ _type: 'codeLineGroup', _key: `cl-${b._key}`, lines: [b] } as unknown as Block)
      continue
    }
    out.push(b)
  }
  return out
}

/**
 * Fold runs of stacked captioned figures into one synthetic `figureGroup` block,
 * rendered as a 3-column grid (opt-in via `gridFigures`). A run is two or more
 * consecutive non-hero `figure`/`image` blocks with a URL, of which at least two
 * carry a caption; anything else (a single figure, uncaptioned photos, a hero)
 * renders as before. Only touches top-level blocks.
 */
function groupFigures(blocks: Block[]): Block[] {
  const isGridFigure = (b: Block) => {
    const f = b as unknown as FigureValue & { _type: string }
    return (f._type === 'figure' || f._type === 'image') && !!f.url && f.role !== 'hero'
  }
  const out: Block[] = []
  let run: Block[] = []
  const flush = () => {
    const captioned = run.filter((b) => !!(b as unknown as FigureValue).caption?.trim()).length
    if (run.length >= 2 && captioned >= 2) {
      out.push({ _type: 'figureGroup', _key: `fg-${run[0]._key}`, figures: run } as unknown as Block)
    } else {
      out.push(...run)
    }
    run = []
  }
  for (const b of blocks) {
    if (isGridFigure(b)) {
      run.push(b)
      continue
    }
    flush()
    out.push(b)
  }
  flush()
  return out
}

function isInternalHref(href: string) {
  return href.startsWith('/') || href.startsWith('#')
}

const linkClass =
  'text-red-dark underline underline-offset-2 hover:decoration-green-light hover:decoration-2'

const CALLOUT_TONE: Record<string, string> = {
  note: 'border-header bg-box',
  takeaway: 'border-green-light bg-box',
  output: 'border-header bg-body font-mono text-sm',
  'capt-mike': 'border-red-dark bg-box',
  challenge: 'border-red-dark bg-body',
  local: 'border-green-light bg-body',
  conservation: 'border-green-light bg-box',
  sources: 'border-body bg-body text-sm',
}

interface FigureValue {
  _key?: string
  url?: string
  alt?: string
  caption?: string
  role?: string
}

/**
 * `lightboxGroup` (figure grids): the image becomes a click-to-enlarge button;
 * the page's <LightboxScope> opens it, with the rest of the grid as a gallery.
 */
function Figure({ value, inGrid = false, lightboxGroup }: { value: FigureValue; inGrid?: boolean; lightboxGroup?: string }) {
  if (!value?.url) return null
  const hero = value.role === 'hero'
  const img = (
    // eslint-disable-next-line @next/next/no-img-element -- external ImageKit URLs, no asset pipeline
    <img
      src={value.url}
      alt={value.alt ?? ''}
      loading={hero ? 'eager' : 'lazy'}
      className={`h-auto w-full rounded ${lightboxGroup ? 'transition-opacity group-hover:opacity-90' : ''}`}
    />
  )
  return (
    // `pt-figure` / `pt-figure-grid` are hooks for page-level sizing rules
    // (e.g. `.images-75` in globals.css); they carry no styles themselves.
    <figure data-role={value.role} className={inGrid ? 'min-w-0' : hero ? 'pt-figure my-8' : 'pt-figure my-6 max-w-[68ch]'}>
      {lightboxGroup ? (
        <button
          type="button"
          {...lightboxTrigger(lightboxGroup, { src: value.url, alt: value.alt, caption: value.caption })}
          className="group block w-full cursor-zoom-in rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-light"
        >
          {img}
        </button>
      ) : (
        img
      )}
      {value.caption && (
        <figcaption className="mt-2 text-sm text-header">{value.caption}</figcaption>
      )}
    </figure>
  )
}

function buildComponents(
  docCode: string,
  ids: Map<string, string>,
): PortableTextComponents {
  const heading =
    (Tag: 'h2' | 'h3' | 'h4' | 'h5' | 'h6', className: string) =>
    // eslint-disable-next-line react/display-name
    ({ children, value, index }: { children?: React.ReactNode; value: Block; index: number }) => (
      <Tag id={ids.get(value._key ?? `i${index}`)} className={`max-w-[68ch] scroll-mt-28 font-sans font-semibold text-header ${className}`}>
        {children}
      </Tag>
    )

  // Nested PT (table cells, callout bodies) renders through the same rules,
  // with slug ids, since those headings are not part of a section's numbering.
  const nested = (value: unknown) => <PortableBody value={value as PortableBodyValue} docCode={docCode} />

  return {
    block: {
      normal: ({ children }) => <p className="my-4 max-w-[68ch] leading-[1.65]">{children}</p>,
      // The page owns the <h1>; a body h1 renders at h2 level.
      h1: heading('h2', 'mt-10 mb-3 text-2xl'),
      h2: heading('h2', 'mt-10 mb-3 text-2xl'),
      h3: heading('h3', 'mt-8 mb-2 text-xl'),
      h4: heading('h4', 'mt-6 mb-2 text-lg'),
      h5: heading('h5', 'mt-5 mb-2 text-base'),
      h6: heading('h6', 'mt-5 mb-2 text-sm uppercase tracking-wide'),
      blockquote: ({ children }) => (
        <blockquote className="my-5 max-w-[68ch] border-l-4 border-green-light pl-4 italic text-header">
          {children}
        </blockquote>
      ),
      // Only reached if a codeLine somehow escapes grouping.
      codeLine: ({ children }) => (
        <pre className="my-1 max-w-[68ch] whitespace-pre-wrap font-mono text-sm">{children}</pre>
      ),
    },
    list: {
      bullet: ({ children }) => (
        <ul className="my-4 max-w-[68ch] list-disc space-y-1 pl-6 leading-[1.6]">{children}</ul>
      ),
      number: ({ children }) => (
        <ol className="my-4 max-w-[68ch] list-decimal space-y-1 pl-6 leading-[1.6]">{children}</ol>
      ),
    },
    listItem: {
      bullet: ({ children }) => <li>{children}</li>,
      number: ({ children }) => <li>{children}</li>,
    },
    marks: {
      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
      em: ({ children }) => <em>{children}</em>,
      code: ({ children }) => (
        <code className="rounded bg-body px-1 py-0.5 font-mono text-[0.9em]">{children}</code>
      ),
      underline: ({ children }) => <u>{children}</u>,
      'strike-through': ({ children }) => <s>{children}</s>,
      link: ({ children, value }) => {
        const href = (value as { href?: string } | undefined)?.href?.trim() ?? ''
        if (!href) return <>{children}</>
        if (href.startsWith('#')) {
          return (
            <a href={href} className={linkClass}>
              {children}
            </a>
          )
        }
        if (isInternalHref(href)) {
          return (
            <Link href={href} className={linkClass}>
              {children}
            </Link>
          )
        }
        return (
          <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {children}
          </a>
        )
      },
    },
    types: {
      codeLineGroup: ({ value }) => (
        <pre className="my-4 max-w-[68ch] overflow-x-auto whitespace-pre-wrap rounded bg-body px-4 py-3 font-mono text-sm leading-relaxed">
          {((value as { lines?: Block[] }).lines ?? []).map((line, i) => (
            <span key={line._key ?? i} className="block">
              {blockPlainText(line)}
            </span>
          ))}
        </pre>
      ),
      richTableBlock: ({ value }) => (
        <RichTable value={value as RichTableBlockValue} renderCell={(content) => nested(content)} />
      ),
      figure: ({ value }) => <Figure value={value as FigureValue} />,
      figureGroup: ({ value }) => (
        <div className="pt-figure-grid my-6 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {((value as { figures?: FigureValue[] }).figures ?? []).map((f, i) => (
            <Figure key={f._key ?? i} value={f} inGrid lightboxGroup={(value as { _key?: string })._key ?? 'figures'} />
          ))}
        </div>
      ),
      image: ({ value }) => {
        // v2 images are URL-based; an asset-only image has nothing to render.
        const v = value as FigureValue & { asset?: unknown }
        return <Figure value={v} />
      },
      youtube: ({ value }) => {
        const v = value as { url?: string; videoId?: string; title?: string; caption?: string; match?: string }
        const src = v.url || (v.videoId ? `https://www.youtube-nocookie.com/embed/${v.videoId}` : '')
        if (!src) return null
        return (
          <figure className="my-6 max-w-[68ch]" data-match={v.match}>
            <div className="relative aspect-video overflow-hidden rounded bg-header">
              <iframe
                src={src}
                title={v.title ?? 'Video'}
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
            {v.caption && <figcaption className="mt-2 text-sm text-header">{v.caption}</figcaption>}
          </figure>
        )
      },
      mapEmbed: ({ value }) => {
        const v = value as { url?: string; title?: string }
        if (!v.url) return null
        return (
          <figure className="my-6 max-w-[68ch]">
            <div className="relative aspect-[4/3] overflow-hidden rounded bg-body">
              <iframe
                src={v.url}
                title={v.title ?? 'Map'}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
            {v.title && <figcaption className="mt-2 text-sm text-header">{v.title}</figcaption>}
          </figure>
        )
      },
      callout: ({ value }) => {
        const v = value as { kind?: string; body?: unknown; image?: FigureValue }
        const tone = CALLOUT_TONE[v.kind ?? ''] ?? 'border-body bg-box'
        if (v.kind && !CALLOUT_TONE[v.kind]) warnUnknown(docCode, 'callout kind', v.kind)
        return (
          <aside
            data-kind={v.kind}
            className={`my-6 max-w-[68ch] rounded-r border-l-4 px-4 py-1 [&_p]:my-3 ${tone}`}
          >
            {v.image?.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.image.url} alt={v.image.alt ?? ''} loading="lazy" className="float-right my-3 ml-4 h-auto w-24" />
            )}
            {nested(v.body)}
          </aside>
        )
      },
    },
    unknownType: ({ value, isInline }) => {
      const type = (value as { _type?: string } | undefined)?._type
      warnUnknown(docCode, 'block type', type)
      return <DevPlaceholder label={`type ${type}`} inline={isInline} />
    },
    unknownBlockStyle: ({ children, value }) => {
      warnUnknown(docCode, 'style', (value as Block).style)
      return <p className="my-4 max-w-[68ch] leading-[1.65]">{children}</p>
    },
    unknownMark: ({ children, markType }) => {
      warnUnknown(docCode, 'mark', markType)
      return <>{children}</>
    },
    unknownList: ({ children, value }) => {
      warnUnknown(docCode, 'list', (value as { listItem?: string }).listItem)
      return <ul className="my-4 max-w-[68ch] list-disc pl-6">{children}</ul>
    },
    unknownListItem: ({ children }) => <li>{children}</li>,
  }
}

export function PortableBody({
  value,
  docCode,
  section,
  gridFigures = false,
}: {
  value: PortableBodyValue
  /** The doc's `code`, named in unknown-block warnings. */
  docCode: string
  /** Set when rendering `sections[].body`: switches h3/h4 to positional ids. */
  section?: SectionContext
  /** Lay out runs of stacked captioned figures as a 3-column grid. */
  gridFigures?: boolean
}) {
  if (!Array.isArray(value) || value.length === 0) return null
  const blocks = (value as Block[]).filter((b): b is Block => !!b && typeof b === 'object')
  const ids = headingIds(blocks, section)
  return (
    <PortableText
      value={gridFigures ? groupFigures(groupCodeLines(blocks)) : groupCodeLines(blocks)}
      components={buildComponents(docCode, ids)}
      onMissingComponent={false}
    />
  )
}
