# 0005. PrimeVue 用 unstyled + Volt 包装层

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

我们要 PrimeVue 提供的**复杂行为**（DataTable、Select 的 keyboard nav、DatePicker 的本地化、Drawer 的 a11y 焦点陷阱）但**不要它的预制 theme**——本项目用 Tailwind 4 的 `@theme {}` 块自己管 design token（深色背景 + 高对比 + luxury class），与 PrimeVue 的 Aura/Lara/Material 任何一个都对不上。

## 候选方案

- **PrimeVue + 预设 theme**（Aura / Lara…）— 开箱即用，但和我们的视觉系统冲突。
- **PrimeVue unstyled + 手写 pass-through (PT) 配置** — 灵活但每个组件都要手搓 pt。
- **PrimeVue unstyled + Volt 包装层**（`npx volt-vue add <Name>`）— Volt 是 PrimeVue 官方的"零基础包装样板"，每个组件给你一个空白 .vue 文件，里面用 `<script setup>` 包裹原生 PrimeVue 组件 + 暴露 `:pt` 与 Tailwind class。
- **换组件库**（Radix Vue / Reka UI）— 重写工作量极大。

## 决策结果

选定方案：**PrimeVue unstyled + Volt 包装层**。

理由：

- Volt 提供"空白起点"——拿到 `volt/Select.vue` 后，只用调几句 Tailwind class 就和我们的视觉系统对齐。
- Pass-through 接口稳定（PrimeVue 4 的承诺），未来升级 4.x 不会破坏 Volt 包装。
- 把组件级 prop / slot 暴露在我们自己的 Vue 文件里，所有"prop 改了什么"都在 git diff 里看得见，比直接绑死 PrimeVue 内部 API 健康。
- 不引入第二个组件库——`lucide-vue-next` 提供图标，PrimeVue 提供行为，Tailwind 提供样式，三层职责清晰。

## 后果

- ✅ 视觉完全自主，深色 luxury 风格能贯穿所有组件。
- ✅ 升级 PrimeVue 主版本时只要重新跑 `npx volt-vue add <Name>` 拿新模板，对比一下 diff 就能升级——不用整页重写。
- ⚠️ **每个组件第一次用都要 `npx volt-vue add`**，比直接 `<Select>` 多一步——但这是一次性成本。
- ⚠️ **不要直接拷其它项目里的旧 Volt 文件**——它们对应的 PrimeVue 版本可能不一样，prop 接口已动过。永远用官方 CLI 拉最新的。见 [TROUBLESHOOTING.md §10](../TROUBLESHOOTING.md)。
- 🔗 相关：[`volt/`](../../volt/)（所有包装组件）、[`assets/css/main.css`](../../assets/css/main.css)（design token / luxury class）、[`plugins/primevue.client.ts`](../../plugins/primevue.client.ts)（unstyled 注册）。
