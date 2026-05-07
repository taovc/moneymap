# 架构决策记录（ADR）

每个非平凡的架构选择都登记成一个 ADR，这样半年后任何人翻代码都能回答"当初为什么这样做"，不需要做考古。

模板用 [MADR 3.0](https://adr.github.io/madr/)（简化版）—— 见 [`template.md`](template.md)。`log4brains` / `adr-tools` / 大多数 ADR 阅读器都支持。

## 什么时候要写 ADR

只要任何一条答案是"是"：

- 我们是在至少一个可信替代方案之间选了它吗？
- 推翻这个决策成本高吗？（数据迁移、绑定 vendor、对外契约破坏）
- 一个不知情的新人会不会"顺手把它改回去"？

略过的：日常代码风格、局部重构、依赖版本碰撞、能完全靠类型 / 测试约束的内容。

## 怎么加

1. 复制 `template.md` 到 `<NNNN>-<kebab-title>.md`（用下一个序号）。
2. 填写——文字精简、bullet 优先于段落。
3. 在下面索引里加一行。
4. 任何依赖这条决策的模块 README / 集成文档 / 关键代码注释，都要反向链回来。
5. 如果新 ADR 取代了旧的：旧的 `Status` 改 `superseded by ADR-NNNN`，双向链接。

## 索引

| #    | 标题                                                                                | Status   | Date       |
| ---- | ----------------------------------------------------------------------------------- | -------- | ---------- |
| 0001 | [纯本地、不连后端](0001-pure-local-no-backend.md)                                   | accepted | 2026-05-05 |
| 0002 | [IndexedDB via Dexie 做持久层](0002-indexeddb-via-dexie.md)                         | accepted | 2026-05-05 |
| 0003 | [无 Pinia ——前端状态走 `useState()`](0003-no-pinia-use-state.md)                    | accepted | 2026-05-05 |
| 0004 | [货币用整数 cents 存储](0004-cents-as-integers.md)                                   | accepted | 2026-05-05 |
| 0005 | [PrimeVue 用 unstyled + Volt 包装层](0005-volt-wrappers.md)                          | accepted | 2026-05-05 |
| 0006 | [AI 走外部闭环，不内置 token / API](0006-ai-external-loop.md)                        | accepted | 2026-05-05 |
| 0007 | [YAML 往返：workflow id 保留契约](0007-yaml-roundtrip-id-preservation.md)            | accepted | 2026-05-05 |
| 0008 | [Scenario 隔离=只差 workflow，cards/accounts 全局](0008-scenario-cards-global.md)    | accepted | 2026-05-05 |
