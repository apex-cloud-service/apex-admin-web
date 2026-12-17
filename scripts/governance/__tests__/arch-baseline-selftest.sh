#!/usr/bin/env bash
# 架构基线校验脚本自测（2026-12-14 新增）
# ------------------------------------------------------------------
# 原则：只在临时目录的合成仓库里跑，绝不触碰真实仓库的 config/ 与 src/。
#
# 覆盖用例：
#   1) 基线文件缺失      → --strict exit 1
#   2) 基线文件非法 JSON → --strict exit 1
#   3) 正常基线 + 齐全页面 → --strict exit 0
#   4) 消费者页面缺失    → --strict exit 1
#   5) 消费者页面存在但未引用 ProPage → --strict exit 1
#   6) 页面总数漂移      → --strict exit 1
#   7) 后端仓不存在      → --strict exit 0 且输出 SKIP（不得假失败）
#   8) 默认模式（无 --strict）发现问题仍 exit 0
#
# 用法：bash scripts/governance/__tests__/arch-baseline-selftest.sh
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHECKER="$SCRIPT_DIR/check-arch-baseline.sh"

if [ ! -f "$CHECKER" ]; then
  echo "  [FAIL] 校验脚本不存在：$CHECKER"
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

PASS=0
FAIL=0

# 在临时目录搭建「最小可校验」的前端仓骨架
# 结构：<tmp>/repo/scripts/governance/check-arch-baseline.sh
#       <tmp>/repo/config/architecture-baseline.json
#       <tmp>/repo/src/components/pro/{ProPage,ProTable,ProForm,ProSearch}.vue + schema.ts + samples/*
#       <tmp>/repo/src/views/<pages>
setup_fixture() {
  rm -rf "$TMP/repo"
  local repo="$TMP/repo"
  mkdir -p "$repo/scripts/governance" "$repo/config"
  mkdir -p "$repo/src/components/pro/samples"
  mkdir -p "$repo/src/views/system/config" "$repo/src/views/knowledge/space"

  # 校验脚本拷贝（保证被测对象就是仓库内那一份）
  cp "$CHECKER" "$repo/scripts/governance/check-arch-baseline.sh"

  # 渲染器文件
  for f in ProPage.vue ProTable.vue ProForm.vue ProSearch.vue schema.ts; do
    : > "$repo/src/components/pro/$f"
  done
  # 样例文件
  : > "$repo/src/components/pro/samples/tenant-lifecycle.schema.ts"
  : > "$repo/src/components/pro/samples/login-log.schema.ts"

  # 消费者页面（真实引用 ProPage）
  printf '<template><ProPage :schema="s" /></template>\n' > "$repo/src/views/system/config/index.vue"
  printf '<template><ProPage :schema="s" /></template>\n' > "$repo/src/views/knowledge/space/index.vue"

  # 页面总数基线 = 2，样板计数 = 0
  write_baseline "$repo" 2 0
}

# 写基线：$1=repo $2=pagesTotal $3=elTableColumn
# backend.repoPath 指向不存在的路径，使后端校验走 SKIP 分支
write_baseline() {
  local repo="$1" pages="$2" cols="$3"
  cat > "$repo/config/architecture-baseline.json" <<JSON
{
  "schemaVersion": 1,
  "backend": {
    "repoPath": "../nonexistent-backend",
    "contexts": [],
    "interfacesEnabledSwitches": [],
    "archUnitGuards": []
  },
  "frontend": {
    "pagesTotal": ${pages},
    "schemaRenderer": {
      "files": [
        "src/components/pro/ProPage.vue",
        "src/components/pro/ProTable.vue",
        "src/components/pro/ProForm.vue",
        "src/components/pro/ProSearch.vue",
        "src/components/pro/schema.ts"
      ],
      "consumers": [
        "src/views/system/config/index.vue",
        "src/views/knowledge/space/index.vue"
      ],
      "samples": [
        "src/components/pro/samples/tenant-lifecycle.schema.ts",
        "src/components/pro/samples/login-log.schema.ts"
      ]
    },
    "boilerplate": { "elTableColumn": ${cols} }
  }
}
JSON
}

# 构造带 1 个上下文的后端基线声明（依赖注入到 write_baseline 产出的文件）
write_backend_baseline() {
  local backend="$1"
  python3 - "$TMP/repo/config/architecture-baseline.json" <<PY2
import json, sys
path = sys.argv[1]
d = json.load(open(path))
d['backend']['contexts'] = [{
  "id": "demo",
  "componentModule": "apex-components-parent/apex-demo",
  "packagePrefix": "com/apex/scaffold/demo",
  "layersPresent": ["domain", "application", "infrastructure"],
  "interfacesPlacement": "component",
  "runModules": ["apex-demo-service"]
}]
d['backend']['interfacesEnabledSwitches'] = []
d['backend']['archUnitGuards'] = []
json.dump(d, open(path, 'w'), ensure_ascii=False)
PY2
}

