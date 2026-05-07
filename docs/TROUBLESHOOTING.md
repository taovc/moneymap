# Troubleshooting

第一次踩 / 偶发但难找的坑。**只要花了 ≥ 30 分钟解决一件事**，就追加进来——下一个人不必从头查。

每条格式：**触发场景** → **症状** → **根因** → **修复**。

---

## 1. Scenario 隔离曾经被设计成"独立沙盒"，已回滚成"全局账户"

- **触发场景**：你看到 `types.ts` 里有 `Scenario.accountIsolation: "shared" | "isolated"`、`Card.scenarioId`、`Account.scenarioId`，第一反应"这个字段必须用上"。
- **症状**：如果你按字面意思在 `useAccounts` / `useCards` 里加 scenario filter，对比页直接显示 `0 €` 或荒谬的 `-495 714 €`。
- **根因**：v1 早期我们尝试过让"完全独立沙盒"看不到全局卡 / 账户，3 次反复后用户明确选择「**对比 = 同样起点、不同未来**」的语义——也就是说 cards / accounts 永远全局，差异只在 workflows / transactions / goals。`scenarioId` 字段保留，但**当前 UI 完全不用它做过滤**。
- **修复**：
  - `useAccounts.refresh()` / `useCards.refresh()` 永远读全表（仅按 `archived` 过滤）。
  - `useProjectionCompare` 给每个对比场景跑投影时，accounts 来源是 `useAccounts.accounts.value`（live），workflows / transactions 走每个场景自己的缓存。
  - 不要再加"isolated 才看不到全局"的分支，除非产品决策推翻当前结论——推翻的话请同步更新 [ADR-0008](adr/0008-scenario-cards-global.md)（如已写）和本条目。

## 2. Vue reactive proxy 跨 IndexedDB 边界会被 structured-clone 拒绝

- **触发场景**：在 composable 里把 `ref<Card>` 直接 `db().cards.put(card)`。
- **症状**：`DataCloneError: Failed to execute 'put' on 'IDBObjectStore': An object could not be cloned.`
- **根因**：Dexie 用浏览器原生 structured-clone 算法序列化记录；Vue 的 reactive proxy 不在白名单里。
- **修复**：写入前过 `toPlain(value)`（在 [`utils/db.ts`](../utils/db.ts) 里实现，`JSON.parse(JSON.stringify(...))`）。我们的 domain 全是 plain JSON，一次往返足够。重构时不要"优化"掉这个 toPlain，会立刻炸。

## 3. 批量写入会触发 N 次 `refresh()`，UI 卡顿

- **触发场景**：reconcile（一次性更新多个账户余额）、life-event 应用（生成多条 workflow）、YAML 优化应用（清空 + 全量重建 workflow + transaction）。
- **症状**：10+ 条记录批量写入时 UI 明显卡，开发者工具看到投影 engine 跑了几十次。
- **根因**：`useAccounts.update / useWorkflows.create` 等"原子"操作默认收尾 `await refresh()`，每次都触发响应式重算 + projection 重跑。批量场景下被放大。
- **修复**：批量路径里调 `update(id, patch, { skipRefresh: true })` / `create(payload, { skipRefresh: true })`，最后**手动调一次** `refresh()`。已在 `useAccounts.update`、`useWorkflows.create` 显式接受这个 option；其它入口要扩展时按同模式加。

## 4. `accentColor` 是 CSS 变量名而不是颜色字面量

- **触发场景**：写新组件想读卡片色，反手 `style="background: ${card.accentColor}"`。
- **症状**：背景变透明 / 默认色，DOM 里看到 `background: --color-mcs-tone-onyx`（无效）。
- **根因**：domain 里 `Card.accentColor` 存的是**变量名**（如 `"--color-mcs-tone-onyx"`），`assets/css/main.css` 的 `@theme` 块定义实际颜色。
- **修复**：用 `style="background: var(${card.accentColor})"` 或者更安全地走 Tailwind 类（`bg-[var(--color-mcs-tone-onyx)]`）。`modules/accounts/components/CardFace.vue` 是参考实现。

## 5. logos.vue / 字符串里别用中文花引号 `""`

- **触发场景**：从 markdown 拷一段中文进 `<script setup>` 字面量。
- **症状**：Vite parse error，整页白屏。
- **根因**：中文花引号 `""` 不是合法 JS 字符串边界，但很多源文件（评审 / 文案）里大量出现。
- **修复**：JS 字面量里用 `「」` 或 `『』`（对应"主引号"/"次引号"），或直接用 `\"`。template 里中文花引号没问题——只是脚本块挑剔。

## 6. js-yaml 解析时**会丢掉所有注释**

