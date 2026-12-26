# `scripts/ci`

CI 质量与安全检查脚本分组（2026-12-26 目录规范 v2：原 `quality/`、`security/` 归并至本目录）。

| 子目录 | 职责 | 入口 | 详见 |
| --- | --- | --- | --- |
| `quality/` | 注释规范检查、测试报告归一化 | `npm run check:comments`、`npm run test:report` | [quality/README.md](./quality/README.md) |
| `security/` | 依赖安全扫描 | 手动执行 / CI | [security/README.md](./security/README.md) |
