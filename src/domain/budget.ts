/**
 * src/domain/budget.ts
 *
 * Pulls a rough rehab budget range out of the model's memo text.
 * Moved verbatim from MemoSection.tsx so it can be unit tested; behavior is
 * unchanged. Returns {} unless BOTH a low and a high dollar figure are found,
 * so a range is never invented. The text is never logged.
 */
export function parseBudgetRange(text: string): { low?: number; high?: number } {
  const m = text.match(/\$\s*([\d,]+(?:\.\d+)?)\s*[–\-—to]+\s*\$\s*([\d,]+(?:\.\d+)?)/i)
  if (!m) return {}
  const low  = parseFloat(m[1].replace(/,/g, ''))
  const high = parseFloat(m[2].replace(/,/g, ''))
  if (isNaN(low) || isNaN(high)) return {}
  return { low, high }
}
