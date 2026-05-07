# 跨模块业务规则

本目录**刻意几乎为空**。它存在是为了：(a) 给真正跨 ≥ 3 个模块的规则一个明确的家；(b) 给那些总想"建个集中规则表"的人一个明确的去处——以及一份解释。

## 业务规则到底放哪儿

按权威性排序：

1. **代码即真相** —— TypeScript 类型、纯函数 engine、测试断言。能用 `if/throw` 表达的规则就放 engine。代码不会漂移，文档总会。
   - 例：`projection-engine.ts` 里"利息按 balance × rate / 12，DEBT 用同公式自动加深"——这条规则**就是代码**，不应该再单独写一份。
2. **模块旁小 README** —— 单模块负责的规则。例如未来给 `modules/workflows/` 加 `README.md` 解释"TRIGGERED_BY 链如何防止循环"，比单独建文件好。
3. **本目录** —— 仅当规则跨 **≥ 3 个模块** 且没有任何一个模块"独自负责"。当前**没有候选**到达这个门槛。未来潜在候选清单见下文。
4. **ADR** —— 写**决定**（"为什么我们选了 X"），不是**规则**（"日常这样做"）。

## 为什么不搞集中编号规则表

诱人模式（`R-WF-001`、`R-CR-014`、…）但每次都同样失败：

- 表和代码飘——hotfix 时谁也不更新表。
- 新人必须先学编号才能贡献。
- 索引本身变成另一份维护负担。
- 合规靠"记得检查"——而这恰好是代码即真相要避免的。

我们优化"邻近性"：规则在代码旁、code review 抓漂移、类型 / 测试守住底线。

## 加文件的标准

1. 确认这个规则**真的**跨 ≥ 3 个模块。否则写到该模块自己的 README。
2. 把能用代码表达的（Zod schema、类型、测试）先写成代码。本目录的 md 只描述"为什么"和"模块之间怎么协作"。
3. 文件按"跨切关注"命名，不要按模块名拼接（`workflow-redirect-rules.md` ✅ / `workflow-and-projection-and-engine.md` ❌）。
4. 在每个参与模块的 README 里链回本文件。
5. 在下面索引里加一行。

## 索引

（空——尚无候选规则达到门槛）

## 未来潜在候选

> 这些**还没**晋升到本目录，但如果将来涉及的模块越来越多，可能会落地。先记下来，避免被遗忘：

- **`workflow-redirect-cascading.md`** —— `redirectAfterCleared` 在 DEBT 清零 / 账户达 ceiling 时跳到下一目标，逻辑横跨 `workflows` / `projection-engine` / `simulator`。当前只在 engine 里实现，没有跨模块协议。
- **`scenario-cardinality.md`** —— 当前 cards/accounts 全局、workflows/transactions 按场景隔离。这条贯穿 `scenarios` / `accounts` / `workflows` / `projection-compare`。已在 [ADR-0008](../adr/0008-scenario-cards-global.md) 解释决定，但若实现复杂度上升，可能需要"规则文档"补充。
- **`tax-on-interest.md`** —— PFU 30% / PEA ≥ 5 年 17.2% / Assurance vie ≥ 8 年 24.7% 等，目前散在 `account-templates.ts` 与 engine 里。如果引入更复杂的"abattement、quotient familial"会跨更多模块。
