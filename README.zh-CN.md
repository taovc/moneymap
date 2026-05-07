# moneymap

> 纯本地的个人财务沙盘——管多卡多账户的财富、定义周期资金流、做未来 N 年的 what-if 推演。法国本地化：Livret A / LDDS / LEP / PEA / Assurance vie 全套账户模板内置。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Nuxt](https://img.shields.io/badge/Nuxt-4.x-00DC82?logo=nuxt.js)](https://nuxt.com/)
[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js)](https://vuejs.org/)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa)](https://web.dev/learn/pwa/)
[![Local-first](https://img.shields.io/badge/Local--first-IndexedDB-blue)](https://www.inkandswitch.com/local-first/)

[English](./README.md) · 简体中文

> **免费体验 → [moneymap.tzstudio.cloud](https://moneymap.tzstudio.cloud)** —— 无需注册，全程在你的浏览器里跑。

---

## moneymap 是什么？

一个纯前端 SPA。让你建模自己的财务并把它推到未来几年——不连银行、不要账号、不向任何服务器发数据。所有数据都在你浏览器的 IndexedDB 里。

**目标用户**是法国多账户高税环境的人——上班族（钱分散在各种监管账户里）、自由职业者（URSSAF / TVA 缓冲池要管）、双币种的旅居者。但建模引擎是通用的，任何现金流都能套。

### 你能做什么

- **建模账户**：卡（银行）→ 子账户（Livret A、LDDS、PEA、Assurance vie、活期、债务），每个子账户有独立的利率、上限、税率（PFU 30% 等）。
- **定义周期资金流**（workflows）：「收入的 20% → Livret A 每月」「URSSAF 每季度 25 号扣款」「房租 → 1 号自动扣」。固定金额或百分比，月 / 季 / 年 / 自定义日期 / 由其它流触发。
- **未来推演**：选择时间窗（1 / 3 / 5 / 10 年），看每个账户和总览的月度余额曲线，目标参考线叠加。
- **场景对比**：克隆当前状态，改 workflow（「提前还贷会怎样？」「转 PEA 会怎样？」），两条曲线同图对比。
- **步进模拟**：按月回放，可暂停、修改、回退。
- **洞察**：现金流 Sankey、月度柱、占比甜甜圈、自动洞察（监管账户已满 / 闲置缓冲 / 异常波动）。
- **导出**：精排版 Markdown 报告。可丢给理财顾问，也可丢给 ChatGPT / Claude 让它优化（内置一段调好的提示词，把 YAML 粘回来即可应用建议）。

### 它故意不做的事

- ❌ **永不连你的银行账户。** 不接 DSP2，不接 Bridge / Plaid。余额你自己填，你掌控。（[ADR-0001](docs/adr/0001-pure-local-no-backend.md)）
- ❌ **无后端、无账号、无云端同步。** 备份 = 导 JSON，存哪都行。
- ❌ **无埋点、无错误上报。** 零出站请求。CSP 锁到 `default-src 'self'` 也能跑。
- ❌ **不内置 LLM 密钥。** AI 优化走复制粘贴外部闭环（[ADR-0006](docs/adr/0006-ai-external-loop.md)），用你自己的 ChatGPT / Claude tab。

---

## 快速开始

```bash
git clone https://github.com/taovc/moneymap.git
cd moneymap
pnpm install
pnpm dev   # http://localhost:3000
```

需要 Node 20+ 与 pnpm 10+。

### 构建生产版

```bash
pnpm generate            # 静态站点 → .output/public/
# 或
pnpm build               # Node SSR → .output/server/
```

`generate` 出来就是普通静态文件夹。Vercel / Netlify / GitHub Pages / Cloudflare Pages / 任何 CDN 都能扔——无环境变量、无 runtime config、无后端。

---

## 技术栈

| 层           | 选择                                                          | 理由                                                                |
| ------------ | ------------------------------------------------------------- | ------------------------------------------------------------------- |
| 框架         | Nuxt 4 + Vue 3.5 + TypeScript                                 | 文件路由、SSG、PWA 一站搞定                                         |
| UI           | Tailwind 4 + PrimeVue 4.5（unstyled）+ Volt                   | PrimeVue 拿行为，design token 自己掌视觉                            |
| 状态         | Nuxt `useState()` + composable                                | 不用 Pinia（[ADR-0003](docs/adr/0003-no-pinia-use-state.md)）       |
| 持久层       | Dexie 4（IndexedDB）                                          | 纯本地（[ADR-0001](docs/adr/0001-pure-local-no-backend.md)）        |
| PWA          | `@vite-pwa/nuxt` + Workbox                                    | 离线可用、可安装                                                    |
| i18n         | `@nuxtjs/i18n`（en / zh / fr）                                | 默认英文，首访按浏览器语言判断                                      |
| YAML         | `js-yaml`                                                     | AI 闭环往返（[ADR-0007](docs/adr/0007-yaml-roundtrip-id-preservation.md)） |
| 货币精度     | 整数 cents，永不用浮点                                         | （[ADR-0004](docs/adr/0004-cents-as-integers.md)）                  |

---

## 文档

- 📐 [**ARCHITECTURE.md**](docs/ARCHITECTURE.md) — 模块图、投影引擎、scenario 隔离
- 🧭 [**PRODUCT.md**](docs/PRODUCT.md) — 产品定位与目标用户
- 🛠️ [**TROUBLESHOOTING.md**](docs/TROUBLESHOOTING.md) — 只想踩一次的坑
- 📜 [**ADR**](docs/adr/README.md) — 重大技术决策与被拒绝的备选
- ⚙️ [**operations/deployment.md**](docs/operations/deployment.md) — 静态产物部署

### 教程

- [教程 1 — 第一个场景](docs/tutorials/01-getting-started.md)
- [教程 2 — Workflow（周期资金流）详解](docs/tutorials/02-workflows.md)
- [教程 3 — 多场景对比](docs/tutorials/03-compare-scenarios.md)
- [教程 4 — ChatGPT / Claude 闭环优化](docs/tutorials/04-ai-loop.md)
- [教程 5 — 自部署](docs/tutorials/05-self-host.md)

---

## 隐私与安全

- 一切都在浏览器里跑。除了首次加载和 PWA SW 同源缓存请求外，应用不发任何网络请求。
- 整个 bundle 是静态的。没有任何服务器持有你的数据。
- 备份 = `设置 → 导出 JSON`。恢复 = `设置 → 导入 JSON`。
- 推荐 CSP：`default-src 'self'`。详见 [docs/operations/deployment.md](docs/operations/deployment.md#csp-建议)。
- 没有错误上报、没有埋点、没有第三方脚本。如果想加 Sentry 之类，是一个需要充分论证的决定（[docs/integrations/README.md](docs/integrations/README.md)）。

---

## 贡献

欢迎 issue / PR。提 PR 前请：

1. 浏览一下 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) 和相关 ADR。
2. 涉及投影引擎、持久层 schema、AI 提示词契约的改动先开 issue 讨论——这些是承重墙。
3. 推之前跑 `pnpm typecheck`。
4. PR 单一职责：一个功能或一个修复。

新的架构决定（如引入新依赖、改持久化方式），请复制 [docs/adr/template.md](docs/adr/template.md) 和代码一起提。

---

## 许可

MIT — 详见 [LICENSE](./LICENSE)。

Livret A / LDDS / PEA 等账户模板里的费率、上限、税率，是上次发版时的法国公开监管参数。**这不是理财建议**，可能已过期，真要做决策请去 Service Public / URSSAF / 你银行的官方渠道核对。
