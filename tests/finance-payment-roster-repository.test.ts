import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
}))

vi.mock('server-only', () => ({}))
vi.mock('@/lib/db', () => ({
  prisma: { payment: { findMany: mocks.findMany } },
}))

import { financeRepository } from '../src/modules/finance/repository'

describe('finance successful payment report repository', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.findMany.mockResolvedValue([])
  })

  it('only queries successful fee payments of the selected category', async () => {
    await financeRepository.successfulPaymentsForReport('REGISTRATION')
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { type: 'REGISTRATION', status: 'SUCCESS' },
      select: expect.objectContaining({
        member: { select: { id: true, fullName: true, studentRegNo: true } },
      }),
    }))
  })

  it('restricts event payments to the selected event and successful status', async () => {
    await financeRepository.successfulPaymentsForReport('EVENT', 'c456789012345678901234567')
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        type: 'EVENT',
        status: 'SUCCESS',
        paymentEventId: 'c456789012345678901234567',
      },
    }))
  })
})
