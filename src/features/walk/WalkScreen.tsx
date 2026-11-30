/**
 * WalkScreen — Tasks 5 & 6
 *
 * PERSISTENCE:
 *   Room name, note, and analysis → Firestore.
 *   Photo → session-only File + object URL. NOT written to Firestore.
 *
 * PRIVACY: photo data, address, notes, and model output are never logged or
 * put into error text anywhere in this file.
 *
 * ANALYSIS (task 6):
 *   - Analyze button enabled when room has a session photo and/or a note.
 *   - On click (user gesture): await initializeDeviceModel(), fire generateContent
 *     with PREFER_ON_DEVICE, include photo as inlineData + room text prompt.
 *   - initializeDeviceModel rejection is swallowed so PREFER_ON_DEVICE can
 *     fall back to cloud.
 *   - Parse result with parseRoomAnalysis. Show error if JSON is invalid.
 *     Never invent punch items, defects, or scores.
 *   - Persist analysis on the room doc. If that fails, still show the result
 *     and report that it was not saved.
 *   - Badge every result with InferenceBadge sourced from response.inferenceSource.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { listRooms, saveRoom, updateRoomAnalysis } from '@/firebase/firestore'
import { roomAnalysisModel } from '@/firebase/ai'
import { parseRoomAnalysis, RoomAnalysisParseError } from '@/domain/schemas'
import { InferenceBadge } from '@/components/InferenceBadge'
import { ModelStatus } from '@/components/ModelStatus'
import { MemoSection } from '@/features/memo/MemoSection'
import type { InferenceSource, Property, Room, RoomAnalysis } from '@/domain/types'

// ── Session photo maps ────────────────────────────────────────────────────────
// photoUrls: roomId → object URL (for display)
// photoFiles: roomId → File (for generateContent)
// Neither is persisted. Neither is logged.
type UrlMap  = Record<string, string>
type FileMap = Record<string, File>

const ACCEPTED_MIME = new Set(['image/jpeg', 'image/png'])

type LoadState = 'loading' | 'ready' | 'error'

// Per-room analysis UI state
type AnalyzeStatus = 'idle' | 'initializing' | 'running' | 'done' | 'error'
interface AnalyzeState {
  status: AnalyzeStatus
  progress: number        // 0–1 download progress from initializeDeviceModel
  errorMsg: string | null // generic, never contains model output
  persistError: boolean   // true if Firestore write failed but analysis showed
}

interface Props {
  uid: string
  property: Property
  onBack: () => void
}

export function WalkScreen({ uid, property, onBack }: Props) {
  const [rooms, setRooms] = useState<Room[]>([])
  const [listState, setListState] = useState<LoadState>('loading')
  const [listError, setListError] = useState<string | null>(null)

  const [photoUrls, setPhotoUrls] = useState<UrlMap>({})
  const [photoFiles, setPhotoFiles] = useState<FileMap>({})
  const revokeQueue = useRef<string[]>([])

  // Per-room analyze status (never stored in Firestore)
  const [analyzeStates, setAnalyzeStates] = useState<Record<string, AnalyzeState>>({})

  // ── Add-room form state ───────────────────────────────────────────────────
  const [roomName, setRoomName] = useState('')
  const [roomNote, setRoomNote] = useState('')
  const [pendingPhoto, setPendingPhoto] = useState<{ file: File; url: string } | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Load rooms ────────────────────────────────────────────────────────────
  const refresh = useCallback(async () => {
    setListState('loading')
    setListError(null)
    try {
      const loaded = await listRooms(uid, property.id)
      setRooms(loaded)
      setListState('ready')
    } catch {
      setListError('Could not load rooms. Check your connection and retry.')
      setListState('error')
    }
  }, [uid, property.id])

  useEffect(() => { void refresh() }, [refresh])

  // Revoke all object URLs on unmount.
  useEffect(() => {
    const queue = revokeQueue.current
    return () => { queue.forEach((url) => URL.revokeObjectURL(url)) }
  }, [])

  // ── Photo selection ───────────────────────────────────────────────────────
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPhotoError(null)
    const file = e.target.files?.[0] ?? null
    if (!file) { clearPendingPhoto(); return }
    if (!ACCEPTED_MIME.has(file.type)) {
      setPhotoError('Only JPEG or PNG photos are accepted. Please choose a different file.')
      clearPendingPhoto()
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    if (pendingPhoto) URL.revokeObjectURL(pendingPhoto.url)
    const url = URL.createObjectURL(file)
    revokeQueue.current.push(url)
    setPendingPhoto({ file, url })
  }

  function clearPendingPhoto() {
    if (pendingPhoto) URL.revokeObjectURL(pendingPhoto.url)
    setPendingPhoto(null)
  }

  function releasePendingPhotoState() {
    // Clear form state without revoking — URL transferred to photoUrls[roomId].
    setPendingPhoto(null)
  }

  // ── Add room ──────────────────────────────────────────────────────────────
  async function handleAddRoom(e: React.FormEvent) {
    e.preventDefault()
    setSaveError(null)
    const name = roomName.trim()
    if (name.length === 0) { setNameError('Room name is required.'); return }
    setNameError(null)
    setSaving(true)
    try {
      const saved = await saveRoom(uid, property.id, {
        name,
        note: roomNote.trim() || undefined,
      })
      if (pendingPhoto) {
        setPhotoUrls((prev) => ({ ...prev, [saved.id]: pendingPhoto.url }))
        setPhotoFiles((prev) => ({ ...prev, [saved.id]: pendingPhoto.file }))
      }
      setRoomName('')
      setRoomNote('')
      releasePendingPhotoState()
      if (fileInputRef.current) fileInputRef.current.value = ''
      setRooms((prev) => [...prev, saved])
      setListState('ready')
    } catch {
      setSaveError('Could not save the room. Nothing was written.')
    } finally {
      setSaving(false)
    }
  }

  // ── Analyze a room ────────────────────────────────────────────────────────
  // This is called on a button click — counts as the user gesture for
  // initializeDeviceModel.
  async function handleAnalyze(room: Room) {
    const file = photoFiles[room.id]
    const hasInput = !!file || !!room.note

    if (!hasInput) return // button should be disabled; guard anyway

    const patchState = (patch: Partial<AnalyzeState>) =>
      setAnalyzeStates((prev) => ({
        ...prev,
        [room.id]: { ...defaultAnalyzeState(), ...prev[room.id], ...patch },
      }))

    patchState({ status: 'initializing', progress: 0, errorMsg: null, persistError: false })

    // initializeDeviceModel after user gesture. Swallow rejection so
    // PREFER_ON_DEVICE can still fall back to cloud.
    try {
      await roomAnalysisModel.initializeDeviceModel((p) => {
        patchState({ progress: p })
      })
    } catch {
      // Swallow — PREFER_ON_DEVICE will fall back to cloud in generateContent.
    }

    patchState({ status: 'running' })

    // Build the prompt parts.
    const textPrompt =
      `You are a property inspector assessing a room for a real-estate wholesaler.\n` +
      `Room: ${room.name}` +
      (room.note ? `\nInspector note: ${room.note}` : '') +
      `\nReturn a condition assessment. ` +
      `conditionScore must be an integer from 1 to 5, where 1 is the best condition and 5 is the worst. ` +
      `If you cannot tell, use overallCategory uncertain, but still give an integer 1-5. ` +
      `Prefer "uncertain" over fabricating damage not visible in the photo or note. ` +
      `Empty defects and punchItems lists are acceptable when nothing is observed.`

    type ContentPart =
      | { type: 'text'; text: string }
      | { type: 'inlineData'; inlineData: { data: string; mimeType: string } }

    const parts: ContentPart[] = [{ type: 'text', text: textPrompt }]

    if (file) {
      // Read the File as base64 for the inlineData part.
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const result = reader.result as string
          resolve(result.split(',')[1] ?? '')
        }
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      parts.push({ type: 'inlineData', inlineData: { data: base64, mimeType: file.type } })
    }

    let analysis: RoomAnalysis
    try {
      const result = await roomAnalysisModel.generateContent(parts)
      const raw = result.response.text()
      const src = result.response.inferenceSource as InferenceSource
      analysis = parseRoomAnalysis(raw, src)
    } catch (err) {
      const msg =
        err instanceof RoomAnalysisParseError
          ? err.message
          : 'Analysis failed. Check your connection or try again.'
      patchState({ status: 'error', errorMsg: msg })
      return
    }

    // Update room in local state with parsed analysis.
    setRooms((prev) =>
      prev.map((r) => r.id === room.id ? { ...r, analysis } : r)
    )
    patchState({ status: 'done' })

    // Persist to Firestore. If it fails, show a persist-error flag but keep
    // the result visible — do not claim it was saved.
    try {
      await updateRoomAnalysis(uid, property.id, room.id, analysis)
    } catch {
      patchState({ status: 'done', persistError: true })
    }
  }

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button onClick={onBack} style={backBtnStyle}>← Properties</button>
        <h2 style={{ fontSize: '1.2rem', margin: 0 }}>{property.displayName}</h2>
      </div>
      <ModelStatus />

      {/* ── Add-room form ───────────────────────────────────────────── */}
      <form onSubmit={handleAddRoom} noValidate style={cardStyle}>
        <h3 style={{ fontSize: '1rem', margin: '0 0 0.5rem' }}>Add room</h3>

        <label style={labelStyle}>
          <span>Room name <em style={{ color: '#b71c1c' }}>*</em></span>
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            placeholder="e.g. Kitchen"
            style={inputStyle}
          />
          {nameError && <span role="alert" style={fieldErrorStyle}>{nameError}</span>}
        </label>

        <label style={labelStyle}>
          <span>Note (optional)</span>
          <textarea
            value={roomNote}
            onChange={(e) => setRoomNote(e.target.value)}
            rows={2}
            placeholder="Peeling paint, broken tile…"
            style={{ ...inputStyle, resize: 'vertical' }}
          />
        </label>

        <label style={labelStyle}>
          <span>Photo — JPEG or PNG (optional)</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            onChange={handleFileChange}
            style={{ fontSize: '0.9rem' }}
          />
          {photoError && <span role="alert" style={fieldErrorStyle}>{photoError}</span>}
        </label>

        {pendingPhoto && (
          <div>
            <img
              src={pendingPhoto.url}
              alt="Selected room photo preview"
              style={{ maxWidth: '100%', maxHeight: '180px', borderRadius: '6px', objectFit: 'cover' }}
            />
            <p style={{ fontSize: '0.75rem', opacity: 0.65, margin: '0.25rem 0 0' }}>
              Photo is session-only until Firebase Storage is set up (task 11).
            </p>
          </div>
        )}

        <button type="submit" disabled={saving} style={submitBtnStyle(saving)}>
          {saving ? 'Saving…' : 'Add room'}
        </button>
        {saveError && <Banner tone="error">{saveError}</Banner>}
      </form>

      {/* ── Room list ───────────────────────────────────────────────── */}
      <div>
        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
          Rooms{listState === 'ready' ? ` (${rooms.length})` : ''}
        </h3>

        {listState === 'loading' && <p style={{ opacity: 0.7 }}>Loading rooms…</p>}

        {listState === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Banner tone="error">{listError}</Banner>
            <button onClick={() => void refresh()} style={retryBtnStyle}>Retry</button>
          </div>
        )}

        {listState === 'ready' && rooms.length === 0 && (
          <p style={{ opacity: 0.7 }}>No rooms yet. Add the first room above.</p>
        )}

        {listState === 'ready' && rooms.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: '0.5rem' }}>
            {rooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                photoUrl={photoUrls[room.id]}
                hasFile={!!photoFiles[room.id]}
                analyzeState={analyzeStates[room.id] ?? defaultAnalyzeState()}
                onAnalyze={() => void handleAnalyze(room)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* ── Rehab memo (task 7) ──────────────────────────────────────── */}
      <MemoSection
        uid={uid}
        property={property}
        rooms={rooms}
        initialMemo={property.memo}
      />
    </section>
  )
}

