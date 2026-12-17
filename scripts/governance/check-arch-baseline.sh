#!/usr/bin/env bash
# 架构基线校验（apex-admin-web，2026-12-14 新增）
# ------------------------------------------------------------------
# 断言（全部只读扫描，不改文件、不启动服务）：
#   1) 基线声明文件存在且为合法 JSON
#   2) 前端：schema 渲染器文件齐全；schemaConsumers 中的页面真实存在且确实引用 ProPage
#   3) 前端：页面总数 / 行数 / 样板计数与基线一致（漂移即提示，防止「无声增长」）
#   4) 后端：六上下文组件模块存在；layersPresent 声明的四层目录齐全
#   5) 后端：interfacesPlacement=component 的上下文必须在组件内存在 interfaces；
#            =service 的上下文必须在组件内「不存在」interfaces 且在运行模块内存在
#   6) 后端：interfaces-enabled 死配置与基线一致（基线声明 effective=false 时，
#            配置类内不得出现扫描该包的代码）
#   7) 后端：迁移脚本数量与基线一致
#
# 后端口径：基线 backend.repoPath 默认为 ../apex-scaffold。
#   该路径不存在时，第 4-7 项整体输出 SKIP 并以 0 退出——保证前端仓独立 CI 可运行，
#   同时 SKIP 原因会显式打印，不会被误读成「校验通过」。
#
# 用法：bash scripts/governance/check-arch-baseline.sh [--strict]
#   默认：发现问题仅警告，退出码 0；--strict：发现问题退出码 1
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 2

STRICT=0
[ "${1:-}" = "--strict" ] && STRICT=1
ROOT="$(pwd)"
BASELINE="$ROOT/config/architecture-baseline.json"

FAIL=0
SKIP=0
pass() { printf '  [OK]   %s\n' "$1"; }
warn() { printf '  [WARN] %s\n' "$1"; FAIL=$((FAIL + 1)); }
skip() { printf '  [SKIP] %s\n' "$1"; SKIP=$((SKIP + 1)); }
info() { printf '         %s\n' "$1"; }

echo "== 0. 基线声明文件 =="
if [ ! -f "$BASELINE" ]; then
  warn "缺少基线文件 config/architecture-baseline.json"
  echo
  echo "  发现 ${FAIL} 项"
  [ "$STRICT" -eq 1 ] && exit 1
  exit 0
fi
if ! python3 -c "import json,sys; json.load(open(sys.argv[1]))" "$BASELINE" 2>/dev/null; then
  warn "基线文件不是合法 JSON，无法继续校验"
  echo
  echo "  发现 ${FAIL} 项"
  [ "$STRICT" -eq 1 ] && exit 1
  exit 0
fi
pass "基线文件存在且为合法 JSON"

# 统一由 Python 读取基线并输出 shell 可 eval 的赋值，避免手写 JSON 解析
emit() {
  python3 - "$BASELINE" "$1" <<'PY'
import json, sys
path, query = sys.argv[1], sys.argv[2]
data = json.load(open(path))
node = data
for part in query.split('.'):
    if part == '':
        continue
    if isinstance(node, list):
        node = node[int(part)]
    else:
        node = node.get(part, '')
if isinstance(node, bool):
    print('true' if node else 'false')
elif isinstance(node, (int, float)):
    print(node)
elif isinstance(node, list):
    for item in node:
        print(item)
else:
    print(node)
PY
}

echo "== 1. 前端：schema 渲染器与消费者 =="
RENDERER_MISS=""
while IFS= read -r f; do
  [ -n "$f" ] || continue
  [ -f "$ROOT/$f" ] || RENDERER_MISS="$RENDERER_MISS $f"
done < <(emit frontend.schemaRenderer.files)
if [ -z "$RENDERER_MISS" ]; then
  pass "schema 渲染器文件齐全"
else
  warn "schema 渲染器缺文件：${RENDERER_MISS}"
fi

CONSUMER_MISS=""
CONSUMER_NOIMPORT=""
while IFS= read -r f; do
  [ -n "$f" ] || continue
  if [ ! -f "$ROOT/$f" ]; then
    CONSUMER_MISS="$CONSUMER_MISS $f"
  elif ! grep -q "ProPage" "$ROOT/$f"; then
    CONSUMER_NOIMPORT="$CONSUMER_NOIMPORT $f"
  fi
done < <(emit frontend.schemaRenderer.consumers)
if [ -z "$CONSUMER_MISS" ] && [ -z "$CONSUMER_NOIMPORT" ]; then
  pass "schema 消费者页面真实存在且引用 ProPage"
else
  [ -n "$CONSUMER_MISS" ] && warn "基线登记的消费者页面不存在：${CONSUMER_MISS}"
  [ -n "$CONSUMER_NOIMPORT" ] && warn "基线登记的消费者页面未引用 ProPage：${CONSUMER_NOIMPORT}"
