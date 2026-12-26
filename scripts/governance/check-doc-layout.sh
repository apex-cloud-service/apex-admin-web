#!/usr/bin/env bash
# 目录规范化自检（apex-admin-web，2026-11-16 新增；2026-12-26 升级为 AI 项目目录规范 v2）
# 断言：
#   1) docs/ 下每个一级目录都有 README.md
#   2) 一级目录在 EXPECTED 白名单内（新增目录须同步本文与总览表）
#   3) docs/README.md「🗂 目录总览」覆盖全部一级目录
#   4) 仓库根目录无散落业务 Markdown（白名单：门面/许可/行为准则/安全策略之外报缺）
#   5) reports/ 的 e2e/unit/coverage/lighthouse/stress 目录与 reports/README.md 存在。
#      audit 目录可选；不检查各子目录自己的说明件。
#   6) scripts/ 一级分组在白名单内且均有 README.md；二级子目录均有 README（archive/__tests__/__pycache__ 除外）；scripts/README.md 总索引存在。
#   7) docs/ 每个一级目录的 README 覆盖该目录下全部 .md（防「只建文件不登记」）。
#   8) docs/diagrams/ 根目录无平铺 *.svg/*.mmd，子目录在白名单内。
# 已知盲区（有意为之，避免对归档区噪音告警）：
#   - 第 7 项只扫 docs 一级目录，docs/archive/* 等 depth-2 不检查。
# 只读；默认警告，--strict exit 1
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 2

STRICT=0
[ "${1:-}" = "--strict" ] && STRICT=1
FAIL=0
warn() { echo "  [WARN] $*"; FAIL=$((FAIL + 1)); }
pass() { echo "  [OK]   $*"; }

# AI 项目目录规范 v2 一级目录白名单
EXPECTED="01-guides 02-architecture 03-api 07-commercial archive diagrams notes plans records reference reviews specs tasks"
# docs/diagrams 允许的子目录
DIAGRAM_DIRS="architecture deployment flow sequence er uml state module attachments _templates _icon_sources"
# scripts 允许的一级分组
SCRIPT_GROUPS="build ci data dev governance test"
# scripts 二级目录中允许无 README 的目录
SCRIPT_SUBDIR_SKIP="archive __tests__ __pycache__"

echo "== 1. docs 一级目录都有 README =="
miss=""
for d in $(ls -d docs/*/ 2>/dev/null | xargs -n1 basename | sort); do
  [ -f "docs/$d/README.md" ] || miss="$miss $d"
done
if [ -z "${miss}" ]; then pass "全部一级目录有 README"; else warn "缺 README：${miss}"; fi

echo "== 2. 未登记的一级目录 =="
un=""
for d in $(ls -d docs/*/ 2>/dev/null | xargs -n1 basename | sort); do
  case " $EXPECTED " in *" $d "*) : ;; *) un="$un $d" ;; esac
done
if [ -z "$un" ]; then pass "一级目录与登记表一致（$(echo $EXPECTED | wc -w | tr -d ' ') 个）"; else warn "未登记目录：${un}"; fi

