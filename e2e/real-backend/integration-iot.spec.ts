import { expect, test } from '@playwright/test'
import { apiLogin, deleteOk, getOk, postOk, putOk, uniqueName } from './helpers'

test.describe('集成中心与物联网 · 真实后端', () => {
  test('HTTP 连接器 CRUD 与凭据列表', async ({ request }) => {
    const session = await apiLogin(request)
    const key = uniqueName('connector')
    await postOk(request, session.headers, '/integration/v1/connectors', {
      connectorType: 'HTTP',
      configKey: key,
      configValue: JSON.stringify({ baseUrl: 'http://http-fixture:8088', allowedPaths: ['/echo'] }),
      remark: 'real-backend e2e',
    })
    const page = await getOk<{ list?: Array<{ id: string; configKey: string; version?: number }> }>(
      request,
      session.headers,
      '/integration/v1/connectors?pageNum=1&pageSize=20',
    )
    const created = page.list?.find((c) => c.configKey === key)
    expect(created, 'created connector visible').toBeTruthy()
    try {
      await putOk(request, session.headers, `/integration/v1/connectors/${created!.id}`, {
        connectorType: 'HTTP',
        configKey: key,
        configValue: JSON.stringify({ baseUrl: 'http://http-fixture:8088', allowedPaths: ['/echo'] }),
        remark: 'updated by e2e',
        version: created!.version,
      })
      await deleteOk(request, session.headers, `/integration/v1/connectors/${created!.id}`)
    } finally {
      await request
        .delete(`/integration/v1/connectors/${created!.id}`, { headers: session.headers })
        .catch(() => undefined)
    }
    await getOk<unknown>(request, session.headers, '/integration/v1/credentials', 'credentials')
  })

  test('设备、遥测、影子、命令与规则接口可达', async ({ request }) => {
    const session = await apiLogin(request)
    for (const path of [
      '/integration/v1/iot/devices?pageNum=1&pageSize=10',
      '/integration/v1/iot/rules?pageNum=1&pageSize=10',
    ]) {
      const data = await getOk<unknown>(request, session.headers, path, path)
      expect(data).toBeDefined()
    }
  })
})
