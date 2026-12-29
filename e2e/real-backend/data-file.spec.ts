import { expect, test } from '@playwright/test'
import { apiLogin, deleteOk, expectOk, getOk, postOk, uniqueName } from './helpers'

interface PageLike<T> {
  list?: T[]
  records?: T[]
}

function rows<T>(page: PageLike<T>): T[] {
  return page.list || page.records || []
}

test.describe('文档、图表与文件 · 真实后端', () => {
  test('文档 CRUD 与分页契约', async ({ request }) => {
    const session = await apiLogin(request)
    const title = uniqueName('doc')
    const created = await postOk<{ id: string; title: string }>(request, session.headers, '/admin-api/v1/documents', {
      title,
      docType: 'report',
      category: 'tech',
      content: 'real-backend e2e content',
      tags: ['e2e'],
    })
    expect(created.id, 'created document id').toBeTruthy()
    try {
      const page = await getOk<PageLike<{ id: string; title: string }>>(
        request,
        session.headers,
        '/admin-api/v1/documents?pageNum=1&pageSize=50',
      )
      expect(
        rows(page).some((d) => String(d.id) === String(created.id)),
        'created document visible',
      ).toBe(true)
      await getOk<unknown>(request, session.headers, `/admin-api/v1/documents/${created.id}`, 'document detail')
      await deleteOk(request, session.headers, `/admin-api/v1/documents/${created.id}`)
    } finally {
      await request.delete(`/admin-api/v1/documents/${created.id}`, { headers: session.headers }).catch(() => undefined)
    }
  })

  test('图表 CRUD 与数据查询', async ({ request }) => {
    const session = await apiLogin(request)
    const chartName = uniqueName('chart')
    const created = await postOk<{ id: string; chartName: string }>(request, session.headers, '/admin-api/v1/charts', {
      chartName,
      chartType: 'line',
      category: 'tech',
      description: 'real-backend e2e chart',
      config: { xAxis: { type: 'category' }, series: [] },
    })
    expect(created.id, 'created chart id').toBeTruthy()
    try {
      const page = await getOk<PageLike<{ id: string; chartName: string }>>(
        request,
        session.headers,
        '/admin-api/v1/charts?pageNum=1&pageSize=50',
      )
      expect(
        rows(page).some((c) => String(c.id) === String(created.id)),
        'created chart visible',
      ).toBe(true)
      await getOk<unknown>(request, session.headers, `/admin-api/v1/charts/${created.id}/data`, 'chart data')
      await deleteOk(request, session.headers, `/admin-api/v1/charts/${created.id}`)
    } finally {
      await request.delete(`/admin-api/v1/charts/${created.id}`, { headers: session.headers }).catch(() => undefined)
    }
  })

  test('文件上传与分享兑换校验', async ({ request }) => {
    const session = await apiLogin(request)
    const uploadResponse = await request.post('/api/v1/files/generic', {
      headers: session.headers,
      multipart: {
        sex: '1',
        file: {
          name: `${uniqueName('upload')}.png`,
          mimeType: 'image/png',
          buffer: Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            'base64',
          ),
        },
      },
    })
    const uploaded = await expectOk<{ fileName?: string; bucketName?: string; url?: string }>(
      uploadResponse,
      'file upload',
    )
    expect(uploaded.fileName || uploaded.url, 'upload result has object identity').toBeTruthy()
    const exchange = await request.post('/api/v2/file-shares/exchange', {
      headers: session.headers,
      data: { token: 'not-exist-token' },
    })
    const body = (await exchange.json()) as { code?: number }
    expect(body.code, 'invalid share token must not succeed').not.toBe(0)
  })
})
