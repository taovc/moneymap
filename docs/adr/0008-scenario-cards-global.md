# 0008. Scenario 隔离 = 仅差 workflow，cards/accounts 全局

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

"场景对比"是产品核心能力之一：用户想知道"如果我每月多存 500 € 进 Livret A，5 年后差多少？"。最初设计上我们引入了"完全独立沙盒"概念——每个 scenario 可以有自己的卡 / 账户，互不可见。

实际产品验证后发现这造成两类难修的混乱：

- 用户期望的对比语义是「**同样起点、不同未来**」——两条曲线必须**起始资本一样**才有意义。独立沙盒让起始资本随便不同，对比图直接显示 `0 €` 或荒诞负数（[TROUBLESHOOTING.md §1](../TROUBLESHOOTING.md) 详细记录了 3 次反复）。
- 维护成本：要在每个新建场景里复刻一份卡 / 账户，新手对此完全无感知，结果一通配置后发现"为什么我这个沙盒里没账户"。

## 候选方案

- **A. 完全独立沙盒**（v3 schema 早期方向）— cards/accounts 按 `scenarioId` 过滤。
- **B. 全局 cards/accounts，仅 workflow / transaction / goal 按 scenario 隔离** — "起点一样、未来不同"。
- **C. 混合：默认全局，标记成"isolated"的场景才隔离** — 灵活但概念再 + 1。

## 决策结果

选定方案：**B. 全局 cards/accounts**。

理由：

- 与用户对"对比"的心智模型一致：拿同样起步资本跑两条 workflow 链。
- 删除一个用户压根不需要的概念维度（"完全独立沙盒"），降低 [PRODUCT.md §6](../PRODUCT.md) 提到的"概念过多"症结。
- Schema 不需要破坏性迁移——`Card.scenarioId` / `Account.scenarioId` 字段保留但 UI 不读，作未来扩展接口。

## 后果

- ✅ 对比页不再出现荒谬的负数 / 零值。
- ✅ 新场景克隆出来立刻可玩——已有所有卡 / 账户，只需要改 workflow。
- ✅ Schema 不动（保留 v3 索引），未来若改主意可以激活。
- ⚠️ **`scenarioId` 字段在数据里仍然写入**（`useCards.create` 等会顺手填）但 `useAccounts.refresh()` / `useCards.refresh()` 完全忽略这个字段做过滤。新人会误以为"这个字段决定可见性"——所以本 ADR 与 [TROUBLESHOOTING.md §1](../TROUBLESHOOTING.md) 都明确说"不要按字面意思接线"。
- ⚠️ **不能完全实现"隐私沙盒"场景**（用户可能想模拟"假装我中了彩票"而不让真实账本受影响）——这条产品需求被牺牲。如果将来重新优先它，写新 ADR 推翻并启用 isolation 字段。
- 🔗 相关：[`composables/useAccounts.ts`](../../composables/useAccounts.ts)、[`composables/useCards.ts`](../../composables/useCards.ts)、[`composables/useScenario.ts`](../../composables/useScenario.ts)、[`composables/useProjectionCompare.ts`](../../composables/useProjectionCompare.ts)、[`utils/db.ts`](../../utils/db.ts) v3 schema、[TROUBLESHOOTING.md §1](../TROUBLESHOOTING.md)。
