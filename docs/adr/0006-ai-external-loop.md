# 0006. AI 走外部闭环，不内置 token / API

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

用户希望"AI 帮我看现金流并给优化建议"。最自然的做法是直接在 app 里调 OpenAI / Anthropic API。但这和 [ADR-0001](0001-pure-local-no-backend.md)（纯本地、不连后端）直接冲突——浏览器里嵌 API key 等于公开广播；要安全使用就必须有后端代理；有后端就破了"零运营成本 / 零数据外泄"的承诺。

## 候选方案

- **A. 用户自带 OpenAI key 存 localStorage** — 不需要后端，但用户多数没 key、且明文存储有泄露风险。
- **B. 我们提供后端代理 + 自己的 token 池** — 体验最好，但要付 token 费、要做配额管理、与 [ADR-0001](0001-pure-local-no-backend.md) 冲突。
- **C. 外部闭环（user-mediated）** — 把场景导出 YAML + 提示词 → 用户复制到自己的 ChatGPT/Claude → 把 AI 输出粘回来 → 我们解析 + 预览 + 应用。
- **D. 跳过 AI** — v1 不做。

## 决策结果

选定方案：**C. 外部闭环**。

理由：

- **零后端依赖**：保持 [ADR-0001](0001-pure-local-no-backend.md) 的"纯本地"承诺。
- **零成本**：用户用自己的 ChatGPT / Claude 订阅或免费额度，我们不付一分钱。
- **隐私可控**：用户自己决定要不要把 YAML 粘到外部 AI；不愿意可以纯手工编辑 YAML。
- **模型自由**：用户喜欢 Claude 就用 Claude，喜欢 GPT-4 就用 GPT-4，喜欢 Kimi/DeepSeek 也行——我们不锁定 vendor。
- **门槛仍然低**：买一份 ChatGPT Plus / Claude Pro 已是目标用户的常态，不是新增门槛。

## 后果

- ✅ 与 [ADR-0001](0001-pure-local-no-backend.md) 自洽，运营 / 安全压力为零。
- ✅ 模型升级时我们不用动产品——用户自己用更好的模型就行。
- ✅ 用户保留对"AI 看到了什么"的完全掌控（提示词 + YAML 是明文）。
- ⚠️ **多了三步用户操作**：复制 → 粘到 ChatGPT → 粘回。需要 UI 上极顺畅（一键复制、状态提示、清晰 import 弹窗）。
- ⚠️ **AI 输出格式必须严格约束**——靠提示词里的"id 保留契约"+ 三段输出（YAML / 策略说明 / 操作清单）来保障可解析。详见 [ADR-0007](0007-yaml-roundtrip-id-preservation.md) 与 [`integrations/ai-loop.md`](../integrations/ai-loop.md)。
- ⚠️ **v3.0 路线图里的"内嵌 AI 顾问"会推翻这条**——届时需要新 ADR 解释新做法（可能是 "用户自带 key + WebGPU 跑小模型" 或 "我们出后端 + 订阅制"），并把这条置 `superseded by`。
- 🔗 相关：[`utils/ai-prompts.ts`](../../utils/ai-prompts.ts)（提示词模板）、[`utils/scenario-yaml.ts`](../../utils/scenario-yaml.ts)（YAML 序列化 / 解析）、[`modules/export/components/WorkflowYamlImport.vue`](../../modules/export/components/WorkflowYamlImport.vue)（粘回弹窗 UI）、[`integrations/ai-loop.md`](../integrations/ai-loop.md)（操作手册）。
