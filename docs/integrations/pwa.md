# PWA / 离线

**配置文件**：[`nuxt.config.ts`](../../nuxt.config.ts) 的 `pwa: {}` 块。
**模块**：`@vite-pwa/nuxt` 1.x（基于 vite-plugin-pwa + Workbox）。

## 当前策略

```ts
registerType: "autoUpdate"
manifest: { name, short_name: "MCS", display: "standalone", lang: "zh-CN", ... }
icons: [192/192, 512/512, 512 maskable]
workbox: {
  navigateFallback: "/",
  globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"]
}
client: { installPrompt: true }
devOptions: { enabled: false }
```

## 离线行为

- **第一次访问**：Service Worker 注册并预缓存所有匹配 globPattern 的产物。
- **再次访问（在线）**：SW 拦截请求，**先用缓存渲染** → 后台 fetch 新版本 → 装好后等下次启动激活。
- **离线访问**：SW 命中缓存全部产物，应用功能完整可用（IndexedDB 都在本地）。
- **路由 fallback**：任何未命中的导航 → 落回 `/`，让 Vue Router 处理 client-side route。

## 安装提示

- 桌面 / 安卓 Chrome：浏览器自带 install prompt，触发条件 = 用户造访 ≥ 30 秒 + 有 manifest + 有 SW。
- 我们另有 `modules/site/components/InstallBanner.vue` 自定义横幅，用 `useInstallPrompt` composable 接 `beforeinstallprompt` 事件。用户拒绝后 14 天内不再弹，状态写 localStorage。
- iOS Safari：没有 prompt API，横幅会显示"添加到主屏幕"图文引导（Safari 必须手动操作）。

## 更新策略：autoUpdate（vs prompt）

我们用 `autoUpdate`——SW 后台静默更新、用户**关闭所有 tab 再打开**才换新版。

- ✅ 不打扰：用户不会被"有新版本，刷新？"弹窗打断。
- ⚠️ 用户报"还是旧版本"时，第一步是让 ta 关闭所有 app tab 再打开，**不是**去查代码。详见 [TROUBLESHOOTING.md §11](../TROUBLESHOOTING.md)。

如果将来要切到 `prompt`：
1. 改 `registerType: "prompt"`。
2. 加 UI 监听 `useRegisterSW()` 的 `needRefresh` ref，弹"刷新"按钮。
3. 写新 ADR 解释牺牲零打扰换什么。

## 缓存清单匹配

`globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"]` 会预缓存：

- 所有 Nuxt 产物（chunked JS、CSS）。
- 静态资源（favicon、pwa-icons、字体）。

**不缓存**的：

- 任何动态 fetch（API 调用——我们也没有）。
- 大于 ~2 MB 的单文件（Workbox 默认拒绝）——目前我们也没这种文件。

## 开发时

`devOptions.enabled: false` —— **dev 模式不注册 SW**。否则 HMR 会被 SW 缓存劫持。要测试 PWA 行为：

```bash
pnpm generate
pnpm preview      # 跑 .output/public 的产物
# 然后打开 http://localhost:3000，devtools → Application → Service Workers
```

## 图标资源

`public/` 下：
- `favicon.svg` — 浏览器 tab。
- `pwa-192x192.png` / `pwa-512x512.png` — 主屏图标。
- `pwa-512x512-maskable.png` — Android adaptive icon。

来源：5 个候选 logo 在 `/logos` 页（`pages/logos.vue` + `modules/site/components/logos/`）。用户选定后在生产构建前将选中的 SVG 落到上述 png + favicon.svg。`pwa-*` 用 SVG 渲染成 png 即可（avoid maskable 切边——内容必须留 12% 安全区）。