fi

SAMPLE_MISS=""
while IFS= read -r f; do
  [ -n "$f" ] || continue
  [ -f "$ROOT/$f" ] || SAMPLE_MISS="$SAMPLE_MISS $f"
done < <(emit frontend.schemaRenderer.samples)
if [ -z "$SAMPLE_MISS" ]; then
  pass "schema 配置样例齐全"
else
  warn "schema 配置样例缺文件：${SAMPLE_MISS}"
fi

echo "== 2. 前端：规模与样板计数漂移 =="
ACTUAL_PAGES=$(find src/views -name '*.vue' 2>/dev/null | wc -l | tr -d ' ')
BASE_PAGES=$(emit frontend.pagesTotal)
if [ "$ACTUAL_PAGES" = "$BASE_PAGES" ]; then
  pass "页面总数一致（${ACTUAL_PAGES}）"
else
  info "页面总数基线 ${BASE_PAGES}，实测 ${ACTUAL_PAGES}（页面增删后请同步基线）"
  warn "页面总数漂移"
fi

ACTUAL_COLS=$(grep -rho '<el-table-column' src/views 2>/dev/null | wc -l | tr -d ' ')
BASE_COLS=$(emit frontend.boilerplate.elTableColumn)
if [ "$ACTUAL_COLS" = "$BASE_COLS" ]; then
  pass "el-table-column 计数一致（${ACTUAL_COLS}）"
else
  info "el-table-column 基线 ${BASE_COLS}，实测 ${ACTUAL_COLS}"
  warn "el-table-column 计数漂移（模板化应使其单调下降；上升说明新增了手写表格）"
fi

echo "== 3. 后端：上下文四层落位 =="
BACKEND_REPO="$(emit backend.repoPath)"
BACKEND_ABS="$(cd "$ROOT" && cd "$(dirname "$BACKEND_REPO")" 2>/dev/null && pwd)/$(basename "$BACKEND_REPO")"
if [ ! -d "$BACKEND_ABS" ]; then
  skip "后端仓不存在（${BACKEND_REPO}），跳过全部后端校验"
  info "原因：前端仓独立检出时无同级后端仓；SKIP 不代表后端校验通过"