echo "== 3. 目录总览表覆盖 =="
noindex=""
for d in $(ls -d docs/*/ 2>/dev/null | xargs -n1 basename | sort); do
  pat=$(printf '%s/' "$d")
  grep -qF "docs/$pat" docs/README.md || noindex="$noindex $d"
done
if [ -z "$noindex" ]; then pass "docs/README.md 总览已覆盖全部一级目录"; else warn "总览未覆盖：${noindex}"; fi

echo "== 4. 根目录无散落业务 Markdown =="
ROOT_ALLOW="AGENTS.md CHANGELOG.md CODE_OF_CONDUCT.md CONTRIBUTING.md LICENSE.md MEMORY-CARD.md README.md SECURITY.md"
stray=""
for f in *.md; do
  [ -f "$f" ] || continue
  case " $ROOT_ALLOW " in *" $f "*) : ;; *) stray="$stray $f" ;; esac
done
if [ -z "$stray" ]; then pass "根目录仅门面文档"; else warn "根目录散落：${stray}（应迁入 docs/）"; fi

echo "== 5. reports/ 分层与说明件 =="
missing_sub=""
for sub in e2e unit coverage lighthouse stress; do
  [ -d "reports/$sub" ] || missing_sub="$missing_sub $sub"
done
if [ -n "${missing_sub}" ]; then warn "reports 缺子目录：${missing_sub}（运行对应测试即可生成）"; else pass "reports 子目录齐全（e2e/unit/coverage/lighthouse/stress）"; fi
[ -d reports/audit ] && pass "reports/audit 存在（npm run audit 生成）" || echo "  提示：reports/audit 尚未生成（可选，npm run audit 后出现）"
[ -f reports/README.md ] && pass "reports/README.md 存在" || warn "缺 reports/README.md"

echo "== 6. scripts/ 分组与 README =="
bad_group=""
miss_scripts=""
for d in scripts/*/; do
  [ -d "$d" ] || continue
  b="$(basename "$d")"
  case " $SCRIPT_GROUPS " in *" $b "*) : ;; *) bad_group="$bad_group $b" ;; esac
  [ -f "$d/README.md" ] || miss_scripts="$miss_scripts $b"
done
if [ -z "$bad_group" ]; then pass "scripts 一级分组与白名单一致（$(echo $SCRIPT_GROUPS | wc -w | tr -d ' ') 组）"; else warn "scripts 未登记分组：${bad_group}"; fi
if [ -z "$miss_scripts" ]; then
  pass "scripts 各一级分组均有 README"
else
  warn "scripts 分组缺 README：${miss_scripts}"
fi
sub_no_readme=""
for d in $(find scripts -mindepth 2 -maxdepth 2 -type d 2>/dev/null | sort); do
  b="$(basename "$d")"
  case " $SCRIPT_SUBDIR_SKIP " in *" $b "*) continue ;; esac
  [ -f "$d/README.md" ] || sub_no_readme="$sub_no_readme ${d#scripts/}"
done
if [ -z "$sub_no_readme" ]; then pass "scripts 二级分组均有 README"; else warn "scripts 二级分组缺 README：${sub_no_readme}"; fi
[ -f scripts/README.md ] && pass "scripts/README.md 总索引存在" || warn "缺 scripts/README.md 总索引"

echo "== 7. 目录 README 索引覆盖（只建文件不登记；仅扫 docs 一级目录） =="
noindex_files=""
for d in docs/*/; do
  d=${d%/}
  readme="$d/README.md"
  [ -f "$readme" ] || continue
  body="$(cat "$readme")"
  for f in "$d"/*.md; do
    [ -f "$f" ] || continue
    name="$(basename "$f")"
    [ "$name" = "README.md" ] && continue
    printf '%s' "$body" | grep -qF "$name" || noindex_files="$noindex_files ${f#docs/}"
  done
done
if [ -z "$noindex_files" ]; then
  pass "docs 一级目录 README 已覆盖全部同层文档"
else
  warn "文档未在所在目录 README 登记：${noindex_files}"
fi

echo "== 8. docs/diagrams 类型子目录规范 =="
flat=""
for f in docs/diagrams/*.svg docs/diagrams/*.mmd; do
  [ -f "$f" ] && flat="$flat $(basename "$f")"
done
if [ -z "$flat" ]; then pass "docs/diagrams 根目录无平铺图表"; else warn "docs/diagrams 根目录存在平铺图表：$flat（请迁入类型子目录）"; fi
bad_diag=""
for d in $(ls -d docs/diagrams/*/ 2>/dev/null | xargs -n1 basename | sort); do
  case " $DIAGRAM_DIRS " in *" $d "*) : ;; *) bad_diag="$bad_diag $d" ;; esac
done
if [ -z "$bad_diag" ]; then pass "docs/diagrams 子目录与白名单一致"; else warn "docs/diagrams 未登记子目录：$bad_diag"; fi

echo
if [ "$FAIL" -eq 0 ]; then echo "  目录结构自检通过（0 项）"; exit 0; fi
echo "  发现 ${FAIL} 项"
[ "$STRICT" -eq 1 ] && exit 1
exit 0
