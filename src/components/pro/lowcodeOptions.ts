/**
 * 低代码字段选项加载器
 * ------------------------------------------------------------------
 * 统一解析 `optionsSource`：
 * - static：使用字段自身 options；
 * - dict：按系统字典编码读取 `/admin-api/v1/dict/data?dictType=...` 并缓存；
 * - api：按同源 GET 接口读取，发送前校验权限码。
 */
import { request } from '@/utils/request'
import { usePermissionStore } from '@/stores/permission'
import { isSafeLowcodeUrl } from './schema'
import type { FieldOption, FormField } from './schema'

/** 字典选项缓存（按字典编码） */
const dictCache = new Map<string, Promise<FieldOption[]>>()

/** 清空选项缓存（测试或租户切换时使用） */
export function clearLowcodeOptionsCache(): void {
  dictCache.clear()
}

/** 系统字典数据项（兼容 dictLabel/dictValue 与 label/value） */
interface DictDataLike {
  dictLabel?: string
  dictValue?: string | number
  label?: string
  value?: string | number
  name?: string
  code?: string
}

/**
 * 按字段配置解析可选项。
 *
 * 未声明 `optionsSource` 或类型为 static 时返回字段自身 `options`。
 * 远程来源加载失败时抛出带上下文的错误，由调用方展示提示。
 *
 * @param field 字段定义
 * @returns 选项数组
 */
export async function loadFieldOptions(field: FormField): Promise<FieldOption[]> {
  const source = field.optionsSource
  if (!source || source.type === 'static') {
    return field.options ?? []
  }
  if (source.type === 'dict') {
    const dictCode = source.dictCode?.trim()
    if (!dictCode) {
      throw new Error(`字段「${field.prop}」缺少 dictCode`)
    }
    return loadDictOptions(dictCode)
  }
  const api = source.api
  if (!api) {
    throw new Error(`字段「${field.prop}」缺少选项接口配置`)
  }
  if (api.method !== 'GET') {
    throw new Error('选项来源仅支持 GET 方法')
  }
  if (!isSafeLowcodeUrl(api.url) || (!api.url.startsWith('/api/') && !api.url.startsWith('/admin-api/'))) {
    throw new Error('选项来源地址不合法')
  }
  if (api.permission) {
    const permissionStore = usePermissionStore()
    if (!permissionStore.hasPermission(api.permission)) {
      throw new Error(`选项加载缺少权限：${api.permission}`)
    }
  }
  const data = await request<unknown>({ url: api.url, method: 'GET' })
  return normalizeOptions(data)
}

/** 读取系统字典选项（带缓存） */
function loadDictOptions(dictCode: string): Promise<FieldOption[]> {
  let pending = dictCache.get(dictCode)
  if (!pending) {
    pending = request<DictDataLike[]>({
      url: '/admin-api/v1/dict/data',
      method: 'GET',
      params: { dictType: dictCode },
    })
      .then((list) => normalizeOptions(list))
      .catch((error) => {
        dictCache.delete(dictCode)
        throw error
      })
    dictCache.set(dictCode, pending)
  }
  return pending
}

/** 将接口响应归一化为选项数组（最多 500 项） */
function normalizeOptions(data: unknown): FieldOption[] {
  let raw: unknown = data
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as { list?: unknown; records?: unknown; data?: unknown }
    raw = Array.isArray(obj.list) ? obj.list : Array.isArray(obj.records) ? obj.records : obj.data
  }
  if (!Array.isArray(raw)) return []
  const options: FieldOption[] = []
  for (const item of raw.slice(0, 500)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const record = item as Record<string, unknown>
    const valueRaw = record.value ?? record.dictValue ?? record.id ?? record.code
    const labelRaw = record.label ?? record.dictLabel ?? record.name ?? record.code ?? valueRaw
    if (
      valueRaw === undefined ||
      valueRaw === null ||
      (typeof valueRaw !== 'string' && typeof valueRaw !== 'number' && typeof valueRaw !== 'boolean')
    ) {
      continue
    }
    options.push({ value: valueRaw, label: String(labelRaw ?? valueRaw) })
  }
  return options
}
