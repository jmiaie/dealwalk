/**
 * App — minimal hash routing (no router dependency added).
 *
 *   #/                  → PropertiesScreen (task 4, default)
 *   #/spike             → HybridSpike (task 2, kept one click away)
 *   #/property/:id      → WalkScreen (task 5), re-fetched from Firestore so
 *                          refreshing the URL shows the same property
 */

import { useCallback, useEffect, useState } from 'react'
import { HybridSpike } from '@/features/walk/HybridSpike'
import { PropertiesScreen } from '@/features/properties/PropertiesScreen'
import { WalkScreen } from '@/features/walk/WalkScreen'
import { ensureAnonymousUser, onAuthStateChanged, type User } from '@/firebase/auth'
import { getProperty } from '@/firebase/firestore'
import type { Property } from '@/domain/types'

interface Route {
  kind: 'properties' | 'spike' | 'property'
  propertyId?: string
}

function readRoute(): Route {
  const hash = window.location.hash
  if (hash === '#/spike') return { kind: 'spike' }
  const m = hash.match(/^#\/property\/([^/]+)$/)
  if (m) return { kind: 'property', propertyId: decodeURIComponent(m[1]) }
  return { kind: 'properties' }
}

function App() {
  const [route, setRoute] = useState<Route>(readRoute)

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <main>
      <h1>DealWalk</h1>
      <nav style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
        <a href="#/" style={navLinkStyle(route.kind === 'properties')}>Properties</a>
        <a href="#/spike" style={navLinkStyle(route.kind === 'spike')}>Hybrid spike</a>
      </nav>

      {route.kind === 'spike' && <HybridSpike />}

      {route.kind === 'properties' && (
        <PropertiesScreen
          onOpen={(p) => { window.location.hash = `#/property/${p.id}` }}
        />
      )}

      {route.kind === 'property' && route.propertyId && (
        <WalkRoute propertyId={route.propertyId} />
      )}
    </main>
  )
}

/**
 * Resolves the uid + property for a #/property/:id URL, refetching from
 * Firestore so a refresh shows the same property (Requirement 1.4 / 10.1).
 */
function WalkRoute({ propertyId }: { propertyId: string }) {
  const [user, setUser] = useState<User | null>(null)
  const [property, setProperty] = useState<Property | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void ensureAnonymousUser().catch(() => {
      if (!cancelled) {
        setState('error')
        setError('Sign-in failed. Refresh the page to retry.')
      }
    })
    const unsub = onAuthStateChanged((u) => { if (!cancelled) setUser(u) })
    return () => { cancelled = true; unsub() }
  }, [])

  const load = useCallback(async (uid: string, id: string) => {
    setState('loading')
    setError(null)
    try {
      const p = await getProperty(uid, id)
      if (!p) {
        // Not found or not owned — do not echo ids or data in the message.
        setState('error')
        setError('That property could not be found for this account.')
        return
      }
      setProperty(p)
      setState('ready')
    } catch {
      setState('error')
      setError('Could not load the property. Check your connection and retry.')
    }
  }, [])

  useEffect(() => {
    if (user) void load(user.uid, propertyId)
  }, [user, propertyId, load])

  if (state === 'loading') return <p style={{ opacity: 0.7 }}>Loading property…</p>

  if (state === 'error' || !user || !property) {
    return (
      <div>
        <p>{error}</p>
        <button onClick={() => (user ? void load(user.uid, propertyId) : window.location.reload())} style={retryStyle}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <WalkScreen
      uid={user.uid}
      property={property}
      onBack={() => { window.location.hash = '#/' }}
    />
  )
}

const retryStyle: React.CSSProperties = {
  padding: '0.4rem 1rem',
  borderRadius: '6px',
  border: '1px solid #888',
  background: '#333',
  color: '#fff',
  cursor: 'pointer',
}

function navLinkStyle(active: boolean): React.CSSProperties {
  return {
    color: 'inherit',
    fontWeight: active ? 700 : 400,
    textDecoration: active ? 'underline' : 'none',
  }
}

export default App
