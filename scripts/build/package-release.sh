#!/usr/bin/env bash
# 源码交付包生成（apex-admin-web）
# ------------------------------------------------------------------
# 用法:
#   ./scripts/build/package-release.sh --version 1.3.0
#   ./scripts/build/package-release.sh --version 1.3.0 --out dist-release
# 说明:
#   - 用 git archive 生成 apex-admin-web-<版本>.tar.gz（只含受版本控制的文件，
#     自动排除 node_modules/、dist/、本地 .env 等未跟踪内容）
#   - 同目录输出 <包名>.sha256，供交付渠道校验
#   - 生成后校验包内 .env* 仅允许 .env.example
#   - 不改工作区、不提交、不推送
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "${PROJECT_ROOT}"

VERSION=""
OUT_DIR="release"

usage() {
  echo "用法: ./scripts/build/package-release.sh --version <x.y.z> [--out <目录>]"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --version)
      [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || { echo "--version 需要版本号" >&2; exit 2; }
      VERSION="$2"; shift 2 ;;
    --out)
      [[ $# -ge 2 && -n "$2" && "$2" != --* ]] || { echo "--out 需要目录" >&2; exit 2; }
      OUT_DIR="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "未知参数: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [[ -z "${VERSION}" ]]; then
  echo "必须显式指定 --version（与 package.json 一致）" >&2
  usage >&2
  exit 2
fi

PKG_VERSION="$(node -p "require('./package.json').version" 2>/dev/null || true)"
if [[ -n "${PKG_VERSION}" && "${VERSION}" != "${PKG_VERSION}" ]]; then
  echo "版本不一致：--version ${VERSION} ≠ package.json ${PKG_VERSION}" >&2
  exit 2
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "不在 Git 仓库内，无法使用 git archive" >&2
  exit 2
fi

mkdir -p "${OUT_DIR}"
NAME="apex-admin-web-${VERSION}"
ARCHIVE="${OUT_DIR}/${NAME}.tar.gz"
PREFIX="${NAME}/"

echo "生成源码包 ${ARCHIVE}（HEAD=$(git rev-parse --short HEAD)）..."
git archive --format=tar.gz --prefix="${PREFIX}" -o "${ARCHIVE}" HEAD

# 包内环境文件白名单：仅 .env.example
ENV_HITS="$(tar -tzf "${ARCHIVE}" | grep -E '(^|/)\.env' || true)"
BAD_ENV="$(printf '%s\n' "${ENV_HITS}" | grep -vE '(^|/)\.env\.example$' | sed '/^$/d' || true)"
if [[ -n "${BAD_ENV}" ]]; then
  echo "包内发现非白名单环境文件：" >&2
  printf '%s\n' "${BAD_ENV}" >&2
  rm -f "${ARCHIVE}"
  exit 1
fi

# 禁止把构建产物/依赖/本地日志打进包内（reports/ 为交付附件，允许保留）
FORBIDDEN="$(tar -tzf "${ARCHIVE}" | grep -E '(^|/)(node_modules|dist|logs|test-results)/|^[^/]+/coverage/' || true)"
if [[ -n "${FORBIDDEN}" ]]; then
  echo "包内发现不应交付的目录：" >&2
  printf '%s\n' "${FORBIDDEN}" | head -20 >&2
  rm -f "${ARCHIVE}"
  exit 1
fi

SHA="$(shasum -a 256 "${ARCHIVE}" | awk '{print $1}')"
printf '%s  %s\n' "${SHA}" "${NAME}.tar.gz" > "${ARCHIVE}.sha256"

echo "源码包: ${ARCHIVE}"
echo "大小:   $(du -h "${ARCHIVE}" | awk '{print $1}')"
echo "SHA256: ${SHA}"
echo "校验:   (cd ${OUT_DIR} && shasum -a 256 -c ${NAME}.tar.gz.sha256)"
