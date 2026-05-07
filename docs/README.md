# moneymap Docs

本目录是 moneymap 的工程文档。**产品故事**在 [`PRODUCT.md`](PRODUCT.md)；**技术地图**在 [`ARCHITECTURE.md`](ARCHITECTURE.md)；**已知陷阱**在 [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md)。

> 这是一个**纯前端**项目：Nuxt 4 + IndexedDB（Dexie）+ PWA。没有后端、没有云同步、没有账号体系。所有"集成"都发生在浏览器里或通过用户的复制粘贴动作完成。

## 新会话进来读什么

1. 根目录 [`README.md`](../README.md) — 30 秒速览。
2. 这个文件 — 找到目标文档。
3. **打开代码确认现状**。文档说的不一定还是真的；如果对不上，请在你的改动里顺手修文档。

## 目录布局

```
docs/
├── README.md                ← 本文件（索引）
├── PRODUCT.md               ← 产品故事 / 价值定位 / 用户画像 / 路线图
├── ARCHITECTURE.md          ← 栈概览、模块图、引擎流程
├── TROUBLESHOOTING.md       ← 已踩过的坑与修复
├── tutorials/               ← 上手教程（getting-started / workflows / compare / ai-loop / self-host）
│   ├── README.md
│   └── 01…05…
├── adr/                     ← 架构决策记录（MADR 3.0）
│   ├── README.md
│   ├── template.md
│   └── 0001…0008…
├── business/                ← 跨模块业务规则（刻意几乎为空）
│   └── README.md
├── integrations/            ← "外部"接触点：IndexedDB / PWA / AI 外部闭环
│   ├── README.md
│   ├── indexeddb.md
│   ├── pwa.md
│   └── ai-loop.md
└── operations/
    └── deployment.md
```

## 按任务找入口

| 你正要…                                           | 先看这里                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------- |
| 第一次跑起来 / 上手                              | [tutorials/README.md](tutorials/README.md)                            |
| 想了解产品定位 / 用户 / 路线图                    | [PRODUCT.md](PRODUCT.md)                                              |
| 做架构选择 / 评估替代方案                         | [adr/README.md](adr/README.md) 与最新已 accepted 的 ADR               |
| 改 schema / Dexie / 迁移                          | [integrations/indexeddb.md](integrations/indexeddb.md) + ADR-0002     |
| 写新模块、不知道东西放哪儿                        | [ARCHITECTURE.md](ARCHITECTURE.md) 第 3 节                            |
| 排查诡异的 bug（黑屏、Reactive 报错、N×re-run…） | [TROUBLESHOOTING.md](TROUBLESHOOTING.md)                              |
| 搞 AI 优化提示词 / YAML 往返                     | [integrations/ai-loop.md](integrations/ai-loop.md) + ADR-0006/0007    |
| 改 PWA / 离线行为                                 | [integrations/pwa.md](integrations/pwa.md)                            |
| 部署到 Vercel / 静态托管                          | [operations/deployment.md](operations/deployment.md)                  |
| 给某个组件挑 PrimeVue 包装                        | `volt/` 目录 + ADR-0005                                               |

## 分层信任模型

文档会撒谎，代码不会。我们按权威性排序：

1. **第一层（永远信）** — TypeScript 类型、`types/types.ts`、`utils/projection-engine.ts` 的纯函数实现、`utils/db.ts` 的 schema。这些不能漂移，漂了 build 就挂。
2. **第二层（解释为何）** — ADR、模块旁的小 README。读这些理解动机；动手前再去对一遍第一层。
3. **第三层（路标）** — 本索引。只是指针。

第二层和第一层冲突时，**在同一个 PR 里把第二层修对**。

## 文档怎么演化

- 做了一个非平凡的架构选择 → 加 ADR（用 [`adr/template.md`](adr/template.md)）。
- 又踩了一个 30 分钟以上的坑 → 追加到 [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md)。
- 改了一个模块 → 顺手更新对应的 ADR / module README（如果有）。
- 跨 ≥ 3 个模块的业务规则 → 才考虑放进 [`business/`](business/)；否则放在该模块自己的 README 里。

我们**不**搞集中式编号规则表（"R-WF-001"、"R-CR-014" 那种）。理由见 [`business/README.md`](business/README.md)。
