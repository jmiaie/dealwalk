export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRoughRange(low?: number, high?: number): string | null {
  if (low === undefined || high === undefined) {
    return null;
  }
  return `${formatUsd(low)}–${formatUsd(high)}`;
}
