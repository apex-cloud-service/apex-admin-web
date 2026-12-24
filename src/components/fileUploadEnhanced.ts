/**
 * 增强版文件上传纯逻辑工具
 * ------------------------------------------------------------------
 * 抽离图片压缩等不依赖组件实例的逻辑，便于单独测试与复用。
 */
import { logger } from '@/utils/logger'

/** 图片压缩选项 */
export interface CompressImageOptions {
  /** 是否启用图片压缩 */
  enableCompress: boolean
  /** 等比压缩后的最大宽度（px） */
  compressMaxWidth: number
  /** 等比压缩后的最大高度（px） */
  compressMaxHeight: number
  /** 压缩质量（0~1） */
  compressQuality: number
}

/**
 * 压缩图片（canvas 重绘）
 *
 * 未启用压缩或非图片时原样返回；按两维限制中较小的缩放比例等比限缩，
 * 不放大原图，再按 compressQuality 导出同类型 File。
 *
 * @param file 原始图片文件
 * @returns 压缩后的文件（失败时 reject）
 */
export function compressImage(file: File, options: CompressImageOptions): Promise<File> {
  const { enableCompress, compressMaxWidth, compressMaxHeight, compressQuality } = options
  return new Promise((resolve, reject) => {
    if (!enableCompress || !file.type.startsWith('image/')) {
      resolve(file)
      return
    }

    const reader = new FileReader()
    reader.onload = (e: ProgressEvent<FileReader>) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.width
        let height = img.height

        const scale = Math.min(1, compressMaxWidth / width, compressMaxHeight / height)
        width = Math.max(1, Math.floor(width * scale))
        height = Math.max(1, Math.floor(height * scale))

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('无法获取 canvas context'))
          return
        }

        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('图片压缩失败'))
              return
            }
            const compressedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            })

            const originalSize = (file.size / 1024).toFixed(2)
            const compressedSize = (compressedFile.size / 1024).toFixed(2)
            logger.debug(`图片压缩: ${originalSize}KB → ${compressedSize}KB`)

            resolve(compressedFile)
          },
          file.type,
          compressQuality,
        )
      }
      img.onerror = () => reject(new Error('图片加载失败'))
      img.src = e.target?.result as string
    }
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsDataURL(file)
  })
}
