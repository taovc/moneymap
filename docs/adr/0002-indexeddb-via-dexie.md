# 0002. IndexedDB via Dexie 做持久层

- Status: accepted
- Date: 2026-05-05
- Deciders: Project maintainers

## 背景与问题陈述

[ADR-0001](0001-pure-local-no-backend.md) 定了"纯本地"，需要选一种**浏览器持久存储**。

约束：

- 数据量：几十个账户 + 几百条 workflow / transaction + 几千个投影 snapshot（投影不持久，只算实体）。
- 必须**结构化查询**：按 `scenarioId` / `cardId` / `archived` 过滤记录。
- **离线可用**（被 PWA 要求）。
- 一份"snapshot 导出 / 导入"必须靠谱（用户跨设备迁移的唯一手段）。

## 候选方案

- **localStorage** — 同步 API、5–10 MB 上限、字符串 only。
- **IndexedDB 原生 API** — 大、异步、支持索引；但 API 极其难用（事务回调嵌套）。
- **IndexedDB via Dexie** — 第三方包装，承诺"接近 SQL 的体验"+ 版本迁移内建。
- **WASM SQLite** — 极强但 ~600 KB 包，过度。
- **后端 Postgres** — 见 [ADR-0001](0001-pure-local-no-backend.md)，已排除。

## 决策结果

选定方案：**IndexedDB via Dexie 4**。

理由：

- **配额够大**：典型浏览器给 IndexedDB 几百 MB ~ 上 GB。我们几年内都用不到。
- **异步 + 不阻塞主线程**：localStorage 同步会卡住大批量操作（reconcile、life-event apply 这种）。
- **结构化索引**：v3 schema 在 cards/accounts 上 `scenarioId` 做了索引（虽然当前 UI 不用——见 [TROUBLESHOOTING.md §1](../TROUBLESHOOTING.md)），保留可扩展性。
- **Dexie 的 `version().stores()` 链**：schema 升级写一行就行，比写原生 `onupgradeneeded` 回调省心 10 倍。
- **BulkAdd / BulkPut**：`importSnapshot` 一次回灌几千条记录，原生 API 写起来要自己搓事务。

## 后果

- ✅ 几乎免费的本地"数据库"——`db().workflows.where("scenarioId").equals(id).toArray()` 这样的查询直接能写。
- ✅ Schema 演进有清晰路径（v1 → v2 加 goals → v3 给 cards/accounts 加 scenarioId 索引），见 [`integrations/indexeddb.md`](../integrations/indexeddb.md)。
- ⚠️ **structured-clone 拒绝 Vue reactive proxy**：写入前必须 `toPlain(value)`。常见踩坑——见 [TROUBLESHOOTING.md §2](../TROUBLESHOOTING.md)。
- ⚠️ **跨域 isolation 隔离严格**：换域名 / 切 origin 数据就没了。这同时是隐私优势也是迁移痛点。
- ⚠️ **用户清 site data = 数据没了**。我们靠 `exportSnapshot()` 兜底；产品要持续提醒备份。
- 🔗 相关：[`utils/db.ts`](../../utils/db.ts)（所有 schema + import/export）、所有 `composables/useXxx.ts`（CRUD 入口）、[`integrations/indexeddb.md`](../integrations/indexeddb.md)（迁移操作手册）。
