'use client'

import { useRef, useSyncExternalStore } from 'react'
import { ImageZoom } from 'fumadocs-ui/components/image-zoom'
import { X } from 'lucide-react'
import { basePath } from '@/lib/shared'
import type { MockName } from '../dashboard/mock-names'
import screens from './screens.json'

interface ShotEntry {
  src: string
  width: number
  height: number
}

const MOBILE_MEDIA = '(max-width: 768px)'
// Screenshots wider than a phone viewport (~390px) shrink unreadable in fit-to-width zoom.
const MOBILE_PAN_THRESHOLD = 420

function subscribeMobile(onChange: () => void): () => void {
  const media = window.matchMedia(MOBILE_MEDIA)
  media.addEventListener('change', onChange)
  return () => {
    media.removeEventListener('change', onChange)
  }
}

function readMobile(): boolean {
  return window.matchMedia(MOBILE_MEDIA).matches
}

/**
 * Type helper that ensures the manifest contains exactly all MockName keys:
 * triggers a compile-time type error on both missing and extra keys.
 */
function defineShotManifest<T extends Record<MockName, ShotEntry>>(
  manifest: T & Record<Exclude<keyof T, MockName>, never>,
): Record<MockName, ShotEntry> {
  return manifest
}

const SCREEN_MANIFEST = defineShotManifest(screens)

export type ShotName = MockName

interface ScreenImageProps {
  /** A picture in public/screens, taken from /mockups/<name> by `pnpm --dir docs-site shots`. */
  name: ShotName
  /** What the picture shows, for screen readers; says something the caption does not. */
  alt: string
  /** The caption under the picture. */
  caption: string
  /** A second caption line, for example a note on the wording shown in the picture. */
  note?: string
  /** Center the caption, as under the wide dashboard screens. */
  centerCaption?: boolean
}

/**
 * A picture of the dashboard. Width and height are set, so the page does not jump while it loads,
 * and the card has the dashboard background, so a picture still on its way shows as a dark card,
 * not a white box. Click or tap opens it zoomed in on the same page; on narrow phone screens
 * wide dashboard pictures open at 1:1 scale with touch panning so text stays readable.
 */
export function ScreenImage({ name, alt, caption, note, centerCaption = false }: ScreenImageProps) {
  const entry = SCREEN_MANIFEST[name]
  // A plain <img> does not get the base path from Next.js; screens.json keeps it out.
  const src = `${basePath}${entry.src}`
  const isMobile = useSyncExternalStore(subscribeMobile, readMobile, () => false)
  const useMobilePanZoom = isMobile && entry.width > MOBILE_PAN_THRESHOLD
  const dialogRef = useRef<HTMLDialogElement>(null)

  const thumbnail = (
    <img
      alt={alt}
      className="block h-auto w-full rounded-xl border border-fd-border bg-[#090d18] shadow-lg"
      decoding="async"
      height={entry.height}
      loading="lazy"
      src={src}
      width={entry.width}
    />
  )

  return (
    <figure className="not-prose my-6" style={{ maxWidth: entry.width }}>
      {useMobilePanZoom ? (
        <>
          <button
            aria-haspopup="dialog"
            aria-label={`Zoom ${alt}`}
            className="block w-full cursor-zoom-in border-0 bg-transparent p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-fd-ring rounded-xl"
            onClick={() => {
              dialogRef.current?.showModal()
            }}
            type="button"
          >
            {thumbnail}
          </button>
          <dialog
            aria-label={alt}
            className="fixed inset-0 m-0 h-dvh w-dvw max-h-none max-w-none border-0 bg-[#090d18]/95 p-0 text-fd-foreground backdrop:bg-transparent"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                dialogRef.current?.close()
              }
            }}
            ref={dialogRef}
          >
            <div className="flex h-dvh w-dvw flex-col">
              <div className="flex items-center justify-between border-b border-fd-border bg-[#090d18]/95 px-4 py-2.5">
                <span className="text-xs text-fd-muted-foreground">1:1 view — drag to scroll</span>
                <button
                  aria-label="Close zoomed image"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-fd-border bg-fd-secondary text-fd-foreground"
                  onClick={() => {
                    dialogRef.current?.close()
                  }}
                  type="button"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
              <div
                className="flex-1 overflow-auto p-4 touch-pan-x touch-pan-y"
                onClick={(event) => {
                  if (event.target === event.currentTarget) {
                    dialogRef.current?.close()
                  }
                }}
              >
                <img
                  alt={alt}
                  className="block max-w-none rounded-xl border border-fd-border bg-[#090d18]"
                  height={entry.height}
                  src={src}
                  style={{ width: entry.width, height: entry.height }}
                  width={entry.width}
                />
              </div>
            </div>
          </dialog>
        </>
      ) : (
        <ImageZoom src={src} alt={alt} zoomInProps={{ src, alt }}>
          {thumbnail}
        </ImageZoom>
      )}
      <figcaption
        className={`mt-2 text-sm text-fd-muted-foreground${centerCaption ? ' text-center' : ''}`}
      >
        {caption}
        {note === undefined ? null : <span className="mt-1 block">{note}</span>}
      </figcaption>
    </figure>
  )
}
