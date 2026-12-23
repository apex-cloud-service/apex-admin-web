# 2026-12-23 前端全量评审整改记录（F1–F3）

> 对应任务：`docs/tasks/project-tasks.md` FE-040；评审报告位于后端仓 `docs/reviews/2026-12-23-full-repo-review.md`（前端部分）。

## 范围

前端仓库（Vue 3 + Vite + TypeScript）代码规范门禁、日志治理、测试与交付文档基线对齐；不改业务接口与交互行为。

## 改动清单

1. **F1 规范门禁**：新增 `eslint.config.mjs`（ESLint 9 flat config，`eslint-plugin-vue` essential + `@typescript-eslint` recommended，存量 `no-console`/`vue/no-mutating-props`/`no-explicit-any` 以 warn 暴露）、`.prettierrc.json`；`package.json` 新增 `lint`/`lint:fix`/`format:check`；CI build job 增加 lint/check:comments/format:check。
2. **F2 日志收敛**：新增 `src/utils/logger.ts`（debug/info 仅 `import.meta.env.DEV` 输出，warn/error 始终输出，统一前缀 `[apex-admin-web]`）；20 个生产源文件 65 处 `console.*` 替换为 `logger.*`；`performance.spec.ts` 同步断言 `console.debug` 与前缀。
3. **F3 测试与 CI**：
   - `renderHighlight` 从 `views/knowledge/search/index.vue` 抽离为 `src/utils/knowledge-highlight.ts`，新增 4 条安全单测（highlight 回退、HTML 转义、属性引号与伪造 em、320 字符截断）；
   - CI 新增信息性 `dependency-audit` job（`npm audit --omit=dev --audit-level=high`，`continue-on-error: true`）；
   - `npm run test:report` 刷新 `reports/unit/*` 与 `reports/coverage/coverage-summary.json`；
   - 交付文档基线回填为 `1b87dd9`，数量更新为 90 文件 / 798 用例，覆盖率行 77.7% / 分支 68.05%；
   - E2E 浏览器范围：Chromium 全量 10 spec / 33 用例 + Firefox 冒烟 project（`npm run test:e2e:firefox`，匹配 `auth`/`pro-page`，2026-12-23 实测 6 passed）；WebKit 矩阵仍登记 FE-041。
4. **后续登记**：FE-041（P3）巨型 SFC 拆分与 E2E 浏览器矩阵扩展，状态「待规划」。

## 验证证据

| 命令 | 结果 |
| --- | --- |
| `npm run lint` | 0 error（存量仅 warn） |
| `npm run check:comments` | 通过（284 文件，文件头与导出符号注释齐全） |
| `npm run format:check` | 通过 |
| `npm run build`（vue-tsc --noEmit + vite build） | 通过 |
| `npx vitest run` / `npm run test:report` | 90 文件 / 798 用例全过，0 失败；行覆盖 77.7%、分支 68.05% |
| `bash scripts/governance/verify-docs.sh --strict` | 0 项问题 |
| `bash scripts/governance/audit-frontend-rules.sh --strict` | 通过 |
| `bash scripts/governance/check-arch-baseline.sh --strict` | 通过 |

## 影响面

- 无接口与路由变更；`logger.debug` 在生产环境静默，`logger.warn/error` 行为与原先 `console.warn/error` 一致（多统一前缀）。
- `renderHighlight` 输出与抽离前保持等价，仅新增安全单测锁定。

## 未验证项

- 本地 `npm audit` 因镜像源无 audit endpoint 未获得完整报告，改由 CI（默认 npm registry）的 `dependency-audit` job 产出；
- 未新增 Firefox/WebKit E2E project（环境未安装浏览器），登记 FE-041。

## 回滚方式

按提交分别 `git revert`：F1（工具链）、F2（logger 替换）、F3（高亮抽离与报告刷新）、文档基线提交；互不依赖业务语义。


## 补充（2026-12-23 整改缺口闭合）

- 生成型报告已移出版本库：`reports/unit/test-results.{json,xml}`、`reports/coverage/coverage-summary.json`、`reports/e2e/e2e-results.xml` 执行 `git rm --cached`（本地文件保留，继续由 `npm run test:report` / `npx playwright test` 生成）；`.gitignore` 改为仅放行 `reports/README.md` 与各分层目录 `.gitkeep`。
- CI `test` job 改为 `npm run test:report` 生成报告，并新增 `actions/upload-artifact@v4` 上传 `frontend-test-reports`（`reports/unit`、`reports/coverage`），与方案 F3「改 CI artifact 归档、不再跟踪裸生成物」一致。

- Prettier 门禁已全量覆盖：`prettier --write` 格式化 `src/**/*.{ts,vue}` 与 `e2e/**/*.ts`（178 文件仅格式变更），`format:check` 脚本扩为全量校验；`lint` 0 error、`check:comments` 通过、`build` 通过、`vitest` 90 文件 / 798 用例全过。
- Firefox 冒烟：`playwright.config.ts` 新增 `firefox` project（`testMatch: /(auth|pro-page)\.spec\.ts$/`），新增 `npm run test:e2e:firefox`；本机 `npx playwright install firefox` 后实测 `npx playwright test --project=firefox` **6 passed（40.6s）**。