# 执行校验：$1=期望退出码 $2=用例名 $3..=附加参数
run_case() {
  local expected="$1" name="$2"
  shift 2
  local out actual=0
  out="$(cd "$TMP/repo" && bash scripts/governance/check-arch-baseline.sh "$@" 2>&1)" || actual=$?
  if [ "$actual" = "$expected" ]; then
    printf '  [OK]   %s（exit %s）\n' "$name" "$actual"
    PASS=$((PASS + 1))
  else
    printf '  [FAIL] %s：期望 exit %s，实际 exit %s\n' "$name" "$expected" "$actual"
    printf '%s\n' "$out" | sed 's/^/         /'
    FAIL=$((FAIL + 1))
  fi
}

# 断言输出含某字符串：$1=用例名 $2=期望子串 $3..=附加参数
run_case_expect_output() {
  local name="$1" needle="$2"
  shift 2
  local out actual=0
  out="$(cd "$TMP/repo" && bash scripts/governance/check-arch-baseline.sh "$@" 2>&1)" || actual=$?
  if printf '%s' "$out" | grep -qF "$needle"; then
    printf '  [OK]   %s（输出含「%s」）\n' "$name" "$needle"
    PASS=$((PASS + 1))
  else
    printf '  [FAIL] %s：输出未含「%s」\n' "$name" "$needle"
    printf '%s\n' "$out" | sed 's/^/         /'
    FAIL=$((FAIL + 1))
  fi
}

echo "== 架构基线校验脚本自测 =="

echo "-- 1. 基线文件缺失 --"
setup_fixture
rm -f "$TMP/repo/config/architecture-baseline.json"
run_case 1 "缺基线文件在 --strict 下失败" --strict

echo "-- 2. 基线文件非法 JSON --"
setup_fixture
printf '{ this is not json }\n' > "$TMP/repo/config/architecture-baseline.json"
run_case 1 "非法 JSON 在 --strict 下失败" --strict

echo "-- 3. 正常基线 --"
setup_fixture
run_case 0 "齐全骨架在 --strict 下通过" --strict

echo "-- 4. 消费者页面缺失 --"
setup_fixture
rm -f "$TMP/repo/src/views/system/config/index.vue"
write_baseline "$TMP/repo" 1 0
run_case 1 "消费者页面缺失在 --strict 下失败" --strict

echo "-- 5. 消费者页面未引用 ProPage --"
setup_fixture
printf '<template><div /></template>\n' > "$TMP/repo/src/views/system/config/index.vue"
run_case 1 "消费者页面未引用 ProPage 在 --strict 下失败" --strict

echo "-- 6. 页面总数漂移 --"
setup_fixture
write_baseline "$TMP/repo" 99 0
run_case 1 "页面总数与基线不符在 --strict 下失败" --strict

echo "-- 7. 后端仓不存在时输出 SKIP 且不假失败 --"
setup_fixture
run_case 0 "后端仓缺失在 --strict 下仍通过" --strict
run_case_expect_output "后端仓缺失输出 SKIP 原因" "[SKIP]" --strict

echo "-- 8. 默认模式（无 --strict）发现问题仍 exit 0 --"
setup_fixture
rm -f "$TMP/repo/src/views/system/config/index.vue"
write_baseline "$TMP/repo" 1 0
run_case 0 "非 strict 模式缺消费者页面不阻断"

echo "-- 9. 样例文件缺失 --"
setup_fixture
rm -f "$TMP/repo/src/components/pro/samples/login-log.schema.ts"
run_case 1 "样例文件缺失在 --strict 下失败" --strict

echo "-- 10. 后端四层目录缺失（回归：包根存在不等于四层齐全） --"
setup_fixture
# 构造最小后端仓：1 个上下文模块，包根存在但 domain/application/infrastructure 缺失
BACKEND="$TMP/backend"
mkdir -p "$BACKEND/apex-components-parent/apex-demo/src/main/java/com/apex/scaffold/demo"
write_backend_baseline "$BACKEND"
python3 - "$TMP/repo/config/architecture-baseline.json" "$BACKEND" <<'PY2'
import json, sys
d = json.load(open(sys.argv[1]))
d['backend']['repoPath'] = sys.argv[2]
json.dump(d, open(sys.argv[1], 'w'), ensure_ascii=False)
PY2
run_case 1 "包根存在但四层目录缺失在 --strict 下失败" --strict
mkdir -p "$BACKEND/apex-components-parent/apex-demo/src/main/java/com/apex/scaffold/demo/domain"
mkdir -p "$BACKEND/apex-components-parent/apex-demo/src/main/java/com/apex/scaffold/demo/application"
mkdir -p "$BACKEND/apex-components-parent/apex-demo/src/main/java/com/apex/scaffold/demo/infrastructure"
run_case_expect_output "三层补齐后四层校验通过" "[demo] 四层声明与目录一致" --strict

echo
if [ "$FAIL" -eq 0 ]; then
  printf '  自测通过（%s 项）\n' "$PASS"
  exit 0
fi
printf '  自测失败：%s 项通过，%s 项失败\n' "$PASS" "$FAIL"
exit 1
