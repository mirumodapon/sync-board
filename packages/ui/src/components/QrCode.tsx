import { renderSVG } from 'uqr'
import { useMemo } from 'preact/hooks'

/** Inline SVG QR code (generated locally, works offline). */
export function QrCode({ value, class: cls = '' }: { value: string; class?: string }) {
  const svg = useMemo(
    () => renderSVG(value, { border: 1, whiteColor: '#ffffff', blackColor: '#000000' }),
    [value],
  )
  return (
    <div
      class={`[&>svg]:w-full [&>svg]:h-auto rounded-box overflow-hidden ${cls}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
