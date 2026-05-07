# Architecture

moneymap 的技术地图。每节里**为什么这样选**追到对应 ADR；**怎么和外部世界打交道**追到 [`integrations/`](integrations/)。

## 1. 项目布局

```
moneymap/
├── pages/             文件路由：index / cards / flows / projection / simulator
│                       / insights / export / settings / logos
├── layouts/           default 布局（顶部 + 侧边 + 底部移动 nav）
├── modules/           按 feature 拆分的子模块（每个含 components/）
├── composables/       useState() 风格的应用级状态（参见 ADR-0003）
├── utils/             纯函数工具：engine / yaml / db / templates / insights
├── types/types.ts     单一 domain 类型源（cents 整型、ISO 字符串）
├── volt/              PrimeVue 4.5 unstyled 自定义包装层（`npx volt-vue`）
├── assets/css/        Tailwind 4 token 与 luxury class
├── i18n/locales/      zh / en / fr 三语词典
├── plugins/           PrimeVue 安装、PWA 安装提示
├── public/            favicon / pwa-icons / static
└── docs/              本目录
```

没有 `back/`、没有 `e2e/`、没有 `migration/`。这是一份**纯前端单体**——全部跑在浏览器里。Dexie 充当本地 ORM，Workbox 让它能离线工作（[ADR-0001](adr/0001-pure-local-no-backend.md)）。

## 2. 技术栈

| 层               | 选择                                                               | 备注                                                                              |
| ---------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| 框架             | Nuxt 4 + Vue 3.5 + TypeScript                                      | `compatibilityDate: 2025-07-01`                                                    |
| UI               | TailwindCSS 4 + PrimeVue 4.5 (unstyled) via Volt                   | Volt 包装层避免直接绑死 PrimeVue style ([ADR-0005](adr/0005-volt-wrappers.md))     |
| 状态             | Nuxt `useState()` + 模块 composable                                | 不用 Pinia ([ADR-0003](adr/0003-no-pinia-use-state.md))                            |
| 持久层           | Dexie 4 (IndexedDB)                                                | 纯本地，schema v3 ([integrations/indexeddb.md](integrations/indexeddb.md))        |
| PWA              | `@vite-pwa/nuxt` + Workbox                                          | autoUpdate，离线可用 ([integrations/pwa.md](integrations/pwa.md))                 |
| 国际化           | `@nuxtjs/i18n` no_prefix                                           | 默认中文，懒加载                                                                  |
| 图表             | 自己 SVG 渲染 + `d3-sankey`                                          | 无 chart.js / echarts 这种重依赖                                                  |
| 日期             | `date-fns` 4                                                        | 全部存 ISO 字符串，运算前 parseISO                                                |
| YAML             | `js-yaml` 4                                                         | AI 外部闭环往返 ([ADR-0007](adr/0007-yaml-roundtrip-id-preservation.md))          |
| 货币精度         | 整数 cents                                                          | 不存浮点 ([ADR-0004](adr/0004-cents-as-integers.md))                              |

## 3. 模块图

`modules/` 下每个目录代表一个功能 vertical。组件、子组件、模块内常量都在这里；它们消费 `composables/` 与 `utils/` 暴露的能力。

| 模块            | 进入页                | 关键能力                                                       |
| --------------- | --------------------- | -------------------------------------------------------------- |
| `accounts`      | `/cards`              | 卡 / 子账户 CRUD、模板、归档                                   |
| `flows`         | `/flows`              | 一次性交易管理、tag 编辑                                       |
| `workflows`     | 内嵌在多页            | 周期 / 触发链 workflow 表单与列表                              |
| `transactions`  | 内嵌在 `/flows`       | 交易行项 / 批量操作                                            |
| `tags`          | 内嵌                  | tag 管理弹窗                                                   |
| `scenarios`     | 顶部下拉              | 场景切换、克隆、独立沙盒                                       |
| `projection`    | `/projection`         | LineChart + 多场景对比 + Goal 参考线                            |
| `simulator`     | `/simulator`          | 步进式月度沙盘（暂停 / 修改 / 回退）                            |
| `insights`      | `/insights`           | Sankey、Donut、月趋势、自动洞察                                |
| `export`        | `/export`             | Markdown 导出 + AI 优化外部闭环 + YAML import                  |
| `profile`       | `/settings`           | 法国身份 + freeNote 给 AI                                      |
| `onboarding`    | 首次访问              | 三模板：留学生 / 雇员 / 自由职业                                |
| `settings`      | `/settings`           | 备份恢复、wealthMode、locale                                   |
| `site`          | layout                | 顶部 / 侧边 / 移动 nav、logo、安装横幅                          |
| `ui`            | 通用                  | 卡片、章节标题、空态等微件                                      |

## 4. 引擎与领域核心

### 4.1 类型源（[`types/types.ts`](../types/types.ts)）

只有一个文件。所有 domain 概念都在这里定义、互相引用：

```
Card → Account (1:N) ── 余额快照、利率、上限、税
Scenario ─┬── Transaction (1:N)  一次性交易
          ├── Workflow (1:N)     周期 / 触发链
          └── Goal (1:N)         目标线
UserProfile  应用级单例（id="main"）
AppState     应用级单例（活动场景、wealthMode、schemaVersion）
```

约定：