function defaultAnalyzeState(): AnalyzeState {
  return { status: 'idle', progress: 0, errorMsg: null, persistError: false }
}

// ── RoomCard ──────────────────────────────────────────────────────────────────

interface RoomCardProps {
  room: Room
  photoUrl?: string
  hasFile: boolean
  analyzeState: AnalyzeState
  onAnalyze: () => void
}

function RoomCard({ room, photoUrl, hasFile, analyzeState, onAnalyze }: RoomCardProps) {
  const canAnalyze = hasFile || !!room.note
  const isBusy = analyzeState.status === 'initializing' || analyzeState.status === 'running'

  return (
    <li>
      <div style={cardStyle}>

        {/* Room header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <strong>{room.name}</strong>
          {!photoUrl && (
            <span style={{ opacity: 0.5, fontSize: '0.78rem' }}>no photo this session</span>
          )}
        </div>

        {room.note && (
          <p style={{ margin: 0, fontSize: '0.88rem', opacity: 0.8 }}>{room.note}</p>
        )}

        {photoUrl && (
          <img
            src={photoUrl}
            alt={`Photo of ${room.name}`}
            style={{ maxWidth: '100%', maxHeight: '160px', borderRadius: '6px', objectFit: 'cover' }}
          />
        )}

        {/* Analyze button — hidden while in the error state so the card
            shows only Retry there */}
        {!room.analysis && analyzeState.status !== 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <button
              onClick={onAnalyze}
              disabled={!canAnalyze || isBusy}
              style={analyzeBtnStyle(!canAnalyze || isBusy)}
            >
              {isBusy ? 'Analyzing…' : 'Analyze room'}
            </button>
            {!canAnalyze && (
              <p style={{ margin: 0, fontSize: '0.78rem', opacity: 0.6 }}>
                Add a photo or note to enable analysis.
              </p>
            )}
            {analyzeState.status === 'initializing' && (
              <p style={{ margin: 0, fontSize: '0.78rem', opacity: 0.7 }}>
                {analyzeState.progress > 0
                  ? `On-device model: ${Math.round(analyzeState.progress * 100)}%`
                  : 'Preparing on-device model…'}
              </p>
            )}
          </div>
        )}

        {/* Analysis busy indicator */}
        {analyzeState.status === 'running' && (
          <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.75 }}>
            Running analysis…
          </p>
        )}

        {/* Analysis error — only Retry here, no duplicate Analyze button */}
        {analyzeState.status === 'error' && analyzeState.errorMsg && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <Banner tone="error">{analyzeState.errorMsg}</Banner>
            <button
              onClick={onAnalyze}
              disabled={!canAnalyze || isBusy}
              style={analyzeBtnStyle(!canAnalyze || isBusy)}
            >
              Retry
            </button>
          </div>
        )}

        {/* Persist warning */}
        {analyzeState.persistError && (
          <Banner tone="warn">
            Analysis shown but could not be saved. It will be gone on refresh.
          </Banner>
        )}

        {/* Analysis result */}
        {room.analysis && (
          <AnalysisResult analysis={room.analysis} onReanalyze={onAnalyze} busy={isBusy} canReanalyze={canAnalyze} />
        )}

      </div>
    </li>
  )
}

