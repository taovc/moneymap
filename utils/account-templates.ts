/**
 * Pre-filled account templates — pick one and the type / rate / ceiling
 * are populated automatically. France-focused.
 *
 * Rates and ceilings reflect 2025 regulatory values; they're editable
 * after creation, so drift over time is fine.
 *
 * Visuals: lucide icon + tone token (no emoji). The same icon is reused
 * across the app to keep account types instantly recognisable.
 */
import type { Component } from "vue";
import {
  BadgePercent,
  Bitcoin,
  Briefcase,
  Building2,
  Coins,
  CreditCard,
  FileText,
  Landmark,
  LineChart,
  PiggyBank,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Wallet,
} from "lucide-vue-next";
import type { AccountType } from "~/types/types";

/** UI metadata for an account type — icon + tone for badges/lists. */
export const ACCOUNT_TYPE_META: Record<
  AccountType,
  { label: string; icon: Component; tone: string }
> = {
  CURRENT: {
    label: "Compte courant",
    icon: Wallet,
    tone: "--color-mcs-tone-slate",
  },
  SAVINGS: {
    label: "Épargne",
    icon: PiggyBank,
    tone: "--color-mcs-tone-sky",
  },
  LIVRET_A: {
    label: "Livret A",
    icon: Landmark,
    tone: "--color-mcs-tone-mint",
  },
  LDDS: {
    label: "LDDS",
    icon: Sprout,
    tone: "--color-mcs-tone-mint",
  },
  LEP: {
    label: "LEP",
    icon: BadgePercent,
    tone: "--color-mcs-tone-sand",
  },
  PEA: {
    label: "PEA",
    icon: TrendingUp,
    tone: "--color-mcs-tone-lilac",
  },
  ASSURANCE_VIE: {
    label: "Assurance vie",
    icon: ShieldCheck,
    tone: "--color-mcs-tone-ocean",
  },
  CTO: {
    label: "CTO",
    icon: LineChart,
    tone: "--color-mcs-tone-plum",
  },
  CRYPTO: {
    label: "Crypto",
    icon: Bitcoin,
    tone: "--color-mcs-tone-sand",
  },
  DEBT: {
    label: "Dette",
    icon: FileText,
    tone: "--color-mcs-tone-coral",
  },
  OTHER: {
    label: "Autre",
    icon: Briefcase,
    tone: "--color-mcs-tone-slate",
  },
};

export interface AccountTemplate {
  id: string;
  /** Display label in the picker. */
  label: string;
  description: string;
  type: AccountType;
  /** Annual rate as decimal — 0.03 = 3%. */
  defaultRate: number;
  /** Regulatory ceiling in cents (undefined = no ceiling). */
  defaultCeilingCents?: number;
  /** Default for taxOnInterest. */
  defaultTaxOnInterest?: boolean;
  /** Default tax rate as decimal (only used when taxOnInterest is true). */
  defaultTaxRate?: number;
  flag?: "FR";
}

/** Tax rate presets (as decimal). */
export const TAX_PRESETS: { id: string; label: string; rate: number; hint: string }[] = [
  {
    id: "pfu",
    label: "PFU 30%",
    rate: 0.3,
    hint: "12.8% IR + 17.2% 社保 — 默认 flat tax",
  },
  {
    id: "ps",
    label: "仅社保 17.2%",
    rate: 0.172,
    hint: "PEA ≥5 年 / 部分免 IR 场景",
  },
  {
    id: "av8",
    label: "Assurance vie ≥8 年",
    rate: 0.247,
    hint: "7.5% IR + 17.2% PS（忽略 4600€ 年抵扣）",
  },
];

