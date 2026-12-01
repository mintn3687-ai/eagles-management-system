import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  pageUser: vi.fn(),
  getSuccessfulPaymentReport: vi.fn(),
  listPaymentEventsForAdmin: vi.fn(),
}))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/page-access', () => ({ pageUser: mocks.pageUser }))
vi.mock('@/modules/finance/service', () => ({
  getSuccessfulPaymentReport: mocks.getSuccessfulPaymentReport,
  listPaymentEventsForAdmin: mocks.listPaymentEventsForAdmin,
}))

import SuccessfulPayersPage from '../src/app/admin/payments/paid/page'

describe('successful payer report page authorization', () => {
  it('requires committee access before querying payment report data', async () => {
    mocks.pageUser.mockRejectedValue(new Error('Unauthorized'))

    await expect(SuccessfulPayersPage({ searchParams: Promise.resolve({ selection: 'REGISTRATION' }) }))
      .rejects.toThrow('Unauthorized')
    expect(mocks.pageUser).toHaveBeenCalledWith('COMMITTEE')
    expect(mocks.listPaymentEventsForAdmin).not.toHaveBeenCalled()
    expect(mocks.getSuccessfulPaymentReport).not.toHaveBeenCalled()
  })
})