- **货币**：所有金额字段命名 `*Cents`，整数。`utils/money.ts` 转显示。
- **日期**：ISO `YYYY-MM-DD`（含时间则完整 ISO）。`date-fns` 处理。
- **schema 演进**：`utils/db.ts` 用 Dexie 的 `version().stores()` 链管理（v1 → v2 加 goals → v3 给 cards/accounts 加 scenarioId 索引）。详见 [integrations/indexeddb.md](integrations/indexeddb.md)。

### 4.2 Workflow 引擎（[`utils/workflow-engine.ts`](../utils/workflow-engine.ts)）

把 Workflow 列表展开成"接下来 N 个月每一笔具体事件"。处理 4 种 schedule（MONTHLY / QUARTERLY / YEARLY / CUSTOM_DATES / TRIGGERED_BY）+ 2 种 amount（FIXED / PERCENT，PERCENT 又分 TRIGGER_AMOUNT / SOURCE_BALANCE）+ volatility / probability（蒙特卡洛预备字段，目前以 deterministic seed 跑）。

### 4.3 Projection 引擎（[`utils/projection-engine.ts`](../utils/projection-engine.ts)）

纯函数 `runProjection({ accounts, workflows, transactions, horizonMonths, rng })` → 月级 snapshot 数组。每月：

```
1. 列出本月所有事件（Transaction in-month + Workflow 展开）
2. 按日期排序，逐笔应用（含 redirectAfterCleared 重定向、ceiling 截断、debt 清零）
3. 月末按 balance × annualRate/12 算利息（debt 也走同公式 → 自动加深）
4. 净息按账户 taxOnInterest / taxRate 扣税（PFU 30% 等）
5. 输出 snapshot，进入下个月
```

是 `simulator` 的 `stepMonth()` 与 `projection`、`/export` 数据源的共同实现。

### 4.4 Scenario 隔离（重要！）

**当前形态**：cards/accounts 全局；workflows + transactions + goals 按 `scenarioId` 隔离。

历史上 v3 schema 给 cards/accounts 加了 `scenarioId` 字段以做"完全独立沙盒"，但实际产品验证后回滚成"全局"，因为用户期望的对比语义是**"同样起点、不同未来"**。详见 [TROUBLESHOOTING.md §1](TROUBLESHOOTING.md)。`scenarioId` 字段保留但 UI 不再用它做过滤。

### 4.5 状态层（[`composables/`](../composables/)）

每个 composable 都是 Nuxt `useState(<key>)` 包装：跨组件共享同一份响应式数据，SSR 安全。约定：

- `refresh()` — 从 Dexie 读全表，覆盖到 `useState`。
- `create / update / remove` — 写 Dexie，**默认**调 `refresh()` 收尾。
- 批量写入路径（reconcile、life-event 应用、YAML 应用）用 `{ skipRefresh: true }` 选项跳过 N 次重读，最后手动调一次。详见 [TROUBLESHOOTING.md §3](TROUBLESHOOTING.md)。

不用 Pinia。理由见 [ADR-0003](adr/0003-no-pinia-use-state.md)。

## 5. 渲染与请求流

```
浏览器加载 SPA
    ↓
Nuxt boot → plugins/primevue.client.ts 注册 PrimeVue
    ↓
layouts/default.vue 顶部 / 侧边 / 移动 nav
    ↓
进入路由（pages/*.vue）
    ↓
该页面 setup() 调若干 useXxx() composable
    ↓
首次 useXxx().refresh() 触发 Dexie 读
    ↓
组件订阅 useState 响应式 → 渲染
    ↓
用户操作 → composable 写 Dexie → refresh → UI 重渲
```

**没有任何网络请求出 dev/prod 环境**（除了 Vite HMR 和 PWA 缓存清单的获取）。CSP 上能锁到 `default-src 'self'`。

## 6. AI 外部闭环

唯一的"AI 集成"是**用户主动复制粘贴**，不内置 token / API：

```
当前场景 ── serializeScenarioYaml ──→ buildOptimisePrompt(yaml, {question})
                                                   │
                                       用户复制 → ChatGPT/Claude
                                                   │
                                       AI 返回新 YAML + 文本说明
                                                   │
            parseScenarioYaml(text) ←── 用户粘贴回 import 弹窗
                                                   │
                                       diff / Sankey / Curve 三 tab 预览
                                                   │
                                       用户确认 → 应用到当前 scenario
```

为什么这样设计：[ADR-0006](adr/0006-ai-external-loop.md)。
YAML schema 的 id 保留契约：[ADR-0007](adr/0007-yaml-roundtrip-id-preservation.md)。
全套提示词与解析规则：[integrations/ai-loop.md](integrations/ai-loop.md)。

## 7. 部署

只有 frontend，构建输出可直接静态托管。

- **首选**：`pnpm generate` 出静态站点 → Vercel / Netlify / 任何 CDN。
- **PWA**：Workbox 写出 `sw.js`，autoUpdate 模式。安装横幅由 `modules/site/components/InstallBanner.vue` 控制。
- **没有 build-time secret**。`runtimeConfig` 全为空，因此一份产物可以刷到任何环境。

详见 [`operations/deployment.md`](operations/deployment.md)。

## 8. 业务规则放哪儿？

按"靠近代码"的优先级：

1. **代码本身** —— 类型 / 纯函数 engine / 测试断言。
2. **模块内** —— 模块自己的 README 或同名 `*.md`（目前还没必要单独建）。
3. **跨模块** —— 仅当 ≥ 3 个模块都得遵守时，写到 [`business/`](business/)。
4. **ADR** —— 写"为什么这样选"，不是"日常这样做"。

我们刻意不搞集中规则表。理由见 [`business/README.md`](business/README.md)。