- **触发场景**：你用 `# rationale: ...` 这种 YAML 注释表达 AI 改动理由，期望往返保留。
- **症状**：用户应用 AI 输出，rationale 全部消失，无法在 diff 里展示理由。
- **根因**：`js-yaml`（和 99% 的非纯 AST YAML 解析器一样）只关心数据，注释在 `load()` 时丢弃。
- **修复**：rationale 必须是**字段**（`rationale: |- ...` 多行字符串），不能是注释。`utils/scenario-yaml.ts` 与 `utils/ai-prompts.ts` 都按这个契约，任何修改要保持。AI 提示词里**反复强调"不是 # 注释"**就是为这条。

## 7. AI 返回的 YAML 里 workflow id 必须能识别"未改 / 已改 / 新增 / 删除"

- **触发场景**：让 AI 优化时它给所有 workflow 重发新 id，或省略未改的项。
- **症状**：import diff 把所有 workflow 显示成"删除 + 新增"，根本看不出真实改动。
- **根因**：AI 默认不知道 id 应该保留——它会"重新整理"。
- **修复**：提示词强制约束（[`utils/ai-prompts.ts`](../utils/ai-prompts.ts)）：
  - 未改的 workflow：原样照抄含 `id`。
  - 修改过的：`id` 不变，仅动改字段。
  - 新增的：`id: new-<语义名>`（用 `new-` 前缀让 import 端明确为新建）。
  - 要删除的：直接从输出去掉那条。
  详细见 [ADR-0007](adr/0007-yaml-roundtrip-id-preservation.md)。

## 8. `useState(<key>)` 的 key 必须全局唯一，否则会跨页串数据

- **触发场景**：两个 composable 都用 `useState("scenarios")` 之类的通用 key。
- **症状**：A 页面改 scenario，B 页面的不相关数据被覆盖；或 scenario 切换不重渲染。
- **根因**：Nuxt 的 `useState` 全局 key 表，重名 = 同一份数据。
- **修复**：约定 `useState("mcs:<feature>:<sub>")` 命名空间。新 composable 都按这个前缀。如果跨页对比有"主 / 比较"两份同型数据，加 `:active` / `:compare:<id>` 后缀。

## 9. `/export` markdown 在 section "已开启"但数据为空时静默不输出

- **触发场景**：用户开启"包含交易"toggle、设置"最近 50 条"、跑 10 年模拟。
- **症状**：MD 输出里完全没有交易章节，用户改输入也没反应。
- **根因**：早期 builder 用 `if (items.length === 0) return ''` 直接返回空串，section 被吞。
- **修复**：所有 builder（`utils/markdown-export.ts`）当 section enabled 时**永远输出标题**，没数据就写 `_暂无 — 解释_` 占位。toggle 与"实际有没有内容"必须在 UI 里同步可见。

## 10. PrimeVue 升级要走 `npx volt-vue add <Name>`，不要拷旧版本 Volt 文件

- **触发场景**：在别的项目看到一个 Volt 包装组件不错，直接复制过来。
- **症状**：组件渲染异常 / 报错 / 样式错位，对照 PrimeVue 4.5 docs 接口对不上。
- **根因**：旧 Volt 模板可能是 PrimeVue 4.0–4.3 时期的，prop / slot 接口已经动过。
- **修复**：用官方 CLI 安装最新版本（`npx volt-vue add multiselect`），再按本仓库 token 系统调样式。

## 11. PWA `autoUpdate` 模式下旧版本可能缓存到浏览器

- **触发场景**：dev / prod 部署后用户打开发现还是旧版本。
- **症状**：bug 在 git 已修，用户那边一周不刷出来；或修了 logo 还是旧的。
- **根因**：`@vite-pwa/nuxt` 的 `registerType: "autoUpdate"` 让 SW 后台更新，但需要用户**关掉所有 tab 再打开**才换新版（standard SW 行为）。
- **修复**：
  - 用户报"看到旧版本"时，第一步让 ta 关闭所有应用 tab 再打开，而不是去查代码。
  - 部署后等 1–2 分钟让 CDN propagate。
  - 真要强制刷新可在 `nuxt.config.ts` 切到 `prompt` 模式，但牺牲零打扰体验，慎用。
- **更多**：[integrations/pwa.md](integrations/pwa.md)

## 12. Volt Select / MultiSelect 的 `option-value` 必须是字符串路径

- **触发场景**：把整个对象当 value 直接传给 Volt Select。
- **症状**：选中时 v-model 是 `[object Object]` 字符串、或 `update:model-value` payload 完全不可用。
- **根因**：Volt 包装层走 PrimeVue 的 option mapping，`option-value` 是字段名（如 `"value"`、`"id"`）。
- **修复**：构造 options 时显式 `{ label: ..., value: ... }`，传 `option-label="label"` `option-value="value"`。`pages/projection.vue` 的 compare select 是参考实现。
