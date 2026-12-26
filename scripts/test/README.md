# `scripts/test`

测试与验证脚本分组（2026-12-26 目录规范 v2：原 `integration/`、`performance/`、`verify/` 归并至本目录）。

| 子目录 | 职责 | 入口 | 详见 |
| --- | --- | --- | --- |
| `integration/` | API 路由静态审计 + Podman Compose 联调冒烟 | 手动执行 | [integration/README.md](./integration/README.md) |
| `performance/` | Lighthouse / 压测 / 预览服务 | `npm run test:perf`、`npm run test:stress` | [performance/README.md](./performance/README.md) |
| `verify/` | 上线后端到端验证 | `npm run verify:deploy` | [verify/README.md](./verify/README.md) |
