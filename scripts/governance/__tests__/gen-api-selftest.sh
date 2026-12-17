#!/usr/bin/env bash
# gen-api-from-routes.mjs 自测（2026-12-14 新增）
# ------------------------------------------------------------------
# 背景：本脚本从后端 API_ROUTES.md 推导「前端还缺哪些 API 封装」。
# 实现过程中踩到两个纯代码 bug，用本自测锁定回归：
#   1. **嵌套泛型漏检**：`get<PageResponse<AdminUser>>('/x')` 被 `/<[^>]*>/` 在第一个
#      `>` 截断，导致所有分页接口被误报「未封装」（覆盖率 56.4% → 修复后 64.0%）
#   2. **驼峰子串误匹配**：`sendAccountDeletionCode` 含 `account` 里的 `count`，
#      被 `/count/` 命中而误判为「查询类」
#
# 只在 mktemp 临时目录的合成数据上运行，不读真实后端仓、不改真实仓库。
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
GEN="$SCRIPT_DIR/build/gen-api-from-routes.mjs"

if [ ! -f "$GEN" ]; then
  echo "  [FAIL] 生成器不存在：$GEN"
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

PASS=0
FAIL=0

# 搭建合成「后端仓 + 前端仓」：$1=后端表格行 $2=前端 api 调用语句
setup() {
  rm -rf "$TMP/backend" "$TMP/frontend"
  mkdir -p "$TMP/backend/docs/03-api" "$TMP/frontend/scripts/build" "$TMP/frontend/src/api"
  # 复制被测生成器（保持与原仓同一份）
  cp "$GEN" "$TMP/frontend/scripts/build/"
  cat > "$TMP/frontend/package.json" <<'JSON'
{ "name": "fixture", "type": "module" }
JSON
  printf '%s\n' "$1" >> "$TMP/backend/docs/03-api/API_ROUTES.md"
  printf '%s\n' "$2" > "$TMP/frontend/src/api/probe.ts"
}

# 运行生成器：$1=期望退出码 $2=用例名 $3...=附加参数
run_case() {
  local expected="$1" name="$2"
  shift 2
  local out actual=0
  out="$(cd "$TMP/frontend" && node scripts/build/gen-api-from-routes.mjs --backend "$TMP/backend" "$@" 2>&1)" || actual=$?
  if [ "$actual" = "$expected" ]; then
    printf '  [OK]   %s（exit %s）\n' "$name" "$actual"
    PASS=$((PASS + 1))
  else
    printf '  [FAIL] %s：期望 exit %s，实际 exit %s\n' "$name" "$expected" "$actual"
    printf '%s\n' "$out" | sed 's/^/         /'
    FAIL=$((FAIL + 1))
  fi
}

# 断言输出含某串
expect_out() {
  local name="$1" needle="$2"
  shift 2
  local out
  out="$(cd "$TMP/frontend" && node scripts/build/gen-api-from-routes.mjs --backend "$TMP/backend" "$@" 2>&1)"
  if printf '%s' "$out" | grep -qF "$needle"; then
    printf '  [OK]   %s（输出含「%s」）\n' "$name" "$needle"
    PASS=$((PASS + 1))
  else
    printf '  [FAIL] %s：输出未含「%s」\n' "$name" "$needle"
    printf '%s\n' "$out" | sed 's/^/         /'
    FAIL=$((FAIL + 1))
  fi
}

echo "== gen-api-from-routes.mjs 自测 =="

echo "-- 1. 嵌套泛型：get<PageResponse<T>> 必须被识别为已封装 --"
setup '| GET | `/admin-api/v1/users` | `UserAdminRouter` | `UserAdminHandler.listUsers` | 分页查询用户 |' \
      "export function listUsers() { return get<PageResponse<AdminUser>>('/admin-api/v1/users') }"
run_case 0 "嵌套泛型调用被正确识别（--check 通过）" --check

echo "-- 2. 驼峰子串：sendAccountDeletionCode 不含 count 语义 --"
setup '| POST | `/api/v1/user/me/deletion-code` | `PublicApiRouter` | `UserHandler.sendAccountDeletionCode` | 发送验证码 |' \
      "export function unrelated() { return get('/api/v1/other') }"
expect_out "deletion-code 归类为创建而非查询" "创建：POST /api/v1/user/me/deletion-code" --emit

echo "-- 3. 真正的缺口（后端有、前端无）必须报出来 --"
setup '| GET | `/api/v1/missing/thing` | `R` | `H.listMissing` | 该端点前端未封装 |' \
      "export function unrelated() { return get('/api/v1/other') }"
run_case 1 "未封装端点在 --check 下 exit 1" --check

echo "-- 4. 无 handler 信息时退回方法+路径判定 --"
setup '| GET | `/api/v1/foo` | `R` | | 无 handler |' \
      "export function probe() { return get('/api/v1/foo') }"
run_case 0 "无 handler 也可正确比对（--check 通过）" --check

echo "-- 5. 模板字符串路径的占位符归一化 --"
# 注意：${id} 在 bash 双引号里会被展开，此处用单引号 + 变量拼接避免
DEPT_FILE_LINE='export function f(id: number) { return put(`/admin-api/v1/users/'
DEPT_FILE_LINE+='${id}/status`, {}) }'
setup '| PUT | `/admin-api/v1/users/{id}/status` | `R` | `H.updateStatus` | 改状态 |' "$DEPT_FILE_LINE"
run_case 0 "模板字符串占位符与后端 {id} 归一化后匹配" --check

echo "-- 6. 合并多方法行（POST/GET）展开为两个端点 --"
setup '| POST/GET | `/api/v2/platform/tenants` | `R` | `H.listTenants` | 查询/创建 |' \
      "export function a() { return get('/api/v2/platform/tenants') }"
expect_out "合并行展开后统计到 2 个端点" "1 行 / 2 个端点"
run_case 1 "只封装 GET 时仍缺 POST（--check exit 1）" --check

echo "-- 7. 后端仓不存在时 SKIP 而非失败 --"
rm -rf "$TMP/backend"
local_out="$(cd "$TMP/frontend" && node scripts/build/gen-api-from-routes.mjs --backend "$TMP/nonexistent" --check 2>&1)"; rc=$?
if [ "$rc" = "0" ] && printf '%s' "$local_out" | grep -q "SKIP"; then
  printf '  [OK]   后端仓不可达时 SKIP 且 exit 0\n'
  PASS=$((PASS + 1))
else
  printf '  [FAIL] 后端仓不可达时应 SKIP 且 exit 0（实际 exit %s）\n' "$rc"
  FAIL=$((FAIL + 1))
fi

echo
if [ "$FAIL" -eq 0 ]; then
  printf '  自测通过（%s 项）\n' "$PASS"
  exit 0
fi
printf '  自测失败：%s 项通过，%s 项失败\n' "$PASS" "$FAIL"
exit 1
