/**
 * ModelStatus
 *
 * Shows on-device Gemini Nano availability / download state.
 * Uses the Chrome LanguageModel API (window.LanguageModel) to query status.
 */

import { useEffect, useState } from 'react'

type Status = 'checking' | 'available' | 'downloading' | 'downloadable' | 'unavailable'

export function ModelStatus() {
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    async function check() {
      // LanguageModel is a Chrome-only API — not in TypeScript lib by default.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const lm = (window as any).LanguageModel
      if (!lm) {
        setStatus('unavailable')
        return
      }
      try {
        const avail: string = await lm.availability()
        if (avail === 'available') setStatus('available')
        else if (avail === 'downloading') setStatus('downloading')
        else if (avail === 'downloadable') setStatus('downloadable')
        else setStatus('unavailable')
      } catch {
        setStatus('unavailable')
      }
    }
    void check()
  }, [])

  const cfg: Record<Status, { label: string; color: string }> = {
    checking:     { label: 'Checking on-device model…',       color: '#666' },
    available:    { label: '● On-device model ready',          color: '#2e7d32' },
    downloading:  { label: '⬇ On-device model downloading…', color: '#e65100' },
    downloadable: { label: '○ On-device model available to download', color: '#1565c0' },
    unavailable:  { label: '✕ On-device model unavailable — using cloud', color: '#b71c1c' },
  }

  const { label, color } = cfg[status]

  return (
    <p style={{ fontSize: '0.8rem', color, margin: '0.25rem 0' }}>
      {label}
    </p>
  )
}
