# 豪API 内置版说明

这个目录是开源项目 [infinite-canvas](https://github.com/basketikun/infinite-canvas) 的副本
（作者 basketikun，MIT 许可，见 LICENSE），取自上游提交 ccb4d385。原作者信息和页面上的作者标识都保留着。

豪API 为了把它内置进站点，做了这些改动：

- 挂在子路径 `/studio/` 下：构建时用 `VITE_BASE=/studio/`，路由加了 basename，
  模型图标和智能体图标的地址带上前缀（`apps/web/src/router.tsx`、`packages/workbench/src/lib/model-utils.ts`、
  `packages/workbench/src/components/agent/agent-beam.tsx`）。
- 从豪API 进入时自动接上用户选的密钥：豪API 页面在同域本地存储里放一份两分钟有效的交接，
  画布读一次就删，密钥不经过网址（`packages/workbench/src/stores/use-config-store.ts` 的 `importChannelFromHao`）。
- 渠道设置里的“赞助商渠道”换成只推荐本站（`packages/workbench/src/constant/channel-sponsors.ts`），
  删掉了 `packages/workbench/public/sponsors/` 里的第三方标志，加了 `hao-logo.svg`。
- `apps/web/index.html` 标题改为“无限画布 · 豪API”，内联脚本带上 CSP nonce 占位，由豪API 后端替换。

构建：`make build-canvas`（在 `make build-frontend` 之后），或者看根目录 Dockerfile 的 canvas-builder 阶段。
