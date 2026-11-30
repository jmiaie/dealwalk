/**
 * InferenceBadge
 *
 * Required on EVERY AI result card, list, budget, and memo.
 * Maps response.inferenceSource to a visible label.
 *
 * Firebase AI SDK 13+ returns lowercase values: 'on_device' | 'in_cloud'
 * (InferenceSource.ON_DEVICE = "on_device", InferenceSource.IN_CLOUD = "in_cloud").
 *
 * Never hidden — judges score hybrid implementation from the demo video.
 */

import type { InferenceSource } from '@/domain/types'

interface Props {
  source: InferenceSource
}

const LABEL: Record<InferenceSource, string> = {
  on_device: 'On device',
  in_cloud:  'Cloud',
}

const STYLE: Record<InferenceSource, React.CSSProperties> = {
  on_device: {
    background: '#e8f5e9',
    color: '#1b5e20',
    border: '1px solid #a5d6a7',
  },
  in_cloud: {
    background: '#e3f2fd',
    color: '#0d47a1',
    border: '1px solid #90caf9',
  },
}

const TITLE: Record<InferenceSource, string> = {
  on_device: 'Ran on this device (Gemini Nano)',
  in_cloud:  'Ran in the cloud (Gemini Developer API)',
}

export function InferenceBadge({ source }: Props) {
  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: '0.72rem',
        fontWeight: 600,
        letterSpacing: '0.02em',
        padding: '2px 8px',
        borderRadius: '999px',
        userSelect: 'none',
        ...STYLE[source],
      }}
      title={TITLE[source]}
    >
      {LABEL[source]}
    </span>
  )
}
