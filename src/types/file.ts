/**
 * 领域类型：文件上传（POST /api/v1/files/*）
 * ------------------------------------------------------------------
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。
 * `index.ts` 仍再导出本文件全部类型，调用方 import 路径不变。
 */

/* ==================== 文件上传类型（POST /api/v1/files/*） ==================== */

/**
 * 前端文件上传结果
 */
export interface FileUploadResult {
  /** 存储桶名称 */
  bucketName: string
  /** 对象存储路径（含性别目录，如 AF/uuid.jpg） */
  objectName: string
  /** 文件访问URL */
  url: string
  /** URL有效期（秒） */
  expiresIn: number
}

/** 普通上传 HTTP 响应，fileName 为存储对象键。 */
export interface FileUploadResponse extends Omit<FileUploadResult, 'objectName'> {
  fileName: string
}
