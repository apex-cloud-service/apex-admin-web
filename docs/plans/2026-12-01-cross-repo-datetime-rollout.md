# 跨仓 datetime 改造与 V92 收敛执行计划

> 归档说明：原为 ZCode 会话计划缓存（`.zcode/plans/`，私有目录不入库）。
> 按 AGENTS.md §0.3/§0.1 治理要求，计划正文归位到 `docs/plans/`。
> 跨仓关系：前端 FE-035 / FE-034，后端 BE-078 / BE-073 / BE-063。

## Context
上一轮已完成 auth V66（MySQL 23 列 `TIMESTAMP`→`DATETIME`）与前后端 `datetime` 兼容接口，但留下两项阻断：system V91 的 5 张旧 OAuth2 表仍有 19 个 `TIMESTAMP` 列，且真实网关联调未通过。业主已选定**走 BE-073 V92 退役旧表**，并要求**同步改前端「OAuth2配置」页签**。本计划关闭这两项。

## 已核实前提
- `apex-scaffold` 主仓 `dev`、隔离分支、本地 `origin/dev` 均为 `4eeda335`；V92 只在主仓工作区与 `target` 中存在，**未提交**，BE-073 状态仍为「待复核，独立 R5 待指派」。
- V92 会 DROP 五张目标表 + `v_token_health` 视图、4 张认证残留表；`OAuth2RouterConfig` 的 `system-oauth2-endpoints` 在主仓已翻转为 `matchIfMissing=false`，隔离工作区仍是 `true`。
- 前端 `views/system/auth/index.vue` 的「OAuth2配置」页签调用 `/admin-api/v1/auth/config/oauth2/clients`，后端读 `oauth2_registered_client`；`/api/v1/open-apps/**` 已是开放应用管理面，auth 侧仅提供 `/internal/v1/open-apps/**`。
- 交付基线差异：隔离工作区缺 V92 与开关翻转，需把它们并入本任务写入范围，而不是改主仓。

## 实施
1. **接管 BE-073 的 system 收敛到本任务范围。** 在主仓与隔离工作区核对 V92 的 MySQL/PostgreSQL 脚本一致性，把 V92 与 `OAuth2RouterConfig` 开关翻转（两处 `matchIfMissing`）纳入 BE-078 写入范围；不修改历史迁移、不执行 `repair`。更新任务卡：BE-078 扩为「auth V66 + system V92 退役 + 接口兼容 + 前端页签」，续租并由独立 R5 复核最终 diff。
2. **system 终态门禁。** 新增真实双库迁移测试（仿 `AuthDatetimeMigrationIntegrationTest` 的 `filesystem:` 定位），验证 V91 存量库跑 V92 后：五张表与 `v_token_health` 不存在、`information_schema` 中该类业务 `TIMESTAMP` 列为 0、`flyway_schema_history` 连续到 92 且 checksum 未变、重复 `migrate` 零动作；PostgreSQL 仅验证对象消失、保留原生 `timestamp` 不加改型。补 V92 幂等（`IF EXISTS`）与「已应用 V92 再跑」用例。
3. **前端页签改造。** 把 `views/system/auth` 的「OAuth2配置」页签改为只读下线提示（保留历史数据入口说明、移除读写按钮），或在确认 `/api/v1/open-apps/**` 语义后改为跳转开放平台页；同步 `src/api/auth-config.ts` 的 `listOAuth2Clients` 等函数标注弃用、`docs/api/README.md` 契约说明与测试。移除后端 `AuthConfigRouter` 的 OAuth2 客户端别名路由前先确认无其他消费者；若不删路由则保持只读并在 V92 后由 `OAuth2RouterConfig` 开关关闭。
4. **补齐隔离联调。** 修正上一轮三类启动缺陷并复跑：网关 `GATEWAY_DB_*` R2DBC 指向隔离库、auth `spring.r2dbc` 与 JDBC 同库、system `APEX_DATA_ENCRYPTION_KEY`/`SECURITY_CONFIG_ENCRYPTION_KEY` 32 字节、auth 临时 RSA 密钥；用已校验的产物副本启动，不边构建边跑。定位 auth 403（IP 访问控制在 V62 表缺失或查询异常时 fail-closed）与网关 503 后，再跑登录、刷新、会话日期字段、日志查询与办公时间查询。
5. **门禁与文档。** `check-flyway-timestamp-usage.sh` 增加「V92 后 system 终态零列」的可复跑验收入口（真实库，不靠静态扫描）；更新 `docs/05-operations/ci-cd-y2038-integration.md`、`docs/03-api/API_ROUTES.md`、两仓 `docs/records/`、台账与任务盘；两仓 `verify-docs.sh --strict`。

## 验证
- **数据库：**隔离 MySQL/PostgreSQL 跑 V1→V92 全链与 V91→V92 升级，核验对象、列类型、历史 checksum、重复执行；旧数据行数对账（被删表按业主确认的「无业务存量」验收口径）。
- **后端：**`mvnd -pl :apex-system,:apex-auth-service,:apex-office-service,:apex-gateway -am verify`（修掉 spotless 格式违规，上一轮 `AuthDatetimeMigrationIntegrationTest` 仅格式化失败）；定向 `AuthDatetimeMigrationIntegrationTest`、`SessionHandlerIntegrationTest`、`TokenRevocationFeedTest`、`GatewayRouteProfileConfigTest`、新增 system V92 测试。
- **前端：**`npx vitest run`、`npm run build`、`npm run test:e2e -- --workers=1`，新增页签回归；确认 `reports/e2e/e2e-results.xml` 与 HEAD 一致。
- **真实链路：**隔离网关登录→刷新→`/auth/v1/sessions/statistics`（`datetime` 与 `timestamp` 等值）→日志查询→办公日历 range；失败项单独登记，不以打桩结果代替。
- 仍不提交、不推送、不部署到生产；交付时给出实际迁移对象、测试证据、未验证项与回滚方式（代码 `git revert`，已执行 DDL 以备份恢复）。