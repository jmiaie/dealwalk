/**
 * PropertiesScreen — Task 4
 *
 * Create a property (display name required, address optional and sensitive)
 * and list previously created properties for the signed-in user.
 * Anonymous sign-in on load; Firestore persistence under
 * users/{uid}/properties; the list reloads after refresh.
 *
 * ERROR POLICY: if Auth or Firestore fails we show an error and never claim
 * the property was saved (Requirements 8.4, 1.2).
 * PRIVACY: the address value is rendered only in this list; it is never
 * logged or included in error text.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  ensureAnonymousUser,
  onAuthStateChanged,
  type User,
} from '@/firebase/auth'
import { listProperties, saveProperty } from '@/firebase/firestore'
import type { Property } from '@/domain/types'

type LoadState = 'loading' | 'ready' | 'error'

export function PropertiesScreen({ onOpen }: { onOpen?: (p: Property) => void }) {
  const [user, setUser] = useState<User | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)

  const [props, setProps] = useState<Property[]>([])
  const [listState, setListState] = useState<LoadState>('loading')
  const [listError, setListError] = useState<string | null>(null)

  const [displayName, setDisplayName] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedOk, setSavedOk] = useState(false)

  // ── Anonymous auth on load (Requirement 8.1) ──────────────────────────────
  useEffect(() => {
    let cancelled = false
    void ensureAnonymousUser().catch((err: unknown) => {
      if (!cancelled) {
        // No user info in the message — auth errors are safe to surface raw.
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed.')
      }
    })
    const unsub = onAuthStateChanged((u) => {
      if (!cancelled) setUser(u)
    })
    return () => {
      cancelled = true
      unsub()
    }
  }, [])

  // ── Load the property list once we have a uid (Requirement 1.4) ──────────
  const refresh = useCallback(async (uid: string) => {
    setListState('loading')
    setListError(null)
    try {
      const loaded = await listProperties(uid)
      setProps(loaded)
      setListState('ready')
    } catch (err) {
      // Only generic text — never include document data in errors.
      setListError(
        err instanceof Error
          ? 'Could not load properties. Check your connection and retry.'
          : 'Could not load properties.',
      )
      setListState('error')
    }
  }, [])

  useEffect(() => {
    if (user) void refresh(user.uid)
  }, [user, refresh])

  // ── Create a property (Requirement 1.1–1.3) ───────────────────────────────
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSavedOk(false)
    setSaveError(null)

    const name = displayName.trim()
    if (name.length === 0) {
      setNameError('Display name is required.')
      return
    }
    setNameError(null)

    if (!user) {
      setSaveError('Not signed in yet — please try again in a moment.')
      return
    }

    setSaving(true)
    try {
      await saveProperty(user.uid, {
        displayName: name,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      })
      setSavedOk(true)
      setDisplayName('')
      setAddress('')
      setNotes('')
      await refresh(user.uid)
    } catch {
      // Generic message only — never echo the address or other input.
      setSaveError('Could not save the property. Nothing was written.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {authError && <Banner tone="error">{authError}</Banner>}

      {/* ── Create form ─────────────────────────────────────────────────── */}
      <form
        onSubmit={handleCreate}
        noValidate
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          border: '1px solid rgba(127,127,127,0.35)',
          borderRadius: '8px',
          padding: '1rem',
          background: 'rgba(127, 127, 127, 0.06)',
        }}
      >
        <h2 style={{ fontSize: '1.1rem' }}>New property</h2>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <span>
            Display name <em style={{ color: '#b71c1c' }}>*</em>
          </span>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. 1122 Oak St walk"
            style={inputStyle}
          />
          {nameError && (
            <span role="alert" style={{ color: '#e65100', fontSize: '0.8rem' }}>
              {nameError}
            </span>
          )}
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <span>Address (optional, sensitive)</span>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Kept on your account only"
            style={inputStyle}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <span>Notes (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Vacant since spring, water on"
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          style={{
            alignSelf: 'flex-start',
            padding: '0.5rem 1.25rem',
            borderRadius: '6px',
            border: '1px solid #888',
            background: saving ? '#555' : '#333',
            color: '#fff',
            cursor: saving ? 'wait' : 'pointer',
          }}
        >
          {saving ? 'Saving…' : 'Create property'}
        </button>

        {savedOk && !saveError && (
          <Banner tone="ok">Property saved. It appears in the list below.</Banner>
        )}
        {saveError && <Banner tone="error">{saveError}</Banner>}
      </form>

      {/* ── Property list (Requirement 1.4) ──────────────────────────────── */}
      <div>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Your properties</h2>

        {listState === 'loading' && <p style={{ opacity: 0.7 }}>Loading…</p>}

        {listState === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Banner tone="error">{listError}</Banner>
            {user && (
              <button onClick={() => void refresh(user.uid)} style={retryBtnStyle}>
                Retry
              </button>
            )}
          </div>
        )}

        {listState === 'ready' && props.length === 0 && (
          <p style={{ opacity: 0.7 }}>
            No properties yet. Create one above to start a walk.
          </p>
        )}

        {listState === 'ready' && props.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '0.5rem' }}>
            {props.map((p) => (
              <li key={p.id}>
                <button
                  onClick={() => onOpen?.(p)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(127,127,127,0.35)',
                    background: 'rgba(127, 127, 127, 0.06)',
                    color: 'inherit',
                    cursor: 'pointer',
                  }}
                >
                  <strong>{p.displayName}</strong>
                  <span style={{ opacity: 0.6, fontSize: '0.8rem', marginLeft: '0.5rem' }}>
                    {new Date(p.createdAt).toLocaleDateString()}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

// ── Shared styles ────────────────────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.6rem',
  borderRadius: '6px',
  border: '1px solid #888',
  background: 'rgba(127, 127, 127, 0.08)',
  color: 'inherit',
  fontSize: '0.95rem',
}

const retryBtnStyle: React.CSSProperties = {
  alignSelf: 'flex-start',
  padding: '0.4rem 1rem',
  borderRadius: '6px',
  border: '1px solid #888',
  background: '#333',
  color: '#fff',
  cursor: 'pointer',
}

function Banner({
  tone,
  children,
}: {
  tone: 'ok' | 'error'
  children: React.ReactNode
}) {
  const palette =
    tone === 'ok'
      ? { background: '#e8f5e9', border: '#a5d6a7', color: '#1b5e20' }
      : { background: '#fff3e0', border: '#ffcc80', color: '#e65100' }
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      style={{
        ...palette,
        border: `1px solid ${palette.border}`,
        borderRadius: '6px',
        padding: '0.5rem 0.75rem',
        fontSize: '0.9rem',
      }}
    >
      {children}
    </div>
  )
}
