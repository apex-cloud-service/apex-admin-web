<!--
感谢提交 Pull Request！合并前请完成以下检查清单。
-->

## 变更类型

- [ ] Bug 修复
- [ ] 新功能
- [ ] 重构
- [ ] 文档更新
- [ ] 治理 / 脚本
- [ ] 其他（请说明）：

## 变更说明

<!-- 简要描述本次变更的目的、影响的模块与页面 -->

## 前端检查清单

- [ ] `npm run build` 通过（含 `vue-tsc --noEmit` 严格类型检查）
- [ ] `npx vitest run` 通过；涉及公共工具/请求层时已补测试
- [ ] `npm run test:e2e` 通过（涉及路由、认证、分页、工作流、办公主链路时必跑）
- [ ] `npm run check:registry` 通过（新增菜单页已在 `src/router/dynamic.ts` 的 `VIEW_REGISTRY` 登记）
- [ ] `bash scripts/governance/verify-docs.sh --strict` 0 项
- [ ] `bash scripts/governance/check-doc-refs.sh --strict` 0 项
- [ ] `bash scripts/governance/audit-frontend-rules.sh --strict` 无阻断
- [ ] 文档已同步（接口 → `docs/03-api/README.md`；页面/路由 → `AGENTS.md` 与 `docs/02-architecture/auth-and-routing.md`；发版 → `CHANGELOG.md`）
- [ ] `docs/reference/ai-knowledge/04-change-memory.md` 已追加台账条目，提交信息末行含 `memory: 04-change-memory.md#<条目>`

## 通用检查

- [ ] 未新增 `any`；确需时已注释说明原因
- [ ] 页面未新建 Axios 实例，统一走 `src/utils/request.ts`
- [ ] 会话读写只经 `src/utils/auth.ts`
- [ ] 未改动与本次任务无关的文件（无顺手重构）
- [ ] 文档治理与功能改动未混在同一提交
- [ ] `git diff --check` 无空白错误
