import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'

import { SIGNATURE_HEADER_NAME, isValidSignature } from '@sanity/webhook'

import { webhookTags } from '@/lib/sanity/v2/tags'

// revalidateTag() requires the Node.js runtime — it is not available on edge.
export const runtime = 'nodejs'

/** Payload shape defined by the webhook projection (see docs/sanity-webhook-setup.md). */
interface WebhookPayload {
  _type?: string
  slug?: string | null
  id?: string | null
  operation?: string
}

export async function POST(req: NextRequest) {
  const signature = req.headers.get(SIGNATURE_HEADER_NAME)

  // Read the RAW body as text BEFORE parsing — `isValidSignature` must see the
  // exact bytes Sanity signed; re-encoding parsed JSON would break the check.
  const body = await req.text()

  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: 'Server missing SANITY_REVALIDATE_SECRET' },
      { status: 500 },
    )
  }

  if (!signature || !(await isValidSignature(body, signature, secret))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let payload: WebhookPayload
  try {
    payload = JSON.parse(body) as WebhookPayload
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { _type, slug } = payload

  // v2 tag vocabulary (lib/sanity/v2/tags.ts): '<type>:<slug>' (that page),
  // '<type>' (lists of that type), 'refs' (every detail page: they render
  // dereferenced chips, cards and factor links from other types, so any
  // publish can change them), and 'sitemap'. Types with no page of their own
  // (mode, platform, state, subSpot, ...) still change other pages via 'refs'.
  // System documents are ignored.
  if (!_type || _type.startsWith('system.') || _type.startsWith('sanity.')) {
    return NextResponse.json({ skipped: true, _type: _type ?? null })
  }
  const tags = [...webhookTags(_type, slug), 'sitemap']

  // Next 16 requires the two-arg form; 'max' gives stale-while-revalidate.
  for (const tag of tags) revalidateTag(tag, 'max')

  return NextResponse.json({ revalidated: tags, now: Date.now() })
}
