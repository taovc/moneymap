/**
 * AI prompt templates for the "外部闭环" optimisation flow.
 * The user copies → pastes into ChatGPT/Claude → AI returns YAML → user
 * pastes back. Keep prompts strict and self-contained so the user doesn't
 * need to add any context themselves.
 */

/**
 * The "optimise my workflows" prompt. Includes the YAML inline + the user's
 * specific question (if any) + the rules the model must follow. Returned as
 * plain text — caller copies to clipboard.
 */
export function buildOptimisePrompt(
  scenarioYaml: string,
  options?: { question?: string },
): string {
  const userQuestion = options?.question?.trim() ?? "";

  const userQuestionBlock = userQuestion
    ? `## 我特别想问 / 想优化的方向

${userQuestion}

请把以下通用优化和上面这个具体问题**结合起来**回答——不要只输出 YAML 模板而忽略我具体在问什么。如果我的问题与某条 workflow 修改直接相关，在那条的 \`rationale:\` 里点出关联；如果是更大方向上的策略，写在最后的「策略说明 / 操作清单」里。

`
    : "";

  return `你是法国本地化的个人现金流优化助手。我用一个本地工具（moneymap）建模了我的现金流，下面是当前场景的 YAML 数据。请帮我优化经常性资金流（workflows）。

${userQuestionBlock}## 通用优化重点（按优先级）

1. **Buffer 账户利率最大化**：临时停留的钱（如 TVA / URSSAF / 旅游基金 / 待还贷款准备金）应该躺在合规的高息账户上吃利息。
   - 优先 Livret A (3% 净, ≤22 950 €)、LDDS (1.7% 净, ≤12 000 €)、LEP (5% 净, ≤10 000 €, 仅低收入有资格)、PEL (~2% 毛, 长期锁定)。
   - 注意：法国监管账户每人有上限，超过上限不能再放。

2. **法定账户上限利用**：如果 Livret A / LDDS 还没到上限，建议把更多 buffer 路由进去。

3. **冗余 vs 蓄水**：不要把"a → b → 支出"一律视为冗余——如果 b 是季度 / 年度才支出（如 URSSAF / TVA / 旅游），中间几周到几个月停留是收益机会，别拍扁。

4. **新账户开户建议**：如果用户应该开新账户类型（如 PEA / Assurance vie / LEP），不要直接添加到 cards / accounts，而是在最后的「操作清单」里逐条列出账户类型 + 理由 + 期望余额，让用户手动去 /cards 创建。

## 输出格式（请严格按这三段顺序）

### 第 1 段：YAML 代码块（必须）

包到一个 \`\`\`yaml ... \`\`\` 代码块里，输出**完整的新版 YAML**。

#### 工作流 id 规则（很重要——决定 diff 能不能正确识别改动）
- **未改动的 workflow**：原样照抄，包括 \`id\` 字段。
- **修改过的 workflow**：**id 保持不变**，只动改动的字段。**绝不能**给修改过的 workflow 重新分配新 id。
- **新增的 workflow**：用 \`id: new-<语义名>\` 形式（如 \`id: new-livret-a-buffer\`）。
- **要删除的 workflow**：直接从输出里去掉那条；不要保留也不要标注 deleted。

#### 改动理由字段
对**新增**和**修改**的 workflow，加一个 \`rationale: |- ...\` 多行字符串字段（**不是 # 注释**——注释会被解析丢掉）：

\`\`\`yaml
- id: tva-prov
  name: TVA 计提
  kind: TRANSFER
  amount: { percent_of_trigger: 0.20 }
  from: revolut-pro
  to: ca-ldds
  rationale: |-
    把 TVA buffer 从 Revolut 普通 Épargne (1.24%) 路由到 CA 的 LDDS (1.7%)。
    年化 ~5 万 € × (1.7% − 1.24%) × 1.5/12 ≈ +29 € 利息。
\`\`\`

未动的 workflow **不要**加 rationale 字段，免得污染 diff。

#### 数据规则
- 字段名 / 嵌套结构必须严格遵守原 schema（version: 1）。
- \`from\` / \`to\` 必须是**已存在**的 account id（出现在原 YAML 的 cards.*.accounts.*.id 之中）。**绝不能**编造新的账户 id。
- 货币单位都是欧元（EUR）。
- 不要修改 cards / accounts / tags / profile —— 这些是用户的真实数据。

### 第 2 段：策略说明（必须，详细写）

YAML 代码块**之后**，写一段（300–600 字）讲清你这次优化的整体思路：
- 你看见了哪些痛点 / 浪费？
- 你的总体思路是什么？预计能多赚 / 省多少（年化大致估算）？
- 哪些选择有取舍？（例如"放 PEL 锁 4 年但利率高 vs Livret A 灵活但低"）
${userQuestion ? `- **明确回应用户的具体问题**："${userQuestion.slice(0, 80)}${userQuestion.length > 80 ? "…" : ""}"` : ""}

### 第 3 段：操作清单（必须）

一份**用户需要在 app 之外手动完成**的清单，比如：

- 🏦 **去开户**：去 BNP / CA / La Banque Postale 申请 LDDS 二号（你现有的 LDDS 已超上限）
- 📋 **审视身份**：检查 RFR 是否在 LEP 阈值内（单身 \`<22 419 €\` / 2024）；若是，开 LEP 把 Livret A 溢出部分搬过去（5% vs 3%）
- 💸 **税务动作**：报税季把 PER 充值上限拉满，今年节税预计 ~XXX €
- 📅 **节奏调整**：把月供从 1 号改到 5 号，避开工资到账前

格式：每条 emoji + **加粗动作** + 简短说明。具体、可执行、有数字。

---

## 我的当前场景

\`\`\`yaml
${scenarioYaml}\`\`\`

请按上述三段顺序输出。**不要省略第 2、3 段**——它们对用户的价值与 YAML 同样重要。`;
}
