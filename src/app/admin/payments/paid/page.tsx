import Link from 'next/link'
import { formatNairobiDate } from '@/lib/dates'
import { formatKES } from '@/lib/money'
import { pageUser } from '@/lib/page-access'
import { successfulPaymentReportSchema } from '@/lib/validation/fees'
import { getSuccessfulPaymentReport, listPaymentEventsForAdmin } from '@/modules/finance/service'

const feeLabels = {
  REGISTRATION: 'Registration',
  SUBSCRIPTION: 'Subscription',
  RETREAT_BONDING: 'Retreat / bonding',
} as const

export default async function SuccessfulPayersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await pageUser('COMMITTEE')
  const params = await searchParams
  const selection = typeof params.selection === 'string' ? params.selection : ''
  const eventId = selection.startsWith('EVENT:') ? selection.slice('EVENT:'.length) : undefined
  const parsed = successfulPaymentReportSchema.safeParse({
    type: eventId ? 'EVENT' : selection,
    eventId,
  })
  const [events, report] = await Promise.all([
    listPaymentEventsForAdmin(),
    parsed.success && parsed.data.type
      ? getSuccessfulPaymentReport(parsed.data.type === 'EVENT'
        ? { type: 'EVENT', eventId: parsed.data.eventId ?? '' }
        : { type: parsed.data.type })
      : Promise.resolve(null),
  ])
  const selectedEvent = parsed.success && parsed.data.type === 'EVENT'
    ? events.find((event) => event.id === parsed.data.eventId)
    : null
  const title = parsed.success && parsed.data.type
    ? parsed.data.type === 'EVENT'
      ? selectedEvent?.title ?? 'Selected event'
      : feeLabels[parsed.data.type]
    : ''

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-emerald-700">Payments</p>
        <h1>Successful payer report</h1>
        <p className="mt-2 text-slate-600">View members with confirmed successful payments for a selected fee or event.</p>
      </div>
      <Link className="btn-secondary" href="/admin/payments">Back to payment ledger</Link>
    </header>

    {!parsed.success && <p className="error">Choose a valid fee or event to view the report.</p>}

    <form action="/admin/payments/paid" method="get" className="card grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label className="label" htmlFor="paid-type">Fee or event</label>
        <select className="input" id="paid-type" name="selection" defaultValue={parsed.success && parsed.data.type
          ? parsed.data.type === 'EVENT' ? `EVENT:${parsed.data.eventId}` : parsed.data.type
          : ''} required>
          <option value="" disabled>Select a payment category</option>
          <optgroup label="Fees">
            {Object.entries(feeLabels).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
          </optgroup>
          <optgroup label="Events">
            {events.map((event) => <option key={event.id} value={`EVENT:${event.id}`}>{event.title}</option>)}
          </optgroup>
        </select>
      </div>
      <button className="btn-primary" type="submit">Show successful payers</button>
    </form>

    {report && <section className="space-y-4">
      <div>
        <h2>{title}</h2>
        <p className="text-sm text-slate-600">Only payments recorded as successful are included.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card">
          <p className="text-sm text-slate-600">Successful payers</p>
          <p className="mt-1 text-2xl font-semibold">{report.payerCount}</p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-600">Total collected</p>
          <p className="mt-1 text-2xl font-semibold">{formatKES(report.totalAmount)}</p>
        </div>
      </div>
      {report.payments.length ? <ul className="space-y-3">
        {report.payments.map((payment) => {
          const receipt = payment.mpesaReceipt
            ? `Receipt: ${payment.mpesaReceipt}`
            : payment.payHeroReference
              ? `PayHero transaction: ${payment.payHeroReference}`
              : payment.reference ? `Reference: ${payment.reference}` : 'No receipt or reference'
          return <li className="card space-y-2" key={payment.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{payment.member.fullName}</h3>
                {payment.member.studentRegNo && <p className="text-sm text-slate-600">Student ID: {payment.member.studentRegNo}</p>}
              </div>
              <p className="font-semibold">{formatKES(payment.amount)}</p>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
              <span>Paid {formatNairobiDate(payment.paidAt ?? payment.createdAt)}</span>
              <span>Method: {payment.method}</span>
              <span>{receipt}</span>
            </div>
          </li>
        })}
      </ul> : <p className="card text-slate-600">No successful payments have been recorded for {title.toLowerCase()} yet.</p>}
    </section>}
  </div>
}
