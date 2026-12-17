/**
 * 基础类型：统一响应与分页口径
 * ------------------------------------------------------------------
 * 这两个类型是全仓几乎所有 API 模块的公共依赖，独立成文件以避免
 * 「想用 PageResponse 就得 import 整个类型桶」。
 *
 * 从 `types/index.ts` 拆分而来（FE-034 W5）。`index.ts` 仍再导出，调用方路径不变。
 */

/** 后端统一响应结构（Result<T>） */
export interface Result<T = unknown> {
  code: number
  msg: string
  data: T
  traceId?: string
}

/** 统一分页响应结构（与后端 PageResponse 对齐） */
export interface PageResponse<T = unknown> {
  /** 当前页数据列表（与 records/total 口径的工作流实例响应不同） */
  list: T[]
  /** 服务端匹配总数，或明确标注客户端筛选口径的总数 */
  total: number
  /** 页码，常规接口从 1 开始；实际以对应 API 为准 */
  pageNum: number
  /** 每页数量 */
  pageSize: number
  /** 总页数 */
  pages: number
  /** 是否还有下一页，部分接口不返回 */
  hasNext?: boolean
}

/** 使用 page/size 口径的查询基础参数；不适用于要求 pageNum/pageSize 的接口。 */
export interface PageQuery {
  page: number
  size: number
}