export const ACCOUNT_TEMPLATES: AccountTemplate[] = [
  {
    id: "current",
    label: "Compte courant",
    description: "活期账户，常用日常支出",
    type: "CURRENT",
    defaultRate: 0,
  },
  {
    id: "livret-a",
    label: "Livret A",
    description: "免税法定储蓄，3% — 上限 22 950 €",
    type: "LIVRET_A",
    defaultRate: 0.03,
    defaultCeilingCents: 2_295_000,
    defaultTaxOnInterest: false,
    flag: "FR",
  },
  {
    id: "ldds",
    label: "LDDS",
    description: "Développement durable，3% — 上限 12 000 €",
    type: "LDDS",
    defaultRate: 0.03,
    defaultCeilingCents: 1_200_000,
    defaultTaxOnInterest: false,
    flag: "FR",
  },
  {
    id: "lep",
    label: "LEP",
    description: "Épargne populaire，5% — 上限 10 000 €（需收入条件）",
    type: "LEP",
    defaultRate: 0.05,
    defaultCeilingCents: 1_000_000,
    defaultTaxOnInterest: false,
    flag: "FR",
  },
  {
    id: "pea",
    label: "PEA",
    description: "欧股优惠，5 年后免 IR（仍 17.2% PS） — 上限 150 000 €",
    type: "PEA",
    defaultRate: 0.06,
    defaultCeilingCents: 15_000_000,
    defaultTaxOnInterest: true,
    defaultTaxRate: 0.172,
    flag: "FR",
  },
  {
    id: "cto",
    label: "CTO",
    description: "Compte-titres ordinaire，PFU 30% 计税",
    type: "CTO",
    defaultRate: 0.06,
    defaultTaxOnInterest: true,
    defaultTaxRate: 0.3,
    flag: "FR",
  },
  {
    id: "assurance-vie",
    label: "Assurance vie",
    description: "长期持有税收优惠（≥8 年默认 24.7%）",
    type: "ASSURANCE_VIE",
    defaultRate: 0.025,
    defaultTaxOnInterest: true,
    defaultTaxRate: 0.247,
    flag: "FR",
  },
  {
    id: "savings",
    label: "Épargne",
    description: "普通储蓄账户（非法定，PFU 30%）",
    type: "SAVINGS",
    defaultRate: 0.005,
    defaultTaxOnInterest: true,
    defaultTaxRate: 0.3,
  },
  {
    id: "crypto",
    label: "Crypto",
    description: "加密货币持仓（变现时 PFU 30%）",
    type: "CRYPTO",
    defaultRate: 0,
    defaultTaxOnInterest: true,
    defaultTaxRate: 0.3,
  },
  {
    id: "debt",
    label: "Dette / 房贷",
    description: "负债：余额填负数、利率填正数。每月按余额计息，欠款越多利息越多",
    type: "DEBT",
    defaultRate: 0,
    defaultTaxOnInterest: false,
  },
  {
    id: "other",
    label: "Autre",
    description: "自定义账户类型",
    type: "OTHER",
    defaultRate: 0,
  },
];

export function findAccountTemplate(
  id: string,
): AccountTemplate | undefined {
  return ACCOUNT_TEMPLATES.find((t) => t.id === id);
}

/**
 * Bank presets — tone refers to the card face color, monogram is shown
 * top-right on the card and as the avatar in lists. No emoji.
 */
export interface BankPreset {
  id: string;
  name: string;
  monogram: string;
  tone: string;
}

export const BANK_PRESETS: BankPreset[] = [
  { id: "bnp", name: "BNP Paribas", monogram: "BNP", tone: "--color-mcs-tone-pine" },
  { id: "boursorama", name: "Boursorama", monogram: "BRS", tone: "--color-mcs-tone-coral" },
  { id: "credit-agricole", name: "Crédit Agricole", monogram: "CA", tone: "--color-mcs-tone-mint" },
  { id: "societe-generale", name: "Société Générale", monogram: "SG", tone: "--color-mcs-tone-onyx" },
  { id: "lcl", name: "LCL", monogram: "LCL", tone: "--color-mcs-tone-ocean" },
  { id: "revolut", name: "Revolut", monogram: "RVT", tone: "--color-mcs-tone-onyx" },
  { id: "n26", name: "N26", monogram: "N26", tone: "--color-mcs-tone-graphite" },
  { id: "qonto", name: "Qonto", monogram: "QTO", tone: "--color-mcs-tone-lilac" },
  { id: "fortuneo", name: "Fortuneo", monogram: "FTN", tone: "--color-mcs-tone-sand" },
  { id: "wise", name: "Wise", monogram: "WSE", tone: "--color-mcs-tone-mint" },
];

/**
 * Card face palette — Revolut Original / metal-card inspired.
 * Each entry is a swatch: a tone variable + a display name.
 */
export const CARD_TONES: { name: string; var: string; isLight?: boolean }[] = [
  { name: "Onyx", var: "--color-mcs-tone-onyx" },
  { name: "Graphite", var: "--color-mcs-tone-graphite" },
  { name: "Slate", var: "--color-mcs-tone-slate" },
  { name: "Pearl", var: "--color-mcs-tone-pearl", isLight: true },
  { name: "Snow", var: "--color-mcs-tone-snow", isLight: true },
  { name: "Mint", var: "--color-mcs-tone-mint", isLight: true },
  { name: "Sky", var: "--color-mcs-tone-sky", isLight: true },
  { name: "Lilac", var: "--color-mcs-tone-lilac", isLight: true },
  { name: "Sand", var: "--color-mcs-tone-sand", isLight: true },
  { name: "Coral", var: "--color-mcs-tone-coral" },
  { name: "Ocean", var: "--color-mcs-tone-ocean" },
  { name: "Pine", var: "--color-mcs-tone-pine" },
  { name: "Plum", var: "--color-mcs-tone-plum" },
];

/** Generate a 2-3 letter monogram from a card name. */
export function autoMonogram(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "··";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return cleaned.slice(0, 3).toUpperCase();
  }
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** Heuristic: is this tone "light" → use dark text on the card. */
export function isLightTone(toneVar: string): boolean {
  return CARD_TONES.find((t) => t.var === toneVar)?.isLight === true;
}
