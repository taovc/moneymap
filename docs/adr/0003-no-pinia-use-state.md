# 0003. 无 Pinia——前端状态走 `useState()`

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

Nuxt 4 自带 `useState()`：跨组件共享的 SSR 安全响应式数据。本项目跑在浏览器、且大部分"全局状态"其实是**少量单例**（活动场景 id、用户偏好、wealthMode），加 Pinia 看起来很重。

## 候选方案

- **Pinia** — Vue 3 事实标准 store，devtools 友好。
- **`useState()` + 模块 composable** — Nuxt 原生，SSR 安全。
- **VueUse 的 `createGlobalState`** — 单纯封装 ref，可控但要自己搓订阅模型。

## 决策结果

选定方案：**`useState()` + 模块 composable**。

理由：

- 本项目"全局状态"只有 `activeScenarioId`、`darkMode`、`wealthMode`、`schemaVersion` 几个；其它都是 feature-local（账户列表、workflow 列表、投影结果），适合放在模块自己的 composable 里。
- `useState()` SSR 安全的代价是 0，而 Pinia 还要自己处理 hydration。
- 少一个依赖，新人少学一个东西——本项目的核心难点已经在 domain 模型（11 种账户、4 种 schedule、税法）上了，再加抽象层得不偿失。

## 后果

- ✅ 包体积更小，少一份 hydration。
- ✅ 模块 composable 与 feature 同居在 `composables/` 或 `modules/<feat>/composables/`，符合 Nuxt 习惯。
- ⚠️ **没有 store dashboard**。要看全局状态只能开 Vue Devtools 翻 composable 内部。
- ⚠️ **共享 state 靠约定**：`useState("mcs:<feature>:<sub>")` 命名空间必须严格遵守，否则两个 composable 用同一个 key 会串数据（见 [TROUBLESHOOTING.md §8](../TROUBLESHOOTING.md)）。
- 🔗 相关：所有 `composables/*.ts`、所有 `modules/*/composables/`。
