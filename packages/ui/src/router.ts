import { signal } from '@preact/signals'

/** Minimal hash router: `#/r/K7M2QX/control?x=1`. */
export interface HashLocation {
  path: string
  query: URLSearchParams
}

function parse(): HashLocation {
  const raw = location.hash.replace(/^#/, '') || '/'
  const i = raw.indexOf('?')
  const path = i === -1 ? raw : raw.slice(0, i)
  return {
    path: path.startsWith('/') ? path : `/${path}`,
    query: new URLSearchParams(i === -1 ? '' : raw.slice(i + 1)),
  }
}

export const route = signal<HashLocation>(parse())
window.addEventListener('hashchange', () => {
  route.value = parse()
})

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  const hash = `#${path}`
  if (opts.replace) {
    history.replaceState(history.state, '', hash)
    route.value = parse()
  } else {
    location.hash = path
  }
}

/** Matches `/r/:code/control` against a path; returns params or null. */
export function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean)
  const s = path.split('/').filter(Boolean)
  if (p.length !== s.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < p.length; i++) {
    const seg = p[i]!
    if (seg.startsWith(':')) params[seg.slice(1)] = decodeURIComponent(s[i]!)
    else if (seg !== s[i]) return null
  }
  return params
}
