/**
 * HybridSpike — Task 2 spike page
 *
 * Verifies that Firebase AI Logic hybrid inference works on this machine:
 *   1. PREFER_ON_DEVICE structured request via roomAnalysisModel
 *   2. ONLY_IN_CLOUD plain-text request via memoModel
 *
 * Both results show an InferenceBadge sourced from response.inferenceSource.
 * This page is replaced by the real walk/memo UI in tasks 4–9.
 */

import { useState } from 'react'
import { InferenceBadge } from '@/components/InferenceBadge'
import { ModelStatus } from '@/components/ModelStatus'
import { roomAnalysisModel, memoModel } from '@/firebase/ai'
import type { InferenceSource } from '@/domain/types'

interface OnDeviceResult {
  raw: string
  source: InferenceSource
}

interface CloudResult {
  text: string
  source: InferenceSource
}

type RequestState = 'idle' | 'running' | 'done' | 'error'

export function HybridSpike() {
  const [state, setState] = useState<RequestState>('idle')
  const [onDevice, setOnDevice] = useState<OnDeviceResult | null>(null)
  const [cloud, setCloud] = useState<CloudResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function runSpike() {
    setState('running')
    setOnDevice(null)
    setCloud(null)
    setErrorMsg(null)

    try {
      // Step 1: initializeDeviceModel() MUST be called after a user gesture.
      // Fire-and-forget — PREFER_ON_DEVICE falls back to cloud if Nano is not ready.
      roomAnalysisModel.initializeDeviceModel((progress) => {
        console.log(`[DealWalk] On-device model download: ${Math.round(progress * 10000) / 100}%`)
      })

      // Step 2: PREFER_ON_DEVICE structured JSON request
      const onDevicePromise = roomAnalysisModel.generateContent(
        'You are a property inspector. For a room described as "kitchen with peeling paint, ' +
        'cracked tile grout, and a leaking faucet", return a condition assessment.',
      )

      // Step 3: ONLY_IN_CLOUD plain-text request (runs in parallel)
      const cloudPromise = memoModel.generateContent(
        'In one sentence, summarise why a property wholesaler needs a rehab budget estimate.',
      )

      const [onDeviceRes, cloudRes] = await Promise.all([onDevicePromise, cloudPromise])

      setOnDevice({
        raw: onDeviceRes.response.text(),
        source: onDeviceRes.response.inferenceSource as InferenceSource,
      })

      setCloud({
        text: cloudRes.response.text(),
        source: cloudRes.response.inferenceSource as InferenceSource,
      })

      setState('done')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setErrorMsg(msg)
      setState('error')
      console.error('[DealWalk] Spike error:', err)
    }
  }

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h2 style={{ marginBottom: '0.25rem' }}>Task 2 — Hybrid inference spike</h2>
        <ModelStatus />
      </div>

      <button
        onClick={() => void runSpike()}
        disabled={state === 'running'}
        style={{
          alignSelf: 'flex-start',
          padding: '0.5rem 1.25rem',
          fontSize: '0.95rem',
          cursor: state === 'running' ? 'wait' : 'pointer',
          borderRadius: '6px',
          border: '1px solid #888',
          background: state === 'running' ? '#555' : '#333',
          color: '#fff',
        }}
      >
        {state === 'running' ? 'Running…' : 'Run hybrid spike'}
      </button>

      {state === 'error' && errorMsg && (
        <div
          role="alert"
          style={{
            background: '#fff3e0',
            border: '1px solid #ffcc80',
            borderRadius: '6px',
            padding: '0.75rem 1rem',
            color: '#e65100',
          }}
        >
          <strong>Error:</strong> {errorMsg}
          <br />
          <small>
            Check the browser console. Common causes: App Check not configured, Gemini API key
            missing, or on-device flags not enabled.
          </small>
        </div>
      )}

      {onDevice && (
        <ResultCard
          title="PREFER_ON_DEVICE — structured room analysis"
          source={onDevice.source}
          body={<StructuredBody raw={onDevice.raw} />}
        />
      )}

      {cloud && (
        <ResultCard
          title="ONLY_IN_CLOUD — rehab memo summary"
          source={cloud.source}
          body={<p style={{ margin: 0 }}>{cloud.text}</p>}
        />
      )}
    </section>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ResultCard({
  title,
  source,
  body,
}: {
  title: string
  source: InferenceSource
  body: React.ReactNode
}) {
  return (
    <div
      style={{
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        padding: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{title}</span>
        <InferenceBadge source={source} />
      </div>
      {body}
    </div>
  )
}

function StructuredBody({ raw }: { raw: string }) {
  try {
    const parsed = JSON.parse(raw)
    return (
      <pre
        style={{
          margin: 0,
          fontSize: '0.8rem',
          background: '#f5f5f5',
          color: '#1a1a1a',
          padding: '0.5rem',
          borderRadius: '4px',
          overflowX: 'auto',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {JSON.stringify(parsed, null, 2)}
      </pre>
    )
  } catch {
    return (
      <p style={{ color: '#b71c1c', fontSize: '0.85rem', margin: 0 }}>
        ⚠ Could not parse structured output — raw response below:
        <br />
        <code>{raw}</code>
      </p>
    )
  }
}
