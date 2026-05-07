# 0007. YAML 往返：workflow id 保留契约

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

[ADR-0006](0006-ai-external-loop.md) 决定 AI 优化走"YAML 复制 / 粘回"。当用户把 AI 生成的新 YAML 粘回时，我们要做一个**人能看懂的 diff**：

- "工资 workflow：from 改了 to BNP-CC → CA-CC，amount 改了 4200 → 4500"
- "新增了一个'Livret A 月供' workflow"
- "删除了'紧急基金转 Boursorama'"

如果 AI 每次都给 workflow 重发新 id（很自然的 LLM 行为，因为它在"重新整理"），所有 diff 都退化成"全部删除 + 全部新增"，用户无法判断改动是什么。

## 候选方案

- **A. 用 fuzzy matching**（按 name 相似度匹配） — AI 给随便的 id 都能 diff 上，但匹配错了用户难恢复。
- **B. 提示词强约束 id 规则** — AI 必须保留未改 / 已改的 id，新增用 `new-` 前缀，删除直接去掉。
- **C. 把 YAML 改成"diff 格式"**（patch / set / remove 指令）— AI 难以稳定生成、阅读体验差。

## 决策结果

选定方案：**B. 提示词强约束 + 三类 id 标记**。

具体规则（在 [`utils/ai-prompts.ts`](../../utils/ai-prompts.ts) 的 `buildOptimisePrompt()` 里硬编码）：

| 改动类型 | id 处理                                  | 备注                                           |
| -------- | ---------------------------------------- | ---------------------------------------------- |
| 未改     | **原样照抄含 `id`**                      | diff 端按 id 匹配上后归类"unchanged"          |
| 修改     | **`id` 不变，仅改字段**                  | 加 `rationale: \|- ...` 多行字符串说明理由     |
| 新增     | **`id: new-<语义名>`**（如 `new-livret-a-buffer`）| import 时识别 `new-` 前缀重新分配真实 id |
| 删除     | **直接从输出去掉那条**                   | diff 端找不到 → 归类"removed"                  |

## 后果

- ✅ Diff UI 能稳定区分"加 / 改 / 删 / 不动"四类，用户一目了然。
- ✅ Rationale 作为字段（不是注释）写在 modified / added 项里——往返不丢，因为 `js-yaml` parse 会丢注释（[TROUBLESHOOTING.md §6](../TROUBLESHOOTING.md)）。
- ✅ Apply 阶段对修改过的 workflow 用同一 id `put`，对新增的分配真实 id（去掉 `new-` 前缀），对删除的直接 `delete`——不需要全表 wipe。
- ⚠️ **依赖 AI 听话**。GPT-4 / Claude 4.x 测试都稳定遵守，但更小模型（GPT-3.5 / 本地 7B 模型）容易破坏。提示词里反复强调"绝不能"、"必须"。
- ⚠️ **`new-` 前缀是约定**。如果用户场景里碰巧有真实 workflow id 以 `new-` 开头，会被误判为新增。文档明示并保留风险，未来若出问题改用更稀有前缀（如 `__ai-new__`）。
- 🔗 相关：[`utils/ai-prompts.ts`](../../utils/ai-prompts.ts)（约束提示词）、[`utils/scenario-yaml.ts`](../../utils/scenario-yaml.ts) `materialiseWorkflows()`（id 重映射）、[`modules/export/components/WorkflowYamlImport.vue`](../../modules/export/components/WorkflowYamlImport.vue)（diff 展示）、[`integrations/ai-loop.md`](../integrations/ai-loop.md)。
