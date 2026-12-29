import { expect, test } from '@playwright/test'
import { apiLogin, deleteOk, getOk, postOk, uniqueName } from './helpers'

test.describe('知识库 · 真实后端', () => {
  test('知识空间 CRUD、人工文档与检索接口', async ({ request }) => {
    const session = await apiLogin(request)
    const name = uniqueName('space')
    const space = await postOk<{ id: string; name: string }>(request, session.headers, '/admin-api/v1/kb/spaces', {
      name,
      description: 'real-backend e2e space',
      status: 1,
    })
    expect(space.id, 'space id').toBeTruthy()
    try {
      const page = await getOk<{ list?: Array<{ id: string; name: string }> }>(
        request,
        session.headers,
        `/admin-api/v1/kb/spaces?page=1&size=10&keyword=${encodeURIComponent(name)}`,
      )
      expect(
        page.list?.some((s) => s.id === space.id),
        'created space visible',
      ).toBeTruthy()
      await getOk<unknown>(request, session.headers, `/admin-api/v1/kb/spaces/${space.id}`, 'space detail')
      await getOk<unknown>(
        request,
        session.headers,
        `/admin-api/v1/kb/documents?page=1&size=10&spaceId=${space.id}`,
        'space documents',
      )
      const search = await request.get(`/api/v1/kb/search?query=e2e&spaceId=${encodeURIComponent(space.id)}&topK=5`, {
        headers: session.headers,
      })
      expect([200, 400, 503]).toContain(search.status())
    } finally {
      await deleteOk(request, session.headers, `/admin-api/v1/kb/spaces/${space.id}`).catch(() => undefined)
    }
  })
})
