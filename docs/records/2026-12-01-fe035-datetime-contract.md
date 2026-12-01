# FE-035 · 日期时间响应兼容迁移记录

- 基线：`b33414f9cb49713100efb22b473556b63d211f12`，工作区 `zcode/FE-035-datetime`，不包含原工作区 FE-034 的未提交改动。关联 BE-078。
- 改动：日志类型与页面优先读取 `datetime`，旧 `timestamp` 回退；日志查询参数、原显示精度、分页不变。增加监控和会话统计类型，并同步 API 目录。
- 验证：`TZ=Asia/Shanghai npx vitest run` 68 文件 / 594 项通过；`npm run build` 通过；原 Playwright 串行 14 项（11 项首跑通过、3 项重试通过）；新增 `log-datetime.spec.ts` 独立串行禁重试 1 项通过，覆盖两个响应键、上海时区跨午夜、毫秒、详情和筛选参数。
- 回滚：撤销本次前端增量即可；后端仍返回原字段。未提交、推送或部署，不把打桩 E2E 视为真实网关联调。
- 独立 R5 最终静态复核 `APPROVE_WITH_NITS`，必修项已关闭；结论不等于发布审批。

## 追加：OAuth2 配置页签下线（同步 BE-078 V92 收敛）

- system 库 V92 退役 `oauth2_registered_client` 等历史表后，`system/auth` 的「OAuth2配置」页签改为只读迁移提示（指向「开放平台 - 开放应用」），移除列表加载、新增/编辑/删除弹窗与对应 API 调用；`src/api/auth-config.ts` 的 `listOAuth2Clients`/`createOAuth2Client`/`updateOAuth2Client`/`deleteOAuth2Client` 标注 `@deprecated` 并保留给临时恢复开关的环境。
- 验证：`npx vue-tsc --noEmit` 通过；新增 `e2e/auth-oauth2-retired.spec.ts` 断言页签仅显示迁移提示、无「新增客户端」按钮、运行期不请求退役端点，与 `log-datetime.spec.ts` 同串行执行 2/2 通过。
