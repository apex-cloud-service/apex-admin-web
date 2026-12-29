import { expect, test } from '@playwright/test'
import { apiLogin, deleteOk, getOk, postOk, putOk, uniqueName } from './helpers'

interface DictTypeRow {
  id: string | number
  dictType: string
  dictName: string
}

test.describe('系统管理 · 真实后端', () => {
  test('字典类型/数据 CRUD 与启停', async ({ request }) => {
    const session = await apiLogin(request)
    const dictType = uniqueName('dict')
    await postOk(request, session.headers, '/admin-api/v1/dict/types', {
      dictName: 'E2E 字典',
      dictType,
      remark: 'real-backend e2e',
    })
    let types = await getOk<DictTypeRow[]>(request, session.headers, '/admin-api/v1/dict/types')
    const created = types.find((t) => t.dictType === dictType)
    expect(created, 'created dict type visible').toBeTruthy()
    try {
      await postOk(request, session.headers, '/admin-api/v1/dict/data', {
        dictType,
        dictLabel: '选项A',
        dictValue: 'a',
        dictSort: 1,
        isDefault: 1,
      })
      const data = await getOk<Array<{ id: string | number; dictValue: string }>>(
        request,
        session.headers,
        `/admin-api/v1/dict/data?dictType=${encodeURIComponent(dictType)}`,
      )
      const item = data.find((d) => d.dictValue === 'a')
      expect(item).toBeTruthy()
      await putOk(request, session.headers, `/admin-api/v1/dict/data/${item!.id}/status`, { enabled: false })
      await putOk(request, session.headers, `/admin-api/v1/dict/data/${item!.id}`, {
        dictType,
        dictLabel: '选项A改',
        dictValue: 'a',
        dictSort: 2,
        isDefault: 0,
      })
      await deleteOk(request, session.headers, `/admin-api/v1/dict/data/${item!.id}`)
      await putOk(request, session.headers, `/admin-api/v1/dict/types/${created!.id}/status`, { enabled: false })
    } finally {
      await request
        .delete(`/admin-api/v1/dict/types/${created!.id}`, { headers: session.headers })
        .catch(() => undefined)
    }
  })

  test('参数配置 CRUD、启停与清理', async ({ request }) => {
    const session = await apiLogin(request)
    const key = uniqueName('config')
    await postOk(request, session.headers, '/admin-api/v1/configs', {
      configName: 'E2E 参数',
      configKey: key,
      configValue: '1',
      remark: 'real-backend e2e',
    })
    const configs = await getOk<Array<{ id: string; configKey: string }>>(
      request,
      session.headers,
      '/admin-api/v1/configs',
    )
    const created = configs.find((c) => c.configKey === key)
    expect(created, 'created config visible').toBeTruthy()
    try {
      await putOk(request, session.headers, `/admin-api/v1/configs/${created!.id}`, {
        configName: 'E2E 参数改',
        configKey: key,
        configValue: '2',
        remark: 'updated',
      })
      await putOk(request, session.headers, `/admin-api/v1/configs/${created!.id}/status`, { enabled: false })
      await deleteOk(request, session.headers, `/admin-api/v1/configs/${created!.id}`)
    } finally {
      await request.delete(`/admin-api/v1/configs/${created!.id}`, { headers: session.headers }).catch(() => undefined)
    }
  })

  test('用户/角色/部门/菜单/任务/数据库/生成器接口可达', async ({ request }) => {
    const session = await apiLogin(request)
    for (const path of [
      '/admin-api/v1/users?pageNum=1&pageSize=10',
      '/admin-api/v1/staff-roles',
      '/admin-api/v1/menus',
      '/admin-api/v1/depts',
      '/admin-api/v1/jobs/page?pageNum=1&pageSize=10',
      '/admin-api/v1/database/current',
      '/admin-api/v1/generator/datasources',
      '/admin-api/v1/generator/templates',
      '/admin-api/v1/search?keyword=admin&page=1&size=20',
    ]) {
      await getOk<unknown>(request, session.headers, path, path)
    }
  })
})
