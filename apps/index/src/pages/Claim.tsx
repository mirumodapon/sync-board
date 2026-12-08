import { useState } from 'preact/hooks'
import { appliedLocale, recentRooms, useT } from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'

/** Scanned a display's pairing QR: pick which of my rooms it should show. */
export function Claim({ pairCode }: { pairCode: string }) {
  const t = useT()
  const [rooms] = useState(recentRooms)
  void appliedLocale.value
  return (
    <>
      <TopBar />
      <main class="mx-auto max-w-md p-4 flex flex-col gap-3">
        <h1 class="text-xl font-bold">{t('room.chooseBoard')}</h1>
        {rooms.length === 0 && <p class="opacity-60">{t('room.noRooms')}</p>}
        {rooms.map((r) => (
          <a
            key={r.code}
            class="btn btn-lg justify-between"
            href={`#/r/${r.code}?pair=${pairCode}`}
          >
            <span class="font-mono tracking-widest">{r.code}</span>
            <span class="opacity-60 text-sm">{t.raw(`${r.sportId}.name`)}</span>
          </a>
        ))}
      </main>
    </>
  )
}
