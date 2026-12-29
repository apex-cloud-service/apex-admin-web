import { expect, test } from '@playwright/test'
import { apiLogin, deleteOk, getOk, postOk } from './helpers'

test.describe('办公协同 · 真实后端', () => {
  test('站内信收发/未读/发送列表与 WebSocket 票据', async ({ request }) => {
    const session = await apiLogin(request)
    await getOk<unknown>(request, session.headers, '/api/v1/messages/inbox?pageNum=1&pageSize=10', 'inbox')
    await getOk<unknown>(request, session.headers, '/api/v1/messages/sent?pageNum=1&pageSize=10', 'sent')
    await getOk<unknown>(request, session.headers, '/api/v1/messages/unread/count', 'unread')
    await postOk<unknown>(request, session.headers, '/api/v1/messages/ws-ticket', undefined, 'ws ticket')
    const sent = await postOk<unknown>(
      request,
      session.headers,
      '/api/v1/messages',
      {
        subject: 'E2E 站内信',
        content: 'real-backend e2e message',
        recipientIds: [1001],
        messageType: 'NOTICE',
      },
      'send message',
    )
    expect(sent ?? true).toBeTruthy()
    await getOk<unknown>(
      request,
      session.headers,
      '/admin-api/v1/message-templates?pageNum=1&pageSize=10',
      'message templates',
    )
  })

  test('审批、日历、文档、会议室、平台绑定与通知接口可达', async ({ request }) => {
    const session = await apiLogin(request)
    const paths: Array<[string, string]> = [
      ['/api/office/approvals/pending?pageNum=1&pageSize=10', 'pending approvals'],
      ['/api/office/approvals/initiated?pageNum=1&pageSize=10', 'initiated approvals'],
      ['/api/office/calendar/events/range?startTime=2026-01-01T00:00:00&endTime=2027-01-01T00:00:00', 'calendar range'],
      ['/api/office/documents/my?ownerId=1001', 'office documents'],
      ['/api/v2/office/meeting-rooms?pageNum=1&pageSize=10', 'meeting rooms'],
      ['/api/v2/office/notify/templates?pageNum=1&pageSize=10', 'notify templates'],
      ['/api/v2/office/notify/requests?pageNum=1&pageSize=10', 'notify requests'],
      ['/api/v2/office/sync/tasks?pageNum=1&pageSize=10', 'office sync tasks'],
    ]
    for (const [path, label] of paths) {
      const data = await getOk<unknown>(request, session.headers, path, label)
      expect(data, label).toBeDefined()
    }
    const preflight = await postOk<unknown>(
      request,
      session.headers,
      '/api/v2/office/sync/preflight',
      { platform: 'FEISHU' },
      'office sync preflight',
    )
    expect(preflight).toBeDefined()
  })
})
