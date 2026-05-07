# IndexedDB / Dexie

**单一源**：[`utils/db.ts`](../../utils/db.ts)。所有 schema、版本迁移、import/export、id 生成都在这一个文件里。

## Schema 当前版本：v3

```
cards         id (pk), scenarioId, order, createdAt
accounts      id (pk), cardId, scenarioId, type, order, archived
scenarios     id (pk), isReal, createdAt
tags          id (pk), label, category
transactions  id (pk), scenarioId, date, kind, fromAccountId, toAccountId
workflows     id (pk), scenarioId, enabled, kind, order
dcaPlans      id (pk), scenarioId, fromAccountId
profiles      id (pk)            ← 单例，id 永远是 "main"
appState      id (pk)            ← 单例，id 永远是 "main"
goals         id (pk), scenarioId, enabled, targetDate
```

`Dexie` 的索引声明只列**会用来 where() / sortBy() 的字段**——其它字段照样存在记录里，只是不能直接查。

## 版本迁移历史

| 版本 | 改动                                          | 数据动作                                     |
| ---- | --------------------------------------------- | -------------------------------------------- |
| v1   | 初始：cards/accounts/scenarios/tags/transactions/workflows/dcaPlans/profiles/appState | 无                                           |
| v2   | 加 `goals` 表                                  | 现有数据保留，新增空表                       |
| v3   | 给 cards / accounts 加 `scenarioId` 索引       | 仅 schema，记录字段保持 undefined            |

> v3 字段当前**不被 UI 用作过滤**——见 [ADR-0008](../adr/0008-scenario-cards-global.md) 与 [TROUBLESHOOTING.md §1](../TROUBLESHOOTING.md)。索引保留作为未来重新启用 isolation 的接口。

## 添加新版本的流程

1. 在 [`utils/db.ts`](../../utils/db.ts) 的 `MCSDatabase` 构造函数里**追加** `this.version(N).stores({...})`——**不要**改老版本的 stores 声明。
2. 如果需要数据回填（如重命名字段、补默认值），用 `this.version(N).stores({...}).upgrade(tx => ...)` 链式追加。
3. 把 `SCHEMA_VERSION` 常量加 1。
4. 在 [`DatabaseSnapshot`](../../utils/db.ts) 接口里加新字段（如果加了表），并在 `exportSnapshot` / `importSnapshot` 里同步。
5. 用一份老 JSON 文件做导入测试，确保 Dexie 的迁移触发器跑。
6. 在本文档"版本迁移历史"加一行。
7. 如果是破坏性变更（删字段、改字段类型、改 id 格式），写 ADR 说明理由。

## 几条铁律

- **写入前必须 `toPlain(value)`**：Vue reactive proxy 跨 structured-clone 边界会被拒绝。`utils/db.ts` 已暴露这个 helper，所有 composable 在 `db().*.put()` 之前都要过一遍。详见 [TROUBLESHOOTING.md §2](../TROUBLESHOOTING.md)。
- **id 用 `newId(prefix)` 生成**：自定义短 id（`<prefix>_<base36-ts>_<rand8>`），不引入 uuid 包。各种 prefix 约定：`card_` / `acc_` / `sc_` / `wf_` / `tx_` / `tag_` / `goal_` / `dca_`。
- **批量写入用 bulkAdd / bulkPut**，不要在循环里 `await db().xx.put()`——Dexie 内部会开启事务但开 N 次 fsync。`importSnapshot` 是参考实现。
- **不要直接在 component 里 `db().xx.toArray()`**——所有读路径都过 `useXxx()` composable，统一响应式状态。否则两个组件读到不同时刻的数据，UI 不一致。

## 导入 / 导出

```ts
import { exportSnapshot, importSnapshot } from "~/utils/db";

const snap = await exportSnapshot();          // 全量 → 一个 JSON
await importSnapshot(parsedSnap);              // 全量回灌（清表 → 写入）
```

格式见 `DatabaseSnapshot` 接口。文件 schemaVersion **比当前 app 大** 时拒绝导入——避免 v3 app 接收到 v4 数据后字段被默默吞掉。**比当前小**时 Dexie 的 `version()` 链负责升级。

UI 入口在 `/settings`，组件 `modules/settings/components/Backup*.vue`。

## 重置

```ts
await wipeDatabase();   // 删整个 IDB 实例
location.reload();      // 重新 boot → 跑 ensureSeeded()
```

`/settings` 提供"清空数据"按钮，确认弹窗 + 二次输入（防止误触）。

## 配额与上限

浏览器给 IDB 的实际上限因 vendor / 用户磁盘 / 存储压力而异，常见：

- Chrome / Edge：磁盘剩余空间的 60% （per origin）
- Firefox：磁盘剩余空间的 50%（动态调整，可能驱逐）
- Safari：~ 1 GB 默认，超出会弹权限

我们的数据量（几年正常使用）远在 10 MB 以下，无需担心配额。但要注意：

- **Safari 在私密浏览模式下 IDB 是 ephemeral**——session 结束就丢。产品 UI 上要明示"私密窗口里数据不会保留"。
- **iOS Safari 7 天不访问可能被驱逐**（`storage.persist()` 提示能延期，但用户要授权）——若用户报"不见了"，先问"上次访问多久前"。
