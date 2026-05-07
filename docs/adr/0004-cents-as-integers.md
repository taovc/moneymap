# 0004. 货币用整数 cents 存储

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

财务工具的最低底线是**算账要算对**。JS 的 `Number` 是 64-bit float，对 `0.1 + 0.2 !== 0.3` 这种事有名地不友好。复利 / 税率 / 比例分流叠加几年后，浮点漂移会污染整个投影。

## 候选方案

- **存浮点 EUR**（`amount: 4200.50`）— 简单、调试时肉眼可读。
- **存整数 cents**（`amountCents: 420050`）— 整数运算无漂移、但显示要除 100。
- **`bigint`** — 严格无误差，但 JSON 不能直接序列化（Dexie 也不爱）。
- **decimal.js / dinero.js** — 重，每次加法都要构造对象。

## 决策结果

选定方案：**整数 cents**。

理由：

- 我们能预见的最大数额（亿级 EUR）= 100 亿 cents = `1e10`，`Number.MAX_SAFE_INTEGER ≈ 9e15`，远超够用。
- 加减乘除全是整数运算，JS engine 跑得飞快、无漂移。
- 显示层只在边界做 `cents / 100` 转 `Intl.NumberFormat`，逻辑层从不见浮点。
- 无第三方库依赖。

## 后果

- ✅ 算账无累积误差，复利 / 比例分流 / 税扣都精确。
- ✅ 整数比较 `<` `>` 直接成立，省去 epsilon 比较。
- ⚠️ 命名约定：所有金额字段都必须以 `Cents` 结尾（如 `amountCents`、`balanceCents`、`ceilingCents`）。**违反约定的 PR 必须被打回**——这是 review 的硬规则。
- ⚠️ 表单输入边界：用户在 UI 里输入"42.5"必须显式 `Math.round(eur * 100)`，不能直接 `eur * 100`（`4.25 * 100 = 424.99999...`）。`utils/money.ts` 已封装。
- ⚠️ 百分比仍然是浮点（`annualRate: 0.03`），但只在 engine 内部短暂使用，不存累计值。
- 🔗 相关：[`utils/money.ts`](../../utils/money.ts)（cents ↔ EUR 转换）、[`types/types.ts`](../../types/types.ts)（所有 `*Cents` 字段）、[`utils/projection-engine.ts`](../../utils/projection-engine.ts)（核心运算）。
