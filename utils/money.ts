/**
 * Money helpers — internal storage uses integer cents to avoid float drift.
 */

export function centsToEur(cents: number): number {
  return cents / 100;
}

export function eurToCents(eur: number): number {
  return Math.round(eur * 100);
}

/**
 * Format an amount for display.
 * @param cents amount in EUR cents
 * @param opts.signed prefix `+` for positive, `-` for negative
 * @param opts.compact use compact notation (1.2k €) for big numbers
 */
export function formatMoney(
  cents: number,
  opts: { signed?: boolean; compact?: boolean; locale?: string } = {},
): string {
  const { signed = false, compact = false, locale = "fr-FR" } = opts;
  const value = centsToEur(cents);
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    notation: compact ? "compact" : "standard",
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: 2,
    signDisplay: signed ? "always" : "auto",
  });
  return formatter.format(value);
}

/** Color class helper — positive green, negative neutral white (Revolut style). */
export function moneyColorClass(cents: number): string {
  if (cents > 0) return "text-mcs-positive";
  if (cents < 0) return "text-mcs-negative";
  return "text-mcs-text-2";
}
