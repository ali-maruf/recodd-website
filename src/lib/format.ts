/** 12_400_000 -> "12.4M". Used by the counter block. */
export function compact(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)}M`;
  }
  if (n >= 1_000) {
    const v = n / 1_000;
    return `${v % 1 === 0 ? v.toFixed(0) : v.toFixed(1)}K`;
  }
  return String(Math.round(n));
}

export function plain(n: number): string {
  return Math.round(n).toLocaleString("en-AU");
}

export function formatStat(n: number, format: string): string {
  return format === "compact" ? compact(n) : plain(n);
}

/** AUD, no cents. */
export const aud = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
  maximumFractionDigits: 0,
});
