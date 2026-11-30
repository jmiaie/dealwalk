/**
 * Markdown — tiny, safe renderer for model-written memo text.
 *
 * Builds React elements only (no dangerouslySetInnerHTML, no HTML parsing), so
 * model output can never inject markup. Links and images are not rendered; any
 * such syntax shows as plain text.
 *
 * Supported: # headings, **bold**, *italic*, `code`, - / * / • bullets,
 * 1. numbered lists, | tables |, --- rules, paragraphs (single newlines kept).
 *
 * Colors inherit from the page, so it stays readable in light and dark mode.
 * The text is never logged.
 */

import type { CSSProperties, ReactNode } from 'react'

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'para'; lines: string[] }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'table'; header: string[] | null; rows: string[][] }
  | { kind: 'hr' }

const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/
const HR = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/
const BULLET = /^\s*[-*•]\s+(.*)$/
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/
const TABLE_ROW = /^\s*\|.*\|\s*$/
const TABLE_SEP_CELL = /^:?-{2,}:?$/

function splitRow(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
}

function isSeparator(row: string[]): boolean {
  return row.length > 0 && row.every((c) => TABLE_SEP_CELL.test(c))
}

function parseBlocks(text: string): Block[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length > 0) {
      blocks.push({ kind: 'para', lines: para })
      para = []
    }
  }

  let i = 0
  while (i < lines.length) {
    const line = lines[i]

    if (line.trim() === '') { flush(); i++; continue }

    const h = HEADING.exec(line)
    if (h) { flush(); blocks.push({ kind: 'heading', level: h[1].length, text: h[2] }); i++; continue }

    if (HR.test(line)) { flush(); blocks.push({ kind: 'hr' }); i++; continue }

    if (TABLE_ROW.test(line)) {
      flush()
      const all: string[][] = []
      while (i < lines.length && TABLE_ROW.test(lines[i])) { all.push(splitRow(lines[i])); i++ }
      const hasHeader = all.length > 1 && isSeparator(all[1])
      const body = all.filter((r) => !isSeparator(r))
      blocks.push({
        kind: 'table',
        header: hasHeader ? body[0] : null,
        rows: hasHeader ? body.slice(1) : body,
      })
      continue
    }

    if (BULLET.test(line)) {
      flush()
      const items: string[] = []
      while (i < lines.length && BULLET.test(lines[i]) && !HR.test(lines[i])) {
        items.push(BULLET.exec(lines[i])![1])
        i++
      }
      blocks.push({ kind: 'ul', items })
      continue
    }

    if (NUMBERED.test(line)) {
      flush()
      const items: string[] = []
      while (i < lines.length && NUMBERED.test(lines[i])) {
        items.push(NUMBERED.exec(lines[i])![1])
        i++
      }
      blocks.push({ kind: 'ol', items })
      continue
    }

    para.push(line.trim())
    i++
  }
  flush()
  return blocks
}

// ── Inline formatting ─────────────────────────────────────────────────────────

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s](?:[^*]*[^*\s])?\*)/g

// Drop any unmatched ** so raw asterisks never show.
const clean = (s: string) => s.replace(/\*\*/g, '')

const codeStyle: CSSProperties = {
  fontFamily: 'ui-monospace, Consolas, monospace',
  fontSize: '0.85em',
  padding: '0 0.3em',
  borderRadius: '4px',
  background: 'rgba(127,127,127,0.2)',
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let n = 0
  for (const m of text.matchAll(INLINE)) {
    const idx = m.index ?? 0
    if (idx > last) out.push(clean(text.slice(last, idx)))
    const tok = m[0]
    const key = `${keyPrefix}-${n++}`
    if (tok.startsWith('**')) {
      out.push(<strong key={key}>{renderInline(tok.slice(2, -2), key)}</strong>)
    } else if (tok.startsWith('`')) {
      out.push(<code key={key} style={codeStyle}>{tok.slice(1, -1)}</code>)
    } else {
      out.push(<em key={key}>{tok.slice(1, -1)}</em>)
    }
    last = idx + tok.length
  }
  if (last < text.length) out.push(clean(text.slice(last)))
  return out
}

// ── Rendering ─────────────────────────────────────────────────────────────────

const cellStyle: CSSProperties = {
  padding: '0.3rem 0.5rem',
  border: '1px solid rgba(127,127,127,0.35)',
  textAlign: 'left',
  verticalAlign: 'top',
}

const listStyle: CSSProperties = {
  margin: 0,
  paddingLeft: '1.3rem',
  display: 'grid',
  gap: '0.2rem',
}

export function Markdown({ text }: { text: string }) {
  const blocks = parseBlocks(text)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem',
        fontSize: '0.9rem',
        lineHeight: 1.6,
        color: 'inherit',
        wordBreak: 'break-word',
      }}
    >
      {blocks.map((b, i) => {
        const key = `b${i}`
        switch (b.kind) {
          case 'heading': {
            const Tag = (b.level <= 1 ? 'h4' : b.level === 2 ? 'h5' : 'h6') as 'h4' | 'h5' | 'h6'
            const size = b.level <= 1 ? '1.1rem' : b.level === 2 ? '1rem' : '0.92rem'
            return (
              <Tag key={key} style={{ margin: '0.4rem 0 0', fontSize: size, fontWeight: 700, color: 'inherit' }}>
                {renderInline(b.text, key)}
              </Tag>
            )
          }
          case 'para':
            return (
              <p key={key} style={{ margin: 0 }}>
                {b.lines.map((line, j) => (
                  <span key={`${key}-${j}`}>
                    {j > 0 && <br />}
                    {renderInline(line, `${key}-${j}`)}
                  </span>
                ))}
              </p>
            )
          case 'ul':
            return (
              <ul key={key} style={listStyle}>
                {b.items.map((item, j) => <li key={`${key}-${j}`}>{renderInline(item, `${key}-${j}`)}</li>)}
              </ul>
            )
          case 'ol':
            return (
              <ol key={key} style={listStyle}>
                {b.items.map((item, j) => <li key={`${key}-${j}`}>{renderInline(item, `${key}-${j}`)}</li>)}
              </ol>
            )
          case 'table':
            return (
              <div key={key} style={{ overflowX: 'auto' }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.85rem' }}>
                  {b.header && (
                    <thead>
                      <tr>
                        {b.header.map((c, j) => (
                          <th key={`${key}-h${j}`} style={{ ...cellStyle, fontWeight: 600, background: 'rgba(127,127,127,0.14)' }}>
                            {renderInline(c, `${key}-h${j}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={`${key}-r${r}`}>
                        {row.map((c, j) => (
                          <td key={`${key}-r${r}c${j}`} style={cellStyle}>
                            {renderInline(c, `${key}-r${r}c${j}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'hr':
            return (
              <hr
                key={key}
                style={{ border: 0, borderTop: '1px solid rgba(127,127,127,0.35)', margin: '0.25rem 0', width: '100%' }}
              />
            )
        }
      })}
    </div>
  )
}
