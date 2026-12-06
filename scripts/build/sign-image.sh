#!/usr/bin/env bash
# 镜像签名与验签（apex-admin-web）
# ------------------------------------------------------------------
# 用法:
#   ./scripts/build/sign-image.sh --image <registry>/<repo>@sha256:<digest> \
#       --key cosign.key [--pub cosign.pub] [--insecure]
#   ./scripts/build/sign-image.sh --verify --image <ref> --pub cosign.pub
# 说明:
#   - 交付镜像必须按 **digest** 签名，不要用 tag（tag 可变，签名对象不稳定）
#   - 使用 cosign 密钥对签名；私有/本地 registry 需 --insecure（跳过 TLS 校验）
#   - 默认启用 Rekor 透明日志（公开可审计）；--no-tlog 仅在无外网时降级使用，
#     验签需同步加 --no-tlog，且交付说明必须写明「无透明日志」这一限制
#   - 本脚本不生成密钥、不推送镜像：密钥由交付方保管，推送由交付渠道执行
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "${PROJECT_ROOT}"

IMAGE=""
KEY=""
PUB=""
VERIFY=0
INSECURE=0
NO_TLOG=0

usage() {
  echo "用法: ./scripts/build/sign-image.sh --image <ref@sha256:digest> --key <cosign.key> [--pub <cosign.pub>] [--insecure] [--no-tlog]"
  echo "      ./scripts/build/sign-image.sh --verify --image <ref@sha256:digest> --pub <cosign.pub> [--insecure] [--no-tlog]"
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --image) [[ $# -ge 2 ]] || { echo "--image 需要镜像引用" >&2; exit 2; }; IMAGE="$2"; shift 2 ;;
    --key)   [[ $# -ge 2 ]] || { echo "--key 需要私钥路径" >&2; exit 2; }; KEY="$2"; shift 2 ;;
    --pub)   [[ $# -ge 2 ]] || { echo "--pub 需要公钥路径" >&2; exit 2; }; PUB="$2"; shift 2 ;;
    --verify) VERIFY=1; shift ;;
    --insecure) INSECURE=1; shift ;;
    --no-tlog) NO_TLOG=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "未知参数: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if ! command -v cosign >/dev/null 2>&1; then
  echo "未找到 cosign；请先安装（https://docs.sigstore.dev/cosign/installation/）" >&2
  exit 2
fi
if [[ -z "${IMAGE}" ]]; then
  echo "必须指定 --image" >&2; usage >&2; exit 2
fi
if [[ "${IMAGE}" != *"@sha256:"* ]]; then
  echo "拒绝按 tag 签名：--image 必须是 <ref>@sha256:<digest>（tag 可变，签名对象不稳定）" >&2
  exit 2
fi

EXTRA=()
[[ "${INSECURE}" -eq 1 ]] && EXTRA+=(--allow-insecure-registry)

if [[ "${VERIFY}" -eq 1 ]]; then
  [[ -n "${PUB}" ]] || { echo "--verify 需要 --pub" >&2; exit 2; }
  echo "验签 ${IMAGE} ..."
  if [[ "${NO_TLOG}" -eq 1 ]]; then
    cosign verify --key "${PUB}" --insecure-ignore-tlog "${EXTRA[@]}" "${IMAGE}"
    echo "验签通过（降级模式：未验证透明日志，仅证明签名与公钥匹配）"
  else
    cosign verify --key "${PUB}" "${EXTRA[@]}" "${IMAGE}"
    echo "验签通过（已校验 Rekor 透明日志包含性证明）"
  fi
  exit 0
fi

[[ -n "${KEY}" ]] || { echo "签名需要 --key" >&2; exit 2; }
echo "签名 ${IMAGE} ..."
if [[ "${NO_TLOG}" -eq 1 ]]; then
  CONFIG_JSON="$(mktemp -t cosign-signing-config-XXXXXX)"
  cosign signing-config create --out "${CONFIG_JSON}" >/dev/null
  echo "注意：--no-tlog 已启用（无公开可审计性），交付说明须写明该限制" >&2
  cosign sign --key "${KEY}" --signing-config "${CONFIG_JSON}" --yes "${EXTRA[@]}" "${IMAGE}"
  rm -f "${CONFIG_JSON}"
else
  cosign sign --key "${KEY}" --yes "${EXTRA[@]}" "${IMAGE}"
fi
echo "签名完成；交付时须同时提供公钥与验签命令："
echo "  ./scripts/build/sign-image.sh --verify --image ${IMAGE} --pub <cosign.pub>"
