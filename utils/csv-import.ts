/**
 * CSV import for French banks. Different banks use different formats —
 * we sniff the columns and dialect heuristically. The user picks the
 * target account; we extract the most recent balance and N transactions.
 *
 * Supported (best-effort):
 *   - Boursorama (semicolon ; , French dates DD/MM/YYYY, comma decimal)
 *   - BNP Paribas (semicolon ; , French dates, header in lines 1-3)
 *   - N26 (comma , English dates YYYY-MM-DD, dot decimal)
 *   - Generic (we try common column patterns)
 *
 * The parser is resilient: it returns whatever it can extract + a list
 * of rows it couldn't parse so the user sees what's missing.
 */

export type CsvDialect = "boursorama" | "bnp" | "n26" | "generic";

export interface ParsedTransaction {
  date: string; //  YYYY-MM-DD
  label: string;
  amountCents: number; //  signed (negative for debits)
}

export interface CsvParseResult {
  dialect: CsvDialect;
  /** Parsed transactions, sorted by date desc (most recent first). */
  transactions: ParsedTransaction[];
  /** Reported account balance, if found in the CSV header. */
  declaredBalanceCents?: number;
  /** Implied balance = declared OR sum-of-transactions if running balance present. */
  inferredBalanceCents?: number;
  /** Lines we couldn't parse, for the user. */
  unparsedRows: number;
  /** First & last date seen in the file. */
  dateRange?: { from: string; to: string };
}

// ─────────────────────────────────────────────────────────
//   Dispatch
// ─────────────────────────────────────────────────────────

export function parseCsv(text: string): CsvParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      dialect: "generic",
      transactions: [],
      unparsedRows: 0,
    };
  }

  const dialect = sniffDialect(text);
  switch (dialect) {
    case "boursorama":
      return parseBoursorama(lines);
    case "bnp":
      return parseBnp(lines);
    case "n26":
      return parseN26(lines);
    default:
      return parseGeneric(lines);
  }
}

function sniffDialect(text: string): CsvDialect {
  const lower = text.toLowerCase().slice(0, 2000);
  if (lower.includes("boursorama") || lower.includes("compte n°")) {
    return "boursorama";
  }
  if (lower.includes("bnpparibas") || lower.includes("bnp paribas")) {
    return "bnp";
  }
  if (lower.includes("n26") || lower.includes("payee,description")) {
    return "n26";
  }
  // Fall back: count separators
  const semicolons = (text.match(/;/g) ?? []).length;
  const commas = (text.match(/,/g) ?? []).length;
  return semicolons > commas ? "boursorama" : "n26";
}

// ─────────────────────────────────────────────────────────
//   Helpers: French date / number parsing
// ─────────────────────────────────────────────────────────