// ── AnalysisResult ────────────────────────────────────────────────────────────

function AnalysisResult({
  analysis,
  onReanalyze,
  busy,
  canReanalyze,
}: {
  analysis: RoomAnalysis
  onReanalyze: () => void
  busy: boolean
  canReanalyze: boolean
}) {
  const scoreLabel = ['', 'Very good', 'Good', 'Fair', 'Poor', 'Very poor'][analysis.conditionScore]

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        borderTop: '1px solid rgba(127,127,127,0.25)',
        paddingTop: '0.75rem',
      }}
    >
      {/* Badge — required on every AI result */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Analysis result</span>
        <InferenceBadge source={analysis.inferenceSource} />
      </div>

      {/* Condition score */}
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'baseline', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 700, color: scoreColor(analysis.conditionScore) }}>
          {analysis.conditionScore}/5
        </span>
        <span style={{ fontSize: '0.88rem' }}>{scoreLabel}</span>
        <span
          style={{
            fontSize: '0.78rem',
            padding: '1px 7px',
            borderRadius: '999px',
            border: '1px solid rgba(127,127,127,0.4)',
            color: 'inherit',
          }}
        >
          {analysis.overallCategory}
        </span>
      </div>

      {/* Summary */}
      <p style={{ margin: 0, fontSize: '0.9rem' }}>{analysis.summary}</p>

      {/* Defects */}
      {analysis.defects.length > 0 && (
        <div>
          <p style={{ margin: '0 0 0.25rem', fontSize: '0.82rem', fontWeight: 600, opacity: 0.75 }}>
            Observed defects
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.1rem' }}>
            {analysis.defects.map((d, i) => (
              <li key={i} style={{ fontSize: '0.88rem' }}>{d}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Punch items */}
      {analysis.punchItems.length > 0 && (
        <div>
          <p style={{ margin: '0 0 0.25rem', fontSize: '0.82rem', fontWeight: 600, opacity: 0.75 }}>
            Punch list
          </p>
          <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: '0.3rem' }}>
            {analysis.punchItems.map((item, i) => (
              <li
                key={i}
                style={{
                  fontSize: '0.88rem',
                  paddingLeft: '0.75rem',
                  borderLeft: `3px solid ${categoryColor(item.category)}`,
                }}
              >
                <span style={{ fontWeight: 600 }}>{item.title}</span>
                {item.detail && (
                  <span style={{ opacity: 0.75 }}> — {item.detail}</span>
                )}
                <span
                  style={{
                    marginLeft: '0.4rem',
                    fontSize: '0.72rem',
                    opacity: 0.65,
                  }}
                >
                  ({item.category})
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Re-analyze */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem' }}>
        <button
          onClick={onReanalyze}
          disabled={!canReanalyze || busy}
          style={{ ...analyzeBtnStyle(!canReanalyze || busy), alignSelf: 'flex-start' }}
        >
          {busy ? 'Analyzing…' : 'Re-analyze'}
        </button>
        {!canReanalyze && (
          <p style={{ margin: 0, fontSize: '0.78rem', opacity: 0.6 }}>
            Add a photo or note to enable analysis.
          </p>
        )}
      </div>
    </div>
  )
}

// ── Color helpers ─────────────────────────────────────────────────────────────
// All colors work on both light and dark backgrounds.

function scoreColor(score: number): string {
  if (score <= 2) return '#2e7d32'  // green — good condition
  if (score === 3) return '#e65100' // orange — fair
  return '#b71c1c'                  // red — poor
}

function categoryColor(cat: string): string {
  if (cat === 'structural') return '#b71c1c'
  if (cat === 'cosmetic')   return '#1565c0'
  return '#888'
}

// ── Shared styles ─────────────────────────────────────────────────────────────

const cardStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.75rem',
  border: '1px solid rgba(127,127,127,0.35)',
  borderRadius: '8px',
  padding: '1rem',
  background: 'rgba(127,127,127,0.06)',
}

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.25rem',
}

const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.6rem',
  borderRadius: '6px',
  border: '1px solid #888',
  background: 'rgba(127,127,127,0.08)',
  color: 'inherit',
  fontSize: '0.95rem',
}

const fieldErrorStyle: React.CSSProperties = { color: '#e65100', fontSize: '0.8rem' }

const backBtnStyle: React.CSSProperties = {
  padding: '0.3rem 0.8rem',
  borderRadius: '6px',
  border: '1px solid #888',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  fontSize: '0.88rem',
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

function submitBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    alignSelf: 'flex-start',
    padding: '0.5rem 1.25rem',
    borderRadius: '6px',
    border: '1px solid #888',
    background: disabled ? '#555' : '#333',
    color: '#fff',
    cursor: disabled ? 'wait' : 'pointer',
  }
}

function analyzeBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    padding: '0.4rem 1rem',
    borderRadius: '6px',
    border: '1px solid #888',
    background: disabled ? '#555' : '#1565c0',
    color: '#fff',
    cursor: disabled ? 'wait' : 'pointer',
    fontSize: '0.9rem',
  }
}

function Banner({
  tone,
  children,
}: {
  tone: 'ok' | 'error' | 'warn'
  children: React.ReactNode
}) {
  const palette =
    tone === 'ok'
      ? { background: '#e8f5e9', border: '#a5d6a7', color: '#1b5e20' }
      : tone === 'warn'
        ? { background: '#fff8e1', border: '#ffe082', color: '#6d4c00' }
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
