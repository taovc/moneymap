# AI 外部闭环

为什么这样设计：[ADR-0006](../adr/0006-ai-external-loop.md)。
id 保留契约：[ADR-0007](../adr/0007-yaml-roundtrip-id-preservation.md)。

## 完整流程

```
┌──────────────────────────────────────────────────────────────────────┐
│ 1. /export 页                                                          │
│    ── 用户输入"想问 AI 什么"（自由文本，可空）                         │
│    ── 用户点"复制 AI 优化提示词"                                       │
│         buildOptimisePrompt(yaml, { question })                        │
│         → navigator.clipboard.writeText(...)                           │
└────────────┬─────────────────────────────────────────────────────────┘
             ▼
┌──────────────────────────────────────────────────────────────────────┐
│ 2. 用户在自己的 ChatGPT / Claude 粘贴                                  │
│    AI 按提示词的三段式输出：                                           │
│      ① ```yaml ... ``` 完整新版 YAML                                   │
│      ② 策略说明（300–600 字）                                          │
│      ③ 操作清单（emoji + 加粗动作 + 数字）                             │
└────────────┬─────────────────────────────────────────────────────────┘
             ▼
┌──────────────────────────────────────────────────────────────────────┐
│ 3. 用户复制 AI 输出（整段或仅 YAML 都可以） → 回 /export 点"粘贴 AI 回复"│
│    ── WorkflowYamlImport.vue 弹窗                                      │
│    ── stripCodeFence + parseScenarioYaml(text, { accounts, tags })     │
│    ── 三 tab 预览：                                                     │
│         · 改动列表（unchanged / added / modified / removed + rationale）│
│         · 流向图对比（Sankey 老 vs 新）                                  │
│         · 曲线对比（runProjection 老 vs 新，可选 horizon）              │
└────────────┬─────────────────────────────────────────────────────────┘
             ▼
┌──────────────────────────────────────────────────────────────────────┐
│ 4. 用户点"应用到当前场景"                                               │
│    ── materialiseWorkflows(parsed, scenarioId, existingIds)            │
│    ── 当前 scenario 的 workflows + transactions wipe → 全量重建        │
│         · 修改过的 workflow：用同一 id put（保留历史关联）             │
│         · 新增的：分配真实 id（去掉 new- 前缀）                         │
│         · rationale 字段拼到 notes 头部："[AI 优化理由] ..."            │
│    ── 一次 refresh()，UI 重渲                                          │
└──────────────────────────────────────────────────────────────────────┘
```

## 提示词结构（[`utils/ai-prompts.ts`](../../utils/ai-prompts.ts)）

`buildOptimisePrompt(yaml, options?: { question?: string })`：

```
你是法国本地化的个人现金流优化助手……

[如果有 question:]
## 我特别想问 / 想优化的方向
{question}
请把以下通用优化和上面这个具体问题结合起来回答……

## 通用优化重点（按优先级）
1. Buffer 账户利率最大化（Livret A / LDDS / LEP / PEL）
2. 法定账户上限利用
3. 冗余 vs 蓄水（不要把 a→b→支出 一律视为冗余）
4. 新账户开户建议（写到操作清单，不要直接加到 cards）

## 输出格式（请严格按这三段顺序）

### 第 1 段：YAML 代码块（必须）
- 包到 ```yaml ... ``` 里
- 工作流 id 规则（保留 / new- 前缀 / 直接去掉）
- 改动理由用 rationale: |- ... 字段（不是 # 注释）
- 数据规则（from/to 必须是真实 account id，绝不能编造）

### 第 2 段：策略说明（必须，300–600 字）
- 痛点 / 浪费
- 总体思路、年化估算
- 取舍
- [如果有 question:] 明确回应用户问题

### 第 3 段：操作清单（必须）
- 🏦 / 📋 / 💸 / 📅 emoji + 加粗动作 + 简短说明
- 具体、可执行、有数字

## 我的当前场景
```yaml
{scenarioYaml}
```
请按上述三段顺序输出。不要省略第 2、3 段……
```

## YAML schema（[`utils/scenario-yaml.ts`](../../utils/scenario-yaml.ts)）

精简版：

```yaml
version: 1
scenario:
  name: 真实账本
  is_real: true
profile:
  status: AUTO_ENTREPRENEUR
  marital: PACSE
  ...
wealth_mode: cashflow
horizon_months: 60

cards:
  - id: card_xx
    name: BNP
    accounts:
      - id: acc_yy
        name: Compte courant
        type: CURRENT
        annual_rate: 0
        balance: 4250.50      # EUR，浮点表面，cents 内部
      ...

tags:
  - id: tag_zz
    label: 工资

workflows:
  - id: wf_aa                  # 原样照抄 = unchanged
    name: 工资入账
    kind: INCOME
    schedule: { type: monthly, day: 5 }
    amount: { fixed_eur: 4200 }
    to: acc_yy
    tags: [tag_zz]
    rationale: |-              # 仅 added/modified 才该有
      （AI 写的理由）
    children:                  # TRIGGERED_BY 嵌套表达
      - id: wf_bb
        ...

transactions:
  - id: tx_cc
    date: 2025-04-15
    kind: EXPENSE
    amount: 850
    from: acc_yy
    label: 房租
```

## 解析 / 应用约束

- **`from` / `to`** 必须是已存在的 account id（来自当前 cards/accounts）。AI 编造 id 时 `parseScenarioYaml()` 抛错，UI 提示"有未知账户 id：xxx"。
- **`children`** 嵌套是 `TRIGGERED_BY` schedule 的语法糖：父 workflow fire 时子 workflow 也 fire。`materialiseWorkflows()` 把嵌套展平成两条 workflow + `TRIGGERED_BY` schedule。
- **`new-` 前缀**：identifier 以 `new-` 开头的 workflow 视为新增——`materialiseWorkflows` 在写入前重新分配真实 id（如 `new-livret-a-buffer` → `wf_xxx`），同时记录 `existingIds` 集合避免冲突。
- **rationale**：保留到 `notes` 字段头部 `"[AI 优化理由] {rationale}\n\n{原 notes}"`，应用后用户在工作流编辑器里仍能看到 AI 当初解释。

## 失败模式手册

| 用户报告                          | 大概是怎么回事                                                              | 怎么办                                                                                |
| --------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| "AI 给我的还是模板，没有具体建议" | 用户没填"想问 AI 什么"，或 AI 模型偷懒                                       | UI 提示填问题；让用户换更好的模型（GPT-4 / Claude Sonnet 4+）                          |
| "粘贴回去解析失败"                | YAML 缩进错 / 引号错 / 不完整                                              | 弹窗显示具体行号 + 错误。让用户回 ChatGPT 说"上面 YAML 有语法错，重发一遍"            |
| "Diff 全显示成删除 + 新增"        | AI 没遵守 id 保留契约                                                       | 让用户回 ChatGPT 说"不要改 id，未改的工作流 id 必须保留"——提示词里已强调，模型偶尔违反 |
| "应用后 workflow 没了"            | AI 删掉了某条 workflow（在它眼里冗余）                                      | 这是 by design——diff 已经显示。让用户在应用前看 removed 列表                         |
| "rationale 不见了"                | AI 用 # 注释而不是 rationale 字段                                           | 提示词反复强调"不是注释"，遇到此情况让用户重发提示词                                  |
