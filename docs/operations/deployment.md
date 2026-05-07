# 部署

moneymap 是一份**纯前端单页应用**，构建产物可直接静态托管——无后端、无数据库、无 secret。

## 构建模式

| 命令               | 输出                     | 用途                                              |
| ------------------ | ------------------------ | ------------------------------------------------- |
| `pnpm dev`         | dev server (port 3000)   | 本地开发；HMR 启用，PWA SW **不**注册              |
| `pnpm generate`    | `.output/public/`        | 静态预渲染 → 推任意 CDN（**首选发布方式**）        |
| `pnpm build`       | `.output/server/`        | Node 服务端模式 → 用于需要 SSR 的场景（本项目用不到）|
| `pnpm preview`     | local preview of build   | 本机验证产物，含 PWA SW                            |
| `pnpm typecheck`   | tsc --noEmit             | CI 前手动跑                                        |

## 推荐部署：Vercel / Netlify / 任意静态托管

```bash
pnpm install
pnpm generate
# .output/public/ 直接上传
```

或在 Vercel 上：

- Build command: `pnpm generate`
- Output directory: `.output/public`
- Install command: `pnpm install`
- Node version: ≥ 20

**没有任何环境变量**需要配置。`runtimeConfig` 在 [`nuxt.config.ts`](../../nuxt.config.ts) 是空的——一份产物可以刷到任何环境。

## PWA 缓存与"看到旧版本"

`registerType: "autoUpdate"` 决定 SW 后台静默更新，用户必须**关闭所有 app tab 再打开**才换版本。这是标准 SW 行为，不是 bug。

发布后用户报"看到旧版本"，处理顺序：

1. 让用户关闭所有 moneymap 的 tab，再开。
2. 等 1–2 分钟（CDN propagate）。
3. 检查 devtools → Application → Service Workers，看 update 状态。
4. 真要绕过缓存，可在 URL 加 `?nocache=1`（但 SW 还在 controlling 的话仍被劫持——hard reload + Application → Storage → Clear site data）。

更多 PWA 细节：[`integrations/pwa.md`](../integrations/pwa.md)。

## CSP 建议

如果托管平台允许设置 Content-Security-Policy header，强烈建议：

```
default-src 'self';
script-src 'self' 'unsafe-inline';
style-src 'self' 'unsafe-inline';
img-src 'self' data:;
font-src 'self' data:;
connect-src 'self';
manifest-src 'self';
worker-src 'self';
```

理由：

- **没有 connect-src 出站**——本项目不发任何网络请求，锁到 'self' 进一步防 XSS 利用。
- `'unsafe-inline'` style 是 PrimeVue / Tailwind JIT 的现状，未来切到 CSP nonce 时移除。
- `connect-src 'self'` 切断分析 SDK 注入的可能。

可在 Vercel `vercel.json` 的 `headers` 字段配置；Netlify `_headers` 文件同理。

## 域名 / SSL

无任何特殊要求。HTTPS 是 PWA install 的硬要求（除 localhost 外），普通托管平台默认满足。

## 监控 / 告警

**故意不接 Sentry / 任何错误上报**——见 [`integrations/README.md`](../integrations/README.md) 的"反向清单"。

如何排错：
- 用户主动 export DB snapshot（`/settings` → 备份）发给我们。
- 拿到 snapshot 后，本机 import 复现。
- 浏览器 console 提供 stack trace，但用户得自己截图给我们。

如果未来产品上需要主动错误捕捉，写新 ADR 解释隐私让步——目前没有这个需求。

## Rollback

静态托管没有"server rollback"——直接重新部署上一个 git commit 的产物即可。Vercel / Netlify 都支持 "Promote previous deployment"。

注意：用户的 IndexedDB 数据**不会**因为前端 rollback 而回滚——schema 一旦升过 v3，就不能再被 v2 的代码读懂（Dexie 拒绝降级）。所以**v3 → v4 是单向门**。如果 v4 出现严重 bug 必须紧急 rollback：

1. 先观察 v4 实际写入了什么数据——如果只是新增字段、向后兼容，rollback 安全。
2. 如果改了字段含义 / 删了表，rollback 后 v3 代码读 v4 数据会丢字段。
3. 准备一份 `migrate-v4-back-to-v3.ts` 脚本（在用户机器上跑）应对。

发布破坏性 schema 变更前必须先在 [TROUBLESHOOTING.md](../TROUBLESHOOTING.md) 加一条预警。
