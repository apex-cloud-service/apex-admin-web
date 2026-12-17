#!/usr/bin/env bash
# check-doc-refs.py 自测（2026-12-14 新增）
# ------------------------------------------------------------------
# 背景：该检查器早期只取 `git ls-files`（已跟踪文件），导致**新增但未 add 的文档**
# 完全不在扫描范围内。2026-12-14 评审文档落地时，specs 里 5 处漏写 `../` 的
# 真实断链因此被漏报，`--strict` 仍报 0 项（假通过）。
#
# 本自测锁定三件事：
#   1. 未跟踪文件里的断链**必须**被检出（回归上述缺陷）
#   2. 已跟踪文件的断链照常检出
#   3. 合规链接不误报
#
# 只在 mktemp 临时 git 仓库内运行，不触碰真实仓库。
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHECKER="$SCRIPT_DIR/check-doc-refs.py"

if [ ! -f "$CHECKER" ]; then
  echo "  [FAIL] 检查器不存在：$CHECKER"
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

PASS=0
FAIL=0

setup_repo() {
  rm -rf "$TMP/repo"
  mkdir -p "$TMP/repo/docs/specs" "$TMP/repo/docs/plans" "$TMP/repo/scripts/governance"
  cd "$TMP/repo" || exit 2
  git init -q
  git config user.email selftest@example.com
  git config user.name selftest
  git config core.hooksPath /dev/null
  printf '# 目标\n' > docs/plans/real.md
  # 已跟踪文件：一个立即会被提交的基准文件
  printf '# 基准\n\n[正确链接](../plans/real.md)\n' > docs/specs/tracked-ok.md
  git add -A
  git commit -qm fixture
}

# 运行检查器：$1=期望退出码 $2=用例名
run_case() {
  local expected="$1" name="$2"
  local out actual=0
  out="$(cd "$TMP/repo" && python3 "$CHECKER" "$TMP/repo" 1 2>&1)" || actual=$?
  if [ "$actual" = "$expected" ]; then
    printf '  [OK]   %s（exit %s）\n' "$name" "$actual"
    PASS=$((PASS + 1))
  else
    printf '  [FAIL] %s：期望 exit %s，实际 exit %s\n' "$name" "$expected" "$actual"
    printf '%s\n' "$out" | sed 's/^/         /'
    FAIL=$((FAIL + 1))
  fi
}

# 断言输出含某串：$1=用例名 $2=期望子串
run_case_expect() {
  local name="$1" needle="$2"
  local out actual=0
  out="$(cd "$TMP/repo" && python3 "$CHECKER" "$TMP/repo" 1 2>&1)" || actual=$?
  if printf '%s' "$out" | grep -qF "$needle"; then
    printf '  [OK]   %s（输出含「%s」）\n' "$name" "$needle"
    PASS=$((PASS + 1))
  else
    printf '  [FAIL] %s：输出未含「%s」\n' "$name" "$needle"
    printf '%s\n' "$out" | sed 's/^/         /'
    FAIL=$((FAIL + 1))
  fi
}

echo "== check-doc-refs.py 自测 =="

echo "-- 1. 合规链接不误报 --"
setup_repo
run_case 0 "已跟踪文件的正向修正链接通过"

echo "-- 2. 未跟踪文件中的断链必须检出（回归缺陷） --"
setup_repo
# 新增文件但不 git add —— 早期实现会完全忽略它
printf '# 新方案\n\n[断链](plans/real.md)\n' > docs/specs/untracked-broken.md
run_case 1 "未跟踪文件里的断链被检出（strict exit 1）"
run_case_expect "输出指明该未跟踪文件" "untracked-broken.md"

echo "-- 3. 同一文件改成正确相对路径后通过 --"
setup_repo
printf '# 新方案\n\n[正确](../plans/real.md)\n' > docs/specs/untracked-ok.md
run_case 0 "未跟踪文件里的正确链接通过"

echo "-- 4. 已跟踪文件中的断链照常检出 --"
setup_repo
printf '# 已跟踪但有断链\n\n[断链](plans/nowhere.md)\n' > docs/specs/tracked-broken.md
git add docs/specs/tracked-broken.md
git commit -qm broken
run_case 1 "已跟踪文件里的断链被检出"

echo "-- 5. 私有目录引用检出（保持原有能力） --"
setup_repo
printf '# 违规\n\n见 .zcode/plans/x.md\n' > docs/specs/priv.md
run_case 1 "私有目录路径引用被检出"

echo "-- 6. 被 gitignore 忽略的文件不参与扫描 --"
setup_repo
printf '.cache/\n' > .gitignore
mkdir -p .cache
printf '# 忽略目录里的断链\n\n[x](nope.md)\n' > .cache/ignored.md
git add .gitignore
git commit -qm ignore
run_case 0 "被忽略目录不参与扫描"

echo
if [ "$FAIL" -eq 0 ]; then
  printf '  自测通过（%s 项）\n' "$PASS"
  exit 0
fi
printf '  自测失败：%s 项通过，%s 项失败\n' "$PASS" "$FAIL"
exit 1