function parseFrDate(s: string): string | null {
  // DD/MM/YYYY → YYYY-MM-DD
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const yyyy = y.length === 2 ? `20${y}` : y;
  return `${yyyy}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parseIsoDate(s: string): string | null {
  const m = s.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const [, y, mo, d] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parseFrAmountCents(s: string): number | null {
  // "1 234,56" or "-1234,56" or "1.234,56" → cents
  const cleaned = s
    .trim()
    .replace(/\s/g, "")
    .replace(/[^\d,.\-+]/g, "")
    .replace(/\./g, "") //  thousands dot
    .replace(",", ".");
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

function parseEnAmountCents(s: string): number | null {
  const cleaned = s.trim().replace(/[^\d.\-+]/g, "");
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

/** Split a row by separator, respecting "" quoting. */
function splitRow(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQ = !inQ;
      continue;
    }
    if (c === sep && !inQ) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += c;
  }
  out.push(cur);
  return out;
}

// ─────────────────────────────────────────────────────────
//   Bank-specific parsers
// ─────────────────────────────────────────────────────────

function parseBoursorama(lines: string[]): CsvParseResult {
  // Boursorama format (semicolon, FR dates, FR amounts):
  //   dateOp;dateVal;label;category;categoryParent;supplierFound;amount;...
  const txs: ParsedTransaction[] = [];
  let unparsed = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i], ";");
    if (cols.length < 4) {
      unparsed++;
      continue;
    }
    const date = parseFrDate(cols[0]);
    const label = (cols[2] ?? "").trim();
    const amount = parseFrAmountCents(cols[6] ?? cols[cols.length - 1] ?? "");
    if (!date || amount === null) {
      unparsed++;
      continue;
    }
    txs.push({ date, label, amountCents: amount });
  }

  return finalise("boursorama", txs, unparsed);
}

function parseBnp(lines: string[]): CsvParseResult {
  // BNP Paribas: 3-5 metadata lines on top, then data.
  // We skip until we see a header row containing "Date" or "Libellé".
  let dataStart = 0;
  for (let i = 0; i < Math.min(8, lines.length); i++) {
    const lower = lines[i].toLowerCase();
    if (lower.includes("date") && lower.includes(";")) {
      dataStart = i + 1;
      break;
    }
  }

  const txs: ParsedTransaction[] = [];
  let unparsed = 0;

  for (let i = dataStart; i < lines.length; i++) {
    const cols = splitRow(lines[i], ";");
    if (cols.length < 3) {
      unparsed++;
      continue;
    }
    const date = parseFrDate(cols[0]);
    const label = (cols[1] ?? cols[2] ?? "").trim();
    // Amount is usually last numeric column
    let amount: number | null = null;
    for (let k = cols.length - 1; k >= 2; k--) {
      const a = parseFrAmountCents(cols[k]);
      if (a !== null && a !== 0) {
        amount = a;
        break;
      }
    }
    if (!date || amount === null) {
      unparsed++;
      continue;
    }
    txs.push({ date, label, amountCents: amount });
  }

  return finalise("bnp", txs, unparsed);
}

function parseN26(lines: string[]): CsvParseResult {
  // N26: comma-separated, ISO dates, dot decimals
  // header: Date,Payee,Account number,Transaction type,Payment reference,
  //         Category,Amount (EUR),Amount (Foreign Currency),Type Foreign Currency,Exchange Rate
  const txs: ParsedTransaction[] = [];
  let unparsed = 0;

  const header = lines[0].toLowerCase();
  const cols = splitRow(header, ",");
  const dateIdx = cols.findIndex((c) => c.includes("date"));
  const amountIdx = cols.findIndex((c) => c.includes("amount") && c.includes("eur"));
  const labelIdx = cols.findIndex((c) => c.includes("payee"));

  for (let i = 1; i < lines.length; i++) {
    const row = splitRow(lines[i], ",");
    const date = parseIsoDate(row[dateIdx >= 0 ? dateIdx : 0]);
    const label = (row[labelIdx >= 0 ? labelIdx : 1] ?? "").trim();
    const amount = parseEnAmountCents(row[amountIdx >= 0 ? amountIdx : 6] ?? "");
    if (!date || amount === null) {
      unparsed++;
      continue;
    }
    txs.push({ date, label, amountCents: amount });
  }

  return finalise("n26", txs, unparsed);
}

function parseGeneric(lines: string[]): CsvParseResult {
  // Best-effort: try each row with both separators and date formats.
  const txs: ParsedTransaction[] = [];
  let unparsed = 0;

  const sep = lines[0].includes(";") ? ";" : ",";

  for (let i = 1; i < lines.length; i++) {
    const row = splitRow(lines[i], sep);
    if (row.length < 2) {
      unparsed++;
      continue;
    }
    // Try first 2 cols for date
    let date: string | null = null;
    for (let k = 0; k < Math.min(3, row.length); k++) {
      date = parseFrDate(row[k]) ?? parseIsoDate(row[k]);
      if (date) break;
    }
    if (!date) {
      unparsed++;
      continue;
    }
    // Try last numeric col for amount
    let amount: number | null = null;
    for (let k = row.length - 1; k >= 0; k--) {
      const a =
        sep === ";" ? parseFrAmountCents(row[k]) : parseEnAmountCents(row[k]);
      if (a !== null && a !== 0) {
        amount = a;
        break;
      }
    }
    if (amount === null) {
      unparsed++;
      continue;
    }
    const label = row.slice(1, row.length - 1).join(" ").trim();
    txs.push({ date, label, amountCents: amount });
  }

  return finalise("generic", txs, unparsed);
}

function finalise(
  dialect: CsvDialect,
  transactions: ParsedTransaction[],
  unparsedRows: number,
): CsvParseResult {
  transactions.sort((a, b) => b.date.localeCompare(a.date));

  // Inferred balance = sum of all amounts (only useful as a delta hint)
  const sum = transactions.reduce((s, t) => s + t.amountCents, 0);

  return {
    dialect,
    transactions,
    inferredBalanceCents: sum,
    unparsedRows,
    dateRange:
      transactions.length > 0
        ? {
            from: transactions[transactions.length - 1].date,
            to: transactions[0].date,
          }
        : undefined,
  };
}

export const DIALECT_LABEL: Record<CsvDialect, string> = {
  boursorama: "Boursorama",
  bnp: "BNP Paribas",
  n26: "N26",
  generic: "通用 / 自动识别",
};
