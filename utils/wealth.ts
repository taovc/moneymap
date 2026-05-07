/**
 * Wealth-mode helpers — single source of truth for "what does 总资产 mean".
 */
import type { Account, WealthMode } from "~/types/types";

/** Whether an account contributes to the total in the given mode. */
export function isAssetAccount(account: Account, mode: WealthMode): boolean {
  // Mirror（预留资金）账户的余额是"心理分类"，物理资金已计在主账户里——
  // 永远不算入总资产，与 mode 无关。
  if (account.mirrorOfAccountId) return false;
  if (mode === "total") return true;
  // cashflow mode: exclude liabilities
  return account.type !== "DEBT";
}

/**
 * Sum balances filtered by mode. Pass the balance map directly so this
 * works against both real accounts and simulated snapshots.
 */
export function totalByMode(
  balances: Record<string, number>,
  accounts: Account[],
  mode: WealthMode,
): number {
  let total = 0;
  for (const acc of accounts) {
    if (!isAssetAccount(acc, mode)) continue;
    total += balances[acc.id] ?? 0;
  }
  return total;
}

/** Build a series from snapshots, filtering by mode each step. */
export function totalSeriesByMode(
  snapshots: { balances: Record<string, number> }[],
  accounts: Account[],
  mode: WealthMode,
): number[] {
  return snapshots.map((s) => totalByMode(s.balances, accounts, mode));
}

export const MODE_LABEL: Record<WealthMode, string> = {
  cashflow: "现金流",
  total: "总资产",
};

export const MODE_HINT: Record<WealthMode, string> = {
  cashflow: "不含贷款",
  total: "含贷款",
};