else
  pass "后端仓可达：${BACKEND_ABS}"

  # 3.1 六上下文：模块存在 + 四层目录齐全
  CTX_COUNT=$(emit backend.contexts | wc -l | tr -d ' ')
  IDX=0
  while [ "$IDX" -lt "$CTX_COUNT" ]; do
    CTX_ID=$(emit "backend.contexts.${IDX}.id")
    MODULE=$(emit "backend.contexts.${IDX}.componentModule")
    PKG=$(emit "backend.contexts.${IDX}.packagePrefix")
    PLACEMENT=$(emit "backend.contexts.${IDX}.interfacesPlacement")

    MOD_DIR="$BACKEND_ABS/$MODULE"
    if [ ! -d "$MOD_DIR" ]; then
      warn "[$CTX_ID] 组件模块不存在：${MODULE}"
      IDX=$((IDX + 1))
      continue
    fi

    # 逐层校验 layersPresent
    # 子域上下文（如 integration 的 connector/device）的四层位于 <pkg>/<subdomain>/<layer>；
    # 其余上下文位于 <pkg>/<layer>。两种布局都要真实校验目录存在，不能退化为「包根存在即通过」。
    LAYER_MISS=""
    while IFS= read -r layer; do
      [ -n "$layer" ] || continue
      if [ ! -d "$MOD_DIR/src/main/java/$PKG/$layer" ] && \
         [ ! -d "$MOD_DIR/src/main/java/$PKG/connector/$layer" ] && \
         [ ! -d "$MOD_DIR/src/main/java/$PKG/device/$layer" ]; then
        LAYER_MISS="$LAYER_MISS $layer"
      fi
    done < <(emit "backend.contexts.${IDX}.layersPresent")
    if [ -n "$LAYER_MISS" ]; then
      warn "[$CTX_ID] 声明存在的层缺失：${LAYER_MISS}"
    else
      pass "[$CTX_ID] 四层声明与目录一致"
    fi

    # interfaces 落位一致性
    # 子域上下文（如 integration 的 connector/device）的协议层位于 <pkg>/<subdomain>/interfaces，
    # 不在包根；两种位置都算「在组件内」。
    INTERFACES_DIRS=$(find "$MOD_DIR/src/main/java/$PKG" -maxdepth 2 -type d -name interfaces 2>/dev/null)
    if [ "$PLACEMENT" = "component" ]; then
      if [ -n "$INTERFACES_DIRS" ]; then
        SUB_COUNT=$(printf '%s\n' "$INTERFACES_DIRS" | wc -l | tr -d ' ')
        pass "[$CTX_ID] interfaces 在组件内（与基线一致，${SUB_COUNT} 处${SUB_COUNT:+，含子域}）"
      else
        warn "[$CTX_ID] 基线声明 interfaces 在组件内，但目录不存在"
      fi
    elif [ "$PLACEMENT" = "service" ]; then
      if [ -n "$INTERFACES_DIRS" ]; then
        warn "[$CTX_ID] 基线声明 interfaces 在运行模块，但组件内出现了 interfaces 目录（落位漂移）"
      else
        SERVICE_ROUTER=$(find "$BACKEND_ABS/apex-services-bom" -path "*${CTX_ID}*" -type d -name interfaces -not -path '*/target/*' 2>/dev/null | head -1)
        if [ -n "$SERVICE_ROUTER" ]; then
          pass "[$CTX_ID] interfaces 在运行模块（与基线一致）"
        else
          info "[$CTX_ID] 未在运行模块内找到 interfaces 目录；若该上下文确无协议层，请在基线登记 layersPresent 排除该项"
          warn "[$CTX_ID] interfaces 落位无法确认"
        fi
      fi
    else
      warn "[$CTX_ID] interfacesPlacement 取值非法：${PLACEMENT}（只允许 component / service）"
    fi

    # 迁移脚本数量
    MIG_PATH=$(emit "backend.contexts.${IDX}.migrationPath")
    MIG_EXPECT=$(emit "backend.contexts.${IDX}.migrationScripts")
    if [ -n "$MIG_PATH" ] && [ -d "$BACKEND_ABS/$MIG_PATH" ]; then
      MIG_ACTUAL=$(ls "$BACKEND_ABS/$MIG_PATH" 2>/dev/null | wc -l | tr -d ' ')
      if [ "$MIG_ACTUAL" = "$MIG_EXPECT" ]; then
        pass "[$CTX_ID] 迁移脚本数一致（${MIG_ACTUAL}）"
      else
        info "[$CTX_ID] 迁移脚本基线 ${MIG_EXPECT}，实测 ${MIG_ACTUAL}"
        warn "[$CTX_ID] 迁移脚本数漂移"
      fi
    fi
    IDX=$((IDX + 1))
  done

  echo "== 4. 后端：interfaces-enabled 死配置 =="
  SW_COUNT=$(emit backend.interfacesEnabledSwitches | wc -l | tr -d ' ')
  SI=0
  while [ "$SI" -lt "$SW_COUNT" ]; do
    SW_MODULE=$(emit "backend.interfacesEnabledSwitches.${SI}.module")
    SW_NAME=$(emit "backend.interfacesEnabledSwitches.${SI}.switch")
    SW_FILE=$(emit "backend.interfacesEnabledSwitches.${SI}.configClass")
    SW_EFFECTIVE=$(emit "backend.interfacesEnabledSwitches.${SI}.effective")

    SW_ABS="$BACKEND_ABS/$SW_FILE"
    if [ ! -f "$SW_ABS" ]; then
      warn "[$SW_MODULE] 配置类不存在：${SW_FILE}"
    elif [ "$SW_EFFECTIVE" = "false" ]; then
      # 基线声明为死配置：配置类内部不得真的扫描 interfaces 包
      if grep -qE 'ComponentScan\([^)]*basePackages\s*=\s*"[^"]*interfaces' "$SW_ABS" 2>/dev/null; then
        warn "[$SW_MODULE] ${SW_NAME} 基线声明为死配置，但配置类已开始扫描 interfaces 包（请评审并更新基线）"
      else
        pass "[$SW_MODULE] ${SW_NAME} 与基线一致（当前为空实现）"
      fi
    else
      pass "[$SW_MODULE] ${SW_NAME} 基线声明为有效开关"
    fi
    SI=$((SI + 1))
  done

  echo "== 5. 后端：ArchUnit 守卫文件 =="
  ARCH_MISS=""
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    [ -f "$BACKEND_ABS/$f" ] || ARCH_MISS="$ARCH_MISS $(basename "$f")"
  done < <(emit backend.archUnitGuards)
  if [ -z "$ARCH_MISS" ]; then
    pass "ArchUnit 守卫文件齐全"
  else
    warn "ArchUnit 守卫文件缺失：${ARCH_MISS}"
  fi
fi

echo
if [ "$FAIL" -eq 0 ]; then
  echo "  架构基线校验通过（0 项问题，${SKIP} 项 SKIP）"
  exit 0
fi
echo "  发现 ${FAIL} 项问题（${SKIP} 项 SKIP）"
[ "$STRICT" -eq 1 ] && exit 1
exit 0
