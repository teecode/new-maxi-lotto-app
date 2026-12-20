import { createContext, useContext, useState, type ReactNode } from 'react'
import { CheckIcon, CopyIcon, Info, Lightbulb, TriangleAlert } from 'lucide-react'
import { integrationBaseUrl, type ApiAccessView } from '@/services/ApiAccessService'
import { cn } from '@/lib/utils'
import { CodeBlock, useCopy } from './api-shared'
import { ALWAYS_SENT_EVENTS, WEBHOOK_EVENTS } from './api-events'
import { LANGS, prettyJson, snippet, type Lang, type SampleRequest } from './api-docs-snippets'

// The API's documentation, shown to partners on the API Integrations page. Every field, code and rule here comes from
// LOTTO.PL/DTO/Integration (IntegrationApiDtos.cs, PartnerApiDtos.cs), the integration services and ApiWebhooks.cs in
// the online backend, and partner-api-spec.md: change them together. The examples follow one story (one customer, one
// ticket from placing it to its result, at 5% commission), so the numbers agree from section to section.

// ---------------------------------------------------------------- the example story

const GAME = { id: 98231, gameId: 12, name: 'Friday Fortune', drawDate: '2026-12-20', closesAt: '2026-12-20T19:45:00+01:00' }
const TICKET_ID = 5510231
const PERM2 = 3
const DIRECT2 = 2
const BANKER = 9
const AGAINST = 12

const CUSTOMER_ID = 7781
const customerRef = { id: CUSTOMER_ID, externalReference: 'EF-10045' }
const customer = {
  id: CUSTOMER_ID,
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada.obi@example.com',
  phone: '2348031234567',
  externalReference: 'EF-10045',
  status: 'active',
  createdAt: '2026-12-20T13:58:02+01:00',
  updatedAt: '2026-12-20T13:58:02+01:00',
}
const newCustomer = { firstName: 'Ada', lastName: 'Obi', email: 'ada.obi@example.com', phone: '08031234567', externalReference: 'EF-10045' }

const placeSingle = {
  reference: 'order-10045',
  customerId: CUSTOMER_ID,
  dailyGameId: GAME.id,
  type: 'single',
  bets: [
    { betTypeId: PERM2, numbers: [7, 21, 45], stakePerLine: 100 },
    { betTypeId: DIRECT2, numbers: [18, 40], stakePerLine: 50 },
  ],
}

const ticketSummary = {
  ticketId: TICKET_ID,
  reference: 'order-10045',
  dailyGameId: GAME.id,
  game: GAME.name,
  drawDate: GAME.drawDate,
  type: 'single',
  status: 'pending',
  stake: 350,
  possibleWin: 84000,
  wonAmount: 0,
  placedAt: '2026-12-20T14:05:43+01:00',
  settledAt: null,
  customer: customerRef,
  commission: 17.5,
  commissionReversed: 0,
}

const ticketBets = [
  { betTypeId: PERM2, betType: 'Perm 2', numbers: [7, 21, 45], againstNumbers: null, drawSet: 'winning', lines: 3, stakePerLine: 100, stake: 300, possibleWin: 72000, wonAmount: 0, status: 'pending' },
  { betTypeId: DIRECT2, betType: '2 Direct', numbers: [18, 40], againstNumbers: null, drawSet: 'winning', lines: 1, stakePerLine: 50, stake: 50, possibleWin: 12000, wonAmount: 0, status: 'pending' },
]

// ₦100,000 − ₦350 stake + ₦17.50 commission
const placedTicket = { ...ticketSummary, bets: ticketBets, result: null, balanceAfter: 99667.5, refund: null }

const result = { winning: [7, 21, 33, 61, 80], machine: [2, 40, 44, 71, 88] }
const settledTicket = {
  ...ticketSummary,
  status: 'won',
  wonAmount: 24000,
  settledAt: '2026-12-20T20:05:01+01:00',
  bets: [
    { ...ticketBets[0], wonAmount: 24000, status: 'won' },
    { ...ticketBets[1], status: 'lost' },
  ],
  result,
  balanceAfter: null,
  refund: null,
}

// A second ₦350 ticket, cancelled: the balance goes from ₦99,335 back to ₦99,667.50
const cancelledTicket = {
  ...ticketSummary,
  ticketId: 5510290,
  reference: 'order-10051',
  status: 'cancelled',
  commissionReversed: 17.5,
  bets: ticketBets.map((b) => ({ ...b, status: 'cancelled' })),
  result: null,
  balanceAfter: 99667.5,
  refund: 350,
}

const balance = { currency: 'NGN', balance: 100000, withdrawable: 100000, creditLimit: 500000, creditUsed: 0, availableToPlay: 600000, asOf: '2026-12-20T14:02:11+01:00' }

const payout = {
  payoutId: 77120,
  reference: 'wd-2026-12-20-001',
  amount: 50000,
  status: 'Payout Requested',
  statusCode: 'PR',
  paid: false,
  requestedAt: '2026-12-20T14:10:02+01:00',
}

const page = <T,>(data: T[]) => ({ data, page: 1, pageSize: 50, total: data.length, hasMore: false })

// ---------------------------------------------------------------- the chosen language, shared by every example

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'curl', setLang: () => {} })
const LANG_KEY = 'maxilotto-api-docs-lang'

function useStoredLang() {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY)
      return saved === 'js' || saved === 'python' ? saved : 'curl'
    } catch {
      return 'curl'
    }
  })
  const setLang = (l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(LANG_KEY, l)
    } catch {
      // private mode: the choice lasts for this visit only
    }
  }
  return { lang, setLang }
}

const BaseContext = createContext('')

/** What MaxiLotto has set for this account, so the docs can say "for you: …" (known false: the docs are read without it) */
interface Mine {
  known: boolean
  cancel: boolean
  cancelWindow: number
  commission: number
  creditLimit: number
  events: string[]
  createCustomers: boolean
  play: boolean
  payouts: boolean
  maxStakePerTicket: number | null
  dailyStakeLimit: number | null
  allowedIps: string[]
}
const UNKNOWN: Mine = {
  known: false, cancel: true, cancelWindow: 5, commission: 0, creditLimit: 0, events: [], createCustomers: true, play: true, payouts: true,
  maxStakePerTicket: null, dailyStakeLimit: null, allowedIps: [],
}
const MineContext = createContext<Mine>(UNKNOWN)

const naira = (n: number) => `₦${n.toLocaleString('en-NG', { maximumFractionDigits: 2 })}`

// ---------------------------------------------------------------- page

type NavItem = { id: string; label: string }
const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Start here',
    items: [
      { id: 'overview', label: 'Overview' },
      { id: 'quick-start', label: 'Quick start' },
      { id: 'basics', label: 'Lotto basics' },
      { id: 'customers', label: 'Your customers' },
      { id: 'credit', label: 'Credit and available to play' },
      { id: 'commission', label: 'Commission' },
      { id: 'permissions', label: 'Permissions' },
    ],
  },
  {
    group: 'Using the API',
    items: [
      { id: 'login', label: 'Logging in' },
      { id: 'requests', label: 'Requests and errors' },
      { id: 'references', label: 'References and retries' },
    ],
  },
  {
    group: 'Account and customers',
    items: [
      { id: 'account', label: 'Account' },
      { id: 'balance', label: 'Balance' },
      { id: 'record-customer', label: 'Record a customer' },
      { id: 'update-customer', label: 'Change a customer' },
      { id: 'get-customer', label: 'Get one customer' },
      { id: 'customer-by-email', label: 'Find by email' },
      { id: 'list-customers', label: 'List customers' },
    ],
  },
  {
    group: 'Playing',
    items: [
      { id: 'daily-games', label: 'Daily games' },
      { id: 'bet-types', label: 'Bet types' },
      { id: 'place-ticket', label: 'Place a ticket' },
      { id: 'cancel-ticket', label: 'Cancel a ticket' },
      { id: 'list-tickets', label: 'List tickets' },
      { id: 'get-ticket', label: 'Get one ticket' },
    ],
  },
  {
    group: 'Money',
    items: [
      { id: 'transactions', label: 'Transactions' },
      { id: 'commissions', label: 'Commissions' },
      { id: 'deposits', label: 'Deposits' },
      { id: 'request-payout', label: 'Withdrawing' },
      { id: 'list-payouts', label: 'List payouts' },
      { id: 'get-payout', label: 'Get one payout' },
    ],
  },
  {
    group: 'Webhooks',
    items: [
      { id: 'webhooks', label: 'How webhooks work' },
      { id: 'webhook-events', label: 'Events' },
      { id: 'webhook-signature', label: 'Checking the signature' },
      { id: 'webhook-dedupe', label: 'Deduplicating events' },
      { id: 'webhook-resend', label: 'Resending a webhook' },
    ],
  },
  { group: 'Help', items: [{ id: 'troubleshooting', label: 'Troubleshooting' }] },
]

export function ApiDocsPanel({ access }: { access?: ApiAccessView }) {
  const base = integrationBaseUrl()
  const langState = useStoredLang()
  const keyId = access?.keys.find((k) => k.active)?.keyId ?? 'mxk_your_key_id'
  const perMinute = access?.requestsPerMinute ?? 300
  const tokenMinutes = access?.tokenMinutes ?? 60
  const p = access?.permissions
  const mine: Mine = p
    ? {
        known: true, cancel: p.cancel, cancelWindow: p.cancelWindowMinutes, commission: p.commissionPercent, creditLimit: p.creditLimit,
        events: p.webhookEvents, createCustomers: p.createCustomers, play: p.play, payouts: p.requestPayouts,
        maxStakePerTicket: p.maxStakePerTicket, dailyStakeLimit: p.dailyStakeLimit, allowedIps: p.allowedIps,
      }
    : UNKNOWN

  return (
    <LangContext.Provider value={langState}>
      <BaseContext.Provider value={base}>
        <MineContext.Provider value={mine}>
          <div className="grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)]">
            <nav aria-label="Documentation sections" className="hidden lg:block">
              <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto pb-6 text-sm">
                {NAV.map((g) => (
                  <div key={g.group}>
                    <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">{g.group}</p>
                    <ul className="space-y-0.5">
                      {g.items.map((item) => (
                        <li key={item.id}>
                          <a href={`#api-${item.id}`} className="block rounded-lg px-3 py-1.5 text-gray-600 hover:bg-blue-50 hover:text-blue-700">
                            {item.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </nav>

            <article className="min-w-0 space-y-6">
              <YourDetails base={base} keyId={keyId} hasKey={keyId !== 'mxk_your_key_id'} perMinute={perMinute} tokenMinutes={tokenMinutes} />
              <Overview />
              <QuickStart keyId={keyId} tokenMinutes={tokenMinutes} />
              <Basics />
              <Customers />
              <Credit />
              <Commission />
              <Permissions />
              <Login keyId={keyId} tokenMinutes={tokenMinutes} />
              <Requests perMinute={perMinute} />
              <References />
              {ENDPOINTS.map((spec) => <EndpointSection key={spec.id} spec={spec} />)}
              <Webhooks />
              <WebhookEvents />
              <WebhookSignature />
              <WebhookDedupe />
              <WebhookResend />
              <Troubleshooting />
            </article>
          </div>
        </MineContext.Provider>
      </BaseContext.Provider>
    </LangContext.Provider>
  )
}

// ---------------------------------------------------------------- start here

function YourDetails({ base, keyId, hasKey, perMinute, tokenMinutes }: { base: string; keyId: string; hasKey: boolean; perMinute: number; tokenMinutes: number }) {
  return (
    <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-cyan-50 p-5 sm:p-6">
      <h2 className="text-lg font-bold text-gray-900">Your connection details</h2>
      <p className="mt-1 text-sm text-gray-600">The examples on this page already use these. Copy them into your own code or settings.</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <Detail label="Base URL" value={base} copy />
        <Detail label="Your API key" value={hasKey ? keyId : 'Make one on the Settings tab'} copy={hasKey} />
        <Detail label="Access tokens last" value={`${tokenMinutes} minutes`} />
        <Detail label="Calls allowed" value={`${perMinute} a minute`} />
      </dl>
    </section>
  )
}

function Detail({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  const { copied, copy: doCopy } = useCopy()
  return (
    <div className="rounded-xl border border-white bg-white/80 p-3">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{label}</dt>
      <dd className="mt-1 flex items-center gap-2">
        <span className={cn('min-w-0 flex-1 break-all text-sm text-gray-900', copy && 'font-mono')}>{value}</span>
        {copy && (
          <button type="button" onClick={() => doCopy(value, `${label} copied`)} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800" aria-label={`Copy ${label.toLowerCase()}`}>
            {copied === value ? <CheckIcon className="size-4 text-green-600" /> : <CopyIcon className="size-4" />}
          </button>
        )}
      </dd>
    </div>
  )
}

function Overview() {
  return (
    <Section id="overview" title="Overview">
      <p>
        The MaxiLotto API lets your customers play MaxiLotto without leaving your website or app. Your server records each customer with
        us, then places tickets for them. Tickets are paid from <b>your MaxiLotto wallet</b>, winnings come back to it, and you earn a
        commission on every ticket. You settle with your own customers your own way.
      </p>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Step n={1} title="Log in">Your server sends its API key and secret, and gets an access token.</Step>
        <Step n={2} title="Record the customer">Send their name and email once. You get their customerId.</Step>
        <Step n={3} title="Play for them">Place tickets with their customerId. The stake comes from your wallet.</Step>
        <Step n={4} title="Get told">Webhooks tell your server when a ticket wins, is cancelled, or money moves.</Step>
      </ol>
      <Note tone="warn">
        Call the API from your server only. Never put the API secret in a mobile app, a web page or anything a player can open:
        whoever has it can play and withdraw with your account.
      </Note>
    </Section>
  )
}

function QuickStart({ keyId, tokenMinutes }: { keyId: string; tokenMinutes: number }) {
  return (
    <Section id="quick-start" title="Quick start: your first ticket in 7 steps">
      <p>
        Follow these steps in a terminal to see the whole flow. The examples are in cURL; pick JavaScript or Python on any example
        and every example on the page switches.
      </p>

      <QuickStep n={1} title="Make an API key">
        <p>
          On the <b>Settings</b> tab, press <b>New key</b>. You get an <b>API key</b> (starts with <Code>mxk_</Code>) and an{' '}
          <b>API secret</b> (starts with <Code>mxs_</Code>). Store the secret safely now: it is shown only once.
        </p>
      </QuickStep>

      <QuickStep n={2} title="Log in and keep the token">
        <p>Swap the key and secret for an access token. Put your own secret where it says so.</p>
        <Example request={{ method: 'POST', path: 'login', auth: false, body: { apiKey: keyId, apiSecret: 'YOUR_API_SECRET' } }} />
        <Response status="200 OK" body={{ accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…', tokenType: 'Bearer', expiresIn: tokenMinutes * 60, expiresAt: '2026-12-20T15:04:05+01:00', account: { customerId: 1240, username: 'expressforecast' } }} />
        <p>Keep the <Code>accessToken</Code> in a variable, so the next examples can use it:</p>
        <CodeBlock
          title="Terminal"
          code={`# macOS / Linux / Git Bash
export MAXILOTTO_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…"

# Windows PowerShell (and use curl.exe instead of curl there)
$env:MAXILOTTO_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…"`}
        />
      </QuickStep>

      <QuickStep n={3} title="Record a customer">
        <p>Every ticket is for one of your customers, so record them first. Do it once per customer, for example when they sign up with you.</p>
        <Example request={{ method: 'POST', path: 'customers', body: newCustomer }} />
        <Response status="201 Created" body={customer} />
        <p>Keep the <Code>id</Code> ({CUSTOMER_ID} here) with your own record of the customer: you send it as <Code>customerId</Code> on their tickets.</p>
      </QuickStep>

      <QuickStep n={4} title="Check what you can play">
        <Example request={{ method: 'GET', path: 'balance' }} />
        <Response status="200 OK" body={balance} />
        <p><Code>availableToPlay</Code> is the most a ticket can cost right now: your balance plus your credit limit.</p>
      </QuickStep>

      <QuickStep n={5} title="Find an open draw">
        <Example request={{ method: 'GET', path: 'daily-games' }} />
        <Response status="200 OK" body={[{ ...GAME, machineNumbersAllowed: true }]} />
        <p>Note the draw’s <Code>id</Code> ({GAME.id} here): you play on it as <Code>dailyGameId</Code>.</p>
      </QuickStep>

      <QuickStep n={6} title="Place a ticket for the customer">
        <p>
          This ticket plays <b>Perm 2</b> on 7, 21 and 45 at ₦100 a line, and <b>2 Direct</b> on 18 and 40 at ₦50, for customer {CUSTOMER_ID}.
          Look up the bet type ids with <Code>GET bet-types</Code>: the ids below are examples.
        </p>
        <Example request={{ method: 'POST', path: 'tickets', body: placeSingle }} />
        <Response status="201 Created" body={placedTicket} />
        <p>
          ₦350 was taken from your wallet (3 lines × ₦100 plus 1 line × ₦50) and ₦17.50 commission paid back into it (5% in this example).{' '}
          <Code>balanceAfter</Code> shows what is left.
        </p>
      </QuickStep>

      <QuickStep n={7} title="Get the result">
        <p>After the draw, read the ticket again, or let the <Code>ticket.won</Code> webhook tell you (see Webhooks):</p>
        <Example request={{ method: 'GET', path: `tickets/${TICKET_ID}` }} />
        <Response status="200 OK" body={settledTicket} />
        <p>7 and 21 came out, so one Perm 2 line won ₦24,000 and the winnings went into your wallet. Pay your customer on your side.</p>
      </QuickStep>
    </Section>
  )
}

function Basics() {
  return (
    <Section id="basics" title="Lotto basics">
      <p>The words the API uses, in one place.</p>
      <Table
        head={['Word', 'What it means']}
        rows={[
          ['Daily game (draw)', 'One draw on one day, e.g. Friday Fortune on 20 December. It takes tickets until closesAt. Its id is the dailyGameId you play on.'],
          ['Winning numbers', 'The 5 numbers (1–90) drawn for the result. Most bets are settled on these.'],
          ['Machine numbers', 'A second set of 5 numbers drawn with them. Some draws let you bet on these instead (machineNumbersAllowed).'],
          ['Bet type', 'The kind of bet, e.g. 2 Direct, Perm 2, Banker or Against. Each has an id, a win factor and stake limits (GET bet-types).'],
          ['Line', 'One combination of numbers that can win on its own. A bet can play many lines.'],
          ['Stake per line', 'What you put on each line (stakePerLine).'],
          ['Stake', 'What a bet costs: lines × stake per line. A ticket costs the stakes of all its bets.'],
          ['Win factor', 'What one winning line pays per naira staked on it. ₦100 on a line with win factor 240 pays ₦24,000.'],
          ['Possible win', 'The most a bet or ticket can pay if its numbers come out, worked out by MaxiLotto.'],
          ['Single ticket', 'Up to 50 bets on one draw, each with its own numbers and stake per line.'],
          ['Accumulator', 'One stake on 2 or more markets (e.g. “first ball is even”). All must win for the ticket to win.'],
          ['Customer', 'One of your own customers, recorded with POST /customers. Every ticket is placed for one.'],
          ['Reference', 'Your own id for a ticket or payout, so a retried request is never made twice.'],
        ]}
      />
      <h3 className="pt-2 font-semibold text-gray-900">How many lines a bet plays</h3>
      <Table
        head={['Bet', 'Lines', 'Example']}
        rows={[
          ['Direct', '1', '2 Direct on 18 and 40: 1 line. Wins when both come out.'],
          ['Perm', 'Every combination of the bet type’s size', 'Perm 2 on 7, 21, 45: the pairs 7-21, 7-45, 21-45, so 3 lines. Perm 2 on 4 numbers: 6 lines.'],
          ['Banker', '89', 'Banker on 7: 7 against each of the other 89 numbers.'],
          ['Against', 'numbers × againstNumbers', '4 and 9 against 33, 61 and 80: 2 × 3 = 6 lines.'],
        ]}
      />
      <p>You never send the number of lines: MaxiLotto works it out, and the ticket you get back shows it.</p>
    </Section>
  )
}

function Customers() {
  return (
    <Section id="customers" title="Your customers">
      <p>
        MaxiLotto keeps a record of everyone who plays through you. Before your first ticket for a customer, record them with{' '}
        <Code>POST /customers</Code>: first name, last name and email, and if you like their phone number and your own id for them
        (<Code>externalReference</Code>). You get back their <Code>id</Code>; send it as <Code>customerId</Code> on every ticket for them.
      </p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li><b>One email, one customer.</b> Each email can be recorded once on your account (capitals and spaces around it are ignored). Another partner can record the same person on theirs.</li>
        <li><b>Retrying is safe.</b> Sending the same customer again, with the same details, answers <Code>200 OK</Code> with the customer you already have. With different details you get <Code>409 customer_exists</Code> and their <Code>customerId</Code> in the error, so you can update them instead.</li>
        <li><b>Your reference is yours.</b> <Code>externalReference</Code> must be different for each of your customers (<Code>409 reference_in_use</Code>). Webhooks name customers by id and this reference only.</li>
        <li><b>Change details</b> with <Code>POST /customers/{'{id}'}</Code>, sending only what changed. Send <Code>""</Code> to remove a phone or reference.</li>
        <li><b>Blocking.</b> You cannot block or delete customers: stop playing for them on your side. MaxiLotto can block a customer; tickets for them are then refused with <Code>403 customer_blocked</Code>, and you are told with <Code>customer.blocked</Code>.</li>
      </ul>
      <p>The <b>Customers</b> tab lists them all, with what each has played, and downloads them as a CSV file.</p>
    </Section>
  )
}

function Credit() {
  const mine = useContext(MineContext)
  return (
    <Section id="credit" title="Credit and available to play">
      <p>
        Tickets are paid from your wallet. MaxiLotto may give you a <b>credit limit</b>: how far below ₦0 your balance may go for tickets.
        {mine.known && <> Yours is <b>{naira(mine.creditLimit)}</b>.</>}
      </p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li><b>Available to play</b> = balance + credit limit, never below ₦0. A ticket is taken when its full stake is no more than this; otherwise <Code>402 insufficient_balance</Code>, with the amount available in the message.</li>
        <li><b>Credit used</b> is how far below ₦0 the balance is. Winnings, commission and deposits pay it back first.</li>
        <li>You can only withdraw money above ₦0 (see Withdrawing).</li>
      </ul>
      <p>An example with a ₦500,000 credit limit and a ₦100,000 balance (commission left out to keep it simple):</p>
      <Table
        head={['What happens', 'Balance after', 'Credit used', 'Available to play']}
        rows={[
          ['Start', '₦100,000', '₦0', '₦600,000'],
          ['Ticket ₦550,000', '−₦450,000', '₦450,000', '₦50,000'],
          ['Ticket ₦60,000', 'Refused: 402 insufficient_balance', '₦450,000', '₦50,000'],
          ['Ticket ₦50,000', '−₦500,000', '₦500,000', '₦0'],
          ['Win ₦200,000', '−₦300,000', '₦300,000', '₦200,000'],
          ['Deposit ₦400,000', '₦100,000', '₦0', '₦600,000'],
        ]}
      />
      <Tip>
        Set a low-balance alert on the Overview tab and MaxiLotto sends <Code>wallet.low_balance</Code> when available to play drops below it,
        so you can deposit before tickets are refused.
      </Tip>
      <p>A correction by MaxiLotto (a reversed deposit or a corrected result) can take the balance past the credit limit. New tickets are then refused until available to play covers them.</p>
    </Section>
  )
}

function Commission() {
  const mine = useContext(MineContext)
  return (
    <Section id="commission" title="Commission">
      <p>
        You earn a commission on every ticket you place through the API: a percentage of its stake, paid into your wallet the moment the
        ticket is placed.{mine.known && <> Your rate is <b>{mine.commission}%</b>, set by MaxiLotto.</>}
      </p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li><b>Rounded down to the kobo.</b> ₦333 at 2.5% is ₦8.325, so ₦8.32 is paid.</li>
        <li><b>Win or lose, it stays.</b> The result never changes the commission.</li>
        <li><b>Cancelled tickets</b> give it back: the stake is refunded and exactly the commission paid on that ticket is taken back, once.</li>
        <li><b>A new rate</b> applies to tickets placed after the change. Earlier tickets keep what they were paid.</li>
        <li>Each ticket shows <Code>commission</Code> and <Code>commissionReversed</Code>; <Code>GET commissions</Code> lists every payment and reversal with totals.</li>
      </ul>
      <Table
        head={['Ticket', 'Stake', 'Commission at 5%', 'Wallet change']}
        rows={[
          ['Placed', '₦350', '₦17.50 paid', '−₦350 + ₦17.50 = −₦332.50'],
          ['Cancelled within the window', '₦350 refunded', '₦17.50 taken back', '+₦350 − ₦17.50 = +₦332.50'],
        ]}
      />
    </Section>
  )
}

function Permissions() {
  const mine = useContext(MineContext)
  const yesNo = (on: boolean) => (on ? 'On' : 'Off')
  const rows: [string, string, string][] = [
    ['Record customers', 'POST /customers and POST /customers/{id}', yesNo(mine.createCustomers)],
    ['Play', 'POST /tickets', yesNo(mine.play)],
    ['Cancel tickets', 'POST /tickets/{id}/cancel, within the cancel window', mine.cancel ? `On, ${mine.cancelWindow} min` : 'Off'],
    ['Request payouts', 'POST /payouts, and withdrawing on the website', yesNo(mine.payouts)],
    ['Credit limit', 'How far below ₦0 tickets may take the balance', naira(mine.creditLimit)],
    ['Commission', 'The % of stake paid on each ticket', `${mine.commission}%`],
    ['Max stake per ticket', 'A ticket costing more is refused (400 invalid_stake)', mine.maxStakePerTicket != null ? naira(mine.maxStakePerTicket) : 'No limit'],
    ['Daily stake limit', 'Today’s API tickets together; past it, 402 daily_limit_reached', mine.dailyStakeLimit != null ? naira(mine.dailyStakeLimit) : 'No limit'],
    ['Allowed addresses', 'Calls from other IP addresses are refused (403 ip_not_allowed)', mine.allowedIps.length ? mine.allowedIps.join(', ') : 'Any'],
    ['Webhook events', 'Which events are sent to your webhook', `${mine.events.length} switched on`],
  ]
  return (
    <Section id="permissions" title="Permissions">
      <p>
        MaxiLotto decides what your account may do. You can see the settings on the Overview tab and with <Code>GET account</Code>, but not
        change them. A call that needs a permission you do not have is refused with <Code>403 permission_denied</Code>; the message names the
        permission. Ask MaxiLotto if you need it switched on.
      </p>
      <Table
        head={mine.known ? ['Permission', 'What it allows', 'Yours'] : ['Permission', 'What it allows']}
        rows={rows.map((r) => (mine.known ? r : r.slice(0, 2)))}
      />
      <p>When MaxiLotto changes any of these you are emailed, and the <Code>credit.limit_changed</Code> and <Code>account.permissions_changed</Code> events are sent.</p>
    </Section>
  )
}

// ---------------------------------------------------------------- using the API

function Login({ keyId, tokenMinutes }: { keyId: string; tokenMinutes: number }) {
  const base = useContext(BaseContext)
  return (
    <Section id="login" title="Logging in">
      <EndpointBar method="POST" path="login" />
      <p>
        Swaps your API key and secret for an <b>access token</b>. Send the token on every other call in the header{' '}
        <Code>Authorization: Bearer &lt;accessToken&gt;</Code>. A token works for {tokenMinutes} minutes; then log in again.
      </p>
      <Params
        title="Body"
        rows={[
          ['apiKey', 'string', true, 'Your API key, mxk_…'],
          ['apiSecret', 'string', true, 'The secret shown when the key was made, mxs_…'],
        ]}
      />
      <Example request={{ method: 'POST', path: 'login', auth: false, body: { apiKey: keyId, apiSecret: 'YOUR_API_SECRET' } }} />
      <Response status="200 OK" body={{ accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…', tokenType: 'Bearer', expiresIn: tokenMinutes * 60, expiresAt: '2026-12-20T15:04:05+01:00', account: { customerId: 1240, username: 'expressforecast' } }} />
      <Fields
        rows={[
          ['accessToken', 'The token to send on every other call'],
          ['expiresIn', 'Seconds until it stops working'],
          ['expiresAt', 'The moment it stops working'],
          ['account', 'Which MaxiLotto account the key belongs to'],
        ]}
      />
      <Errors rows={[['401 invalid_credentials', 'The key or secret is wrong.'], ['401 key_revoked', 'The key was revoked. Make a new one.'], ['403 api_access_inactive', 'API access is switched off for the account.'], ['403 ip_not_allowed', 'The call came from an address MaxiLotto has not allowed.'], ['429 rate_limited', 'More than 20 logins a minute from one IP address.']]} />
      <Tip>
        Log in once and reuse the token until it is about to expire, rather than logging in before every call. This helper does that:
      </Tip>
      <CodeBlock
        title="JavaScript helper (Node 18+)"
        code={`const BASE = '${base}'
let token = null
let tokenExpires = 0

async function login() {
  const res = await fetch(\`\${BASE}/login\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ apiKey: process.env.MAXILOTTO_KEY, apiSecret: process.env.MAXILOTTO_SECRET }),
  })
  const body = await res.json()
  if (!res.ok) throw new Error(body.error.message)
  token = body.accessToken
  tokenExpires = Date.now() + (body.expiresIn - 60) * 1000 // renew a minute early
}

// Calls the API, logging in when needed. Throws with the API's error code and message.
async function api(path, { method = 'GET', body } = {}) {
  if (!token || Date.now() > tokenExpires) await login()
  const res = await fetch(\`\${BASE}/\${path}\`, {
    method,
    headers: { Authorization: \`Bearer \${token}\`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw Object.assign(new Error(data.error.message), { code: data.error.code, status: res.status })
  return data
}

// Use it:
const customer = await api('customers', { method: 'POST', body: { firstName: 'Ada', lastName: 'Obi', email: 'ada.obi@example.com' } })
const ticket = await api('tickets', { method: 'POST', body: { reference: 'order-10046', customerId: customer.id, dailyGameId: ${GAME.id}, bets: [/* … */] } })`}
      />
    </Section>
  )
}

function Requests({ perMinute }: { perMinute: number }) {
  return (
    <Section id="requests" title="Requests and errors">
      <h3 className="font-semibold text-gray-900">How requests look</h3>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>JSON in and out, with camelCase field names. Send <Code>Content-Type: application/json</Code> with a body.</li>
        <li>Only GET and POST are used: changes are POSTs, never PUT, PATCH or DELETE.</li>
        <li>Money is in naira, as numbers with up to 2 decimals: <Code>350</Code> or <Code>17.5</Code>. A balance below ₦0 is a negative number.</li>
        <li>Times are ISO 8601 with Nigeria’s offset: <Code>2026-12-20T19:45:00+01:00</Code>.</li>
        <li>
          Date filters are <Code>from</Code> and <Code>to</Code> as <Code>yyyy-MM-dd</Code>, both days included. Leave them out for the last 7 days
          (30 for commissions, deposits and payouts). One request covers at most 92 days.
        </li>
        <li>
          Lists come in pages: send <Code>page</Code> (from 1) and <Code>pageSize</Code> (default 50, at most 100). The answer is{' '}
          <Code>{'{ data, page, pageSize, total, hasMore }'}</Code>; ask for the next page while <Code>hasMore</Code> is true.
        </li>
      </ul>

      <h3 className="pt-2 font-semibold text-gray-900">Limits</h3>
      <p>
        Each account can make {perMinute} calls a minute, and log in 20 times a minute from one IP address. Past that you get{' '}
        <Code>429 rate_limited</Code> with a <Code>Retry-After</Code> header: wait that many seconds and try again.
      </p>

      <h3 className="pt-2 font-semibold text-gray-900">Errors</h3>
      <p>Every error has the same shape. The HTTP status says what kind of problem it is; <Code>code</Code> says exactly which.</p>
      <Response status="400 Bad Request" body={{ error: { code: 'invalid_numbers', message: 'Bet type 3: each number can be picked only once.' } }} />
      <p>
        Write your code against <Code>code</Code>. The <Code>message</Code> is for people (log it or show it) and its wording may change.
      </p>
      <Table
        head={['Status', 'Means', 'Codes', 'What to do']}
        rows={[
          ['400', 'The request is wrong', 'invalid_request, invalid_customer, customer_required, invalid_ticket, invalid_bet_type, invalid_numbers, invalid_stake, invalid_draw_set, game_not_open, invalid_reference, invalid_reason, invalid_amount, invalid_range, invalid_dates, invalid_status, no_webhook, daily_limit_exceeded, payout_details_missing, payout_refused', 'Fix it. Sending it again unchanged gets the same answer.'],
          ['401', 'Not logged in', 'unauthorized, token_expired, invalid_credentials, key_revoked', 'Log in again. If login fails, check the key on the Settings tab.'],
          ['402', 'Not enough money', 'insufficient_balance, daily_limit_reached', 'Deposit, wait for winnings, or lower the stake. The message says how much is available.'],
          ['403', 'Not allowed', 'permission_denied, customer_blocked, ip_not_allowed, api_access_inactive, account_inactive, account_not_verified, account_not_allowed, play_disabled, accumulator_disabled', 'play_disabled and accumulator_disabled pass; for the others contact MaxiLotto.'],
          ['404', 'Not found', 'customer_not_found, ticket_not_found, payout_not_found, event_not_found', 'No such item on your account. Other partners’ ids are never found.'],
          ['409', 'Clash', 'reference_reused, request_in_progress, customer_exists, reference_in_use, cancel_window_passed, game_closed, ticket_settled, not_cancellable', 'See References and retries, Your customers, and Cancel a ticket.'],
          ['410', 'Gone', 'event_expired', 'The webhook event is over 30 days old.'],
          ['429', 'Too many calls', 'rate_limited, resend_too_soon', 'Wait Retry-After seconds (a minute for a resend).'],
          ['500', 'Our fault', 'server_error, ticket_failed, payout_failed, cancel_failed', 'Send the same request again, with the same reference.'],
        ]}
      />
    </Section>
  )
}

function References() {
  return (
    <Section id="references" title="References and retries">
      <p>
        Placing a ticket and requesting a payout move money, so each needs a <Code>reference</Code>: <b>your own id</b> for it, such as your
        order or transaction number. It is 1 to 64 letters, digits or <Code>- _ . :</Code>, and must be new for each ticket or payout.
      </p>
      <p>The reference is what makes retrying safe:</p>
      <Table
        head={['You send', 'You get']}
        rows={[
          ['A new reference', '201 Created: the ticket or payout is made.'],
          ['The same reference and the same request again', '200 OK with what was made the first time. Nothing new is made, charged or paid.'],
          ['The same reference with a different request', '409 reference_reused. Use a new reference for a new ticket.'],
          ['The same reference while the first is still being worked on', '409 request_in_progress. Wait a few seconds and send it again.'],
        ]}
      />
      <Tip>
        If a call times out or the connection drops, you cannot know whether the ticket was placed. Send exactly the same request again with
        the same reference: you get the ticket if it was placed, or it is placed now. It is never placed twice.
      </Tip>
      <p>
        References are kept for good, so one used today cannot be used for something else next year. Recording a customer needs no reference:
        their email does the same job.
      </p>
    </Section>
  )
}

// ---------------------------------------------------------------- endpoints

type ParamRow = [name: string, type: string, required: boolean, about: ReactNode]
type FieldRow = [name: string, about: ReactNode]

interface EndpointSpec {
  id: string
  method: 'GET' | 'POST'
  path: string
  title: string
  about: ReactNode
  pathParams?: ParamRow[]
  query?: ParamRow[]
  body?: ParamRow[]
  examples: { title?: string; about?: ReactNode; request: SampleRequest; response?: { status: string; body: unknown } }[]
  fields?: FieldRow[]
  errors?: FieldRow[]
  notes?: ReactNode
}

const dateQuery = (days: number): ParamRow[] => [
  ['from', 'date', false, `First day, yyyy-MM-dd. Default: ${days} days ago.`],
  ['to', 'date', false, 'Last day, yyyy-MM-dd. Default: today. At most 92 days after from.'],
  ['page', 'number', false, 'Page number, from 1. Default 1.'],
  ['pageSize', 'number', false, 'Items per page, 1–100. Default 50.'],
]

const customerFields: ParamRow[] = [
  ['firstName', 'string', true, '1–100 characters: letters (any language), spaces, \' and -.'],
  ['lastName', 'string', true, 'The same rules as firstName.'],
  ['email', 'string', true, 'A valid email, at most 256 characters. Unique among your customers, capitals ignored.'],
  ['phone', 'string', false, 'Nigerian numbers in any common form (0803…, +234803…, 234803…), kept as 234…. Other countries: + and 8–15 digits.'],
  ['externalReference', 'string', false, 'Your own id for the customer, 1–100 characters, different for each of your customers.'],
]

function CancelAbout() {
  const mine = useContext(MineContext)
  return (
    <>
      <p>
        Cancels a ticket you placed through the API, refunds its stake to your wallet and takes back its commission, in one step. It is allowed
        only while <b>all</b> of these hold:
      </p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>MaxiLotto has given you the cancel permission{mine.known && <> ({mine.cancel ? 'you have it' : <b>you do not have it</b>})</>};</li>
        <li>
          the ticket is no older than your <b>cancel window</b>
          {mine.known ? <> (<b>{mine.cancelWindow} minutes</b> for you)</> : ' (set by MaxiLotto, 0 to 30 minutes)'};
        </li>
        <li><b>the draw has not closed.</b> Whatever the window, no ticket can be cancelled once its draw closes;</li>
        <li>the ticket has not been settled.</li>
      </ul>
      <p>So the window ends at placing time + the window, or the draw’s <Code>closesAt</Code>, whichever comes first, by MaxiLotto’s clock.</p>
    </>
  )
}

function WithdrawAbout() {
  return (
    <>
      <p>
        Asks for money to be paid from your wallet to the bank account saved on the website (Settings → Bank). You can withdraw <b>any amount
        that leaves your balance at ₦0 or more</b>, whether it came from deposits, winnings or commission: <Code>withdrawable</Code> on{' '}
        <Code>GET balance</Code> is the most. While your balance is below ₦0 (credit in use), nothing can be withdrawn.
      </p>
      <p>
        The website’s payout rules apply too, such as the smallest and largest payout and the daily limit. The same rule applies when you
        withdraw on the website. Answers <Code>201 Created</Code>, or <Code>200 OK</Code> for a repeat of the same reference.
      </p>
    </>
  )
}

const ENDPOINTS: EndpointSpec[] = [
  {
    id: 'account',
    method: 'GET',
    path: 'account',
    title: 'Account',
    about: 'Your money position, today’s and this month’s play, and what MaxiLotto allows your account. Good for a dashboard on your side.',
    examples: [{
      request: { method: 'GET', path: 'account' },
      response: {
        status: '200 OK',
        body: {
          customerId: 1240, username: 'expressforecast',
          permissions: { createCustomers: true, play: true, cancel: true, cancelWindowMinutes: 5, requestPayouts: true, commissionPercent: 5, maxStakePerTicket: null, dailyStakeLimit: null, noDepositBonus: true, noPromotions: true, webhookEvents: ['ticket.won', 'ticket.cancelled', 'ticket.result_changed', 'payout.requested', 'payout.completed', 'deposit.received'], allowedIps: [] },
          lowBalanceAlert: 50000,
          currency: 'NGN', balance: -300000, creditLimit: 500000, creditUsed: 300000, availableToPlay: 200000, withdrawable: 0,
          stakedToday: 1250000, wonToday: 610000, commissionToday: 62500,
          stakedThisMonth: 18400000, wonThisMonth: 9150000, commissionThisMonth: 920000,
          asOf: '2026-12-20T18:02:11+01:00',
        },
      },
    }],
    fields: [
      ['permissions', 'What MaxiLotto allows, see Permissions.'],
      ['lowBalanceAlert', 'wallet.low_balance is sent when availableToPlay drops below it; null when no alert is set (set it on the Overview tab).'],
      ['stakedToday, wonToday, commissionToday', 'Today’s API tickets (Nigeria time), cancelled ones not counted.'],
      ['…ThisMonth', 'The same from the 1st of this month, today included.'],
    ],
  },
  {
    id: 'balance',
    method: 'GET',
    path: 'balance',
    title: 'Balance',
    about: 'What is in your wallet now and what you can play and withdraw.',
    examples: [{ request: { method: 'GET', path: 'balance' }, response: { status: '200 OK', body: balance } }],
    fields: [
      ['balance', 'Everything in the wallet. Below 0 while credit is in use.'],
      ['availableToPlay', 'balance + creditLimit, never below 0: the most a ticket can cost now.'],
      ['creditLimit, creditUsed', 'How far below ₦0 you may go, and how far below it you are.'],
      ['withdrawable', 'What can be paid to your bank: the balance above ₦0.'],
      ['asOf', 'When the figures were read.'],
    ],
  },
  {
    id: 'record-customer',
    method: 'POST',
    path: 'customers',
    title: 'Record a customer',
    about: (
      <p>
        Records one of your customers with MaxiLotto, so you can place tickets for them. Answers <Code>201 Created</Code> with the customer, or{' '}
        <Code>200 OK</Code> with the one you already have when this email was sent before with the same details.
      </p>
    ),
    body: customerFields,
    examples: [
      { request: { method: 'POST', path: 'customers', body: newCustomer }, response: { status: '201 Created', body: customer } },
      { title: 'The email is already used with other details', request: { method: 'POST', path: 'customers', body: { ...newCustomer, lastName: 'Obi-Eze' } }, response: { status: '409 Conflict', body: { error: { code: 'customer_exists', message: 'You have already recorded a customer with this email, with different details. Use their id, or update them with POST /customers/{id}.', customerId: CUSTOMER_ID } } } },
    ],
    fields: [
      ['id', 'Send it as customerId on their tickets.'],
      ['status', 'active, or blocked when MaxiLotto has blocked them.'],
    ],
    errors: [
      ['400 invalid_customer', 'A field is missing or breaks its rule. The message says which.'],
      ['409 customer_exists', 'This email is already used by another of your customers, with different details. error.customerId is theirs.'],
      ['409 reference_in_use', 'Another of your customers has this externalReference.'],
      ['403 permission_denied', 'MaxiLotto has not allowed this account to record customers.'],
    ],
  },
  {
    id: 'update-customer',
    method: 'POST',
    path: 'customers/{customerId}',
    title: 'Change a customer',
    about: 'Changes a customer’s details. Send only the fields that change; send "" for phone or externalReference to remove it. The same rules apply as when recording.',
    pathParams: [['customerId', 'number', true, 'The customer’s id.']],
    body: customerFields.map(([n, t, , a]): ParamRow => [n, t, false, a]),
    examples: [{ request: { method: 'POST', path: `customers/${CUSTOMER_ID}`, body: { phone: '+2348091112233' } }, response: { status: '200 OK', body: { ...customer, phone: '2348091112233', updatedAt: '2026-12-21T09:12:40+01:00' } } }],
    errors: [
      ['404 customer_not_found', 'You have no customer with that id.'],
      ['409 customer_exists', 'The new email belongs to another of your customers.'],
      ['409 reference_in_use', 'The new externalReference belongs to another of your customers.'],
    ],
  },
  {
    id: 'get-customer',
    method: 'GET',
    path: 'customers/{customerId}',
    title: 'Get one customer',
    about: 'One customer with their totals: all time, or the dates you give.',
    pathParams: [['customerId', 'number', true, 'The customer’s id.']],
    query: [['from', 'date', false, 'First day of the totals. Default: their first ticket.'], ['to', 'date', false, 'Last day of the totals. Default: today.']],
    examples: [{ request: { method: 'GET', path: `customers/${CUSTOMER_ID}` }, response: { status: '200 OK', body: { ...customer, totals: { from: null, to: null, tickets: 12, staked: 8400, won: 24000, commission: 420, net: 16020, lastPlayedAt: '2026-12-20T14:05:43+01:00' } } } }],
    fields: [
      ['totals.tickets, staked, won', 'Their tickets in the dates, cancelled ones not counted.'],
      ['totals.commission', 'Commission paid to you on those tickets, less any taken back.'],
      ['totals.net', 'won + commission − staked: what their play did to your wallet.'],
    ],
    errors: [['404 customer_not_found', 'You have no customer with that id.']],
  },
  {
    id: 'customer-by-email',
    method: 'GET',
    path: 'customers/by-email',
    title: 'Find a customer by email',
    about: 'Looks a customer up by the email they were recorded with (capitals and spaces around it ignored).',
    query: [['email', 'string', true, 'The email.']],
    examples: [{ request: { method: 'GET', path: 'customers/by-email', query: { email: 'ada.obi@example.com' } }, response: { status: '200 OK', body: customer } }],
    errors: [['404 customer_not_found', 'None of your customers has this email.']],
  },
  {
    id: 'list-customers',
    method: 'GET',
    path: 'customers',
    title: 'List customers',
    about: 'Your customers, newest first.',
    query: [
      ['search', 'string', false, 'Part of a name, email, phone or externalReference.'],
      ['status', 'string', false, 'active or blocked.'],
      ['page', 'number', false, 'Page number, from 1. Default 1.'],
      ['pageSize', 'number', false, 'Items per page, 1–100. Default 50.'],
    ],
    examples: [{ request: { method: 'GET', path: 'customers', query: { search: 'obi' } }, response: { status: '200 OK', body: page([customer]) } }],
  },
  {
    id: 'daily-games',
    method: 'GET',
    path: 'daily-games',
    title: 'Daily games',
    about: 'The draws open for tickets right now, soonest closing first.',
    examples: [{ request: { method: 'GET', path: 'daily-games' }, response: { status: '200 OK', body: [{ ...GAME, machineNumbersAllowed: true }, { id: 98232, gameId: 14, name: 'Evening Star', drawDate: GAME.drawDate, closesAt: '2026-12-20T21:45:00+01:00', machineNumbersAllowed: false }] } }],
    fields: [
      ['id', 'The draw to play on: send it as dailyGameId.'],
      ['name, drawDate', 'The game and the day of the draw.'],
      ['closesAt', 'The last moment a ticket is taken, and the end of any cancel window. Allow for your own clock and network: late tickets are refused with game_not_open.'],
      ['machineNumbersAllowed', 'Whether bets on the machine numbers (drawSet machine or double) are taken for this draw.'],
    ],
  },
  {
    id: 'bet-types',
    method: 'GET',
    path: 'bet-types',
    title: 'Bet types',
    about: 'Every bet you can place, with its rules. Read it when your software starts and once a day: ids and limits can change.',
    examples: [{
      request: { method: 'GET', path: 'bet-types' },
      response: {
        status: '200 OK',
        body: [
          { id: DIRECT2, name: '2 Direct', code: '2 DIRECT', description: 'Pick 2 numbers; both must come out.', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 2, maxNumbers: 2, needsAgainstNumbers: false, winFactor: 240, minStake: 50, maxStake: 100000 },
          { id: PERM2, name: 'Perm 2', code: 'PERM 2', description: 'Every pair of the numbers picked.', ticketType: 'single', group: null, groupMaxPicks: null, minNumbers: 2, maxNumbers: 20, needsAgainstNumbers: false, winFactor: 240, minStake: 50, maxStake: 100000 },
          { id: 41, name: 'Even', code: 'EVEN', description: 'The first ball is even.', ticketType: 'accumulator', group: 'EVEN_ODD', groupMaxPicks: 1, minNumbers: 0, maxNumbers: 0, needsAgainstNumbers: false, winFactor: 1.9, minStake: 50, maxStake: 50000 },
        ],
      },
    }],
    fields: [
      ['id', 'Send it as betTypeId.'],
      ['ticketType', 'single: played with numbers on a single ticket. accumulator: a market for an accumulator ticket.'],
      ['minNumbers, maxNumbers', 'How many numbers to send in numbers. For Perm 2, 2 is the size of each line and up to 20 numbers can be picked.'],
      ['needsAgainstNumbers', 'Against bets: send againstNumbers too.'],
      ['winFactor', 'What one winning line pays per naira staked on it.'],
      ['minStake, maxStake', 'Limits on the whole bet (lines × stakePerLine).'],
      ['group, groupMaxPicks', 'Accumulator markets: one accumulator can hold at most groupMaxPicks markets from the same group (Even and Odd cannot go together).'],
    ],
    notes: <p>Sure Balls is not offered through the API.</p>,
  },
  {
    id: 'place-ticket',
    method: 'POST',
    path: 'tickets',
    title: 'Place a ticket',
    about: (
      <p>
        Places a ticket for one of your customers on an open draw. The stake is taken from your wallet and your commission paid into it,
        straight away. Answers <Code>201 Created</Code> with the ticket, or <Code>200 OK</Code> if this reference was already used for the same
        ticket (see References and retries).
      </p>
    ),
    body: [
      ['reference', 'string', true, 'Your own unique id for this ticket.'],
      ['customerId', 'number', true, 'The customer it is for, from POST /customers.'],
      ['dailyGameId', 'number', true, 'The draw, from GET daily-games.'],
      ['type', 'string', false, 'single (default) or accumulator.'],
      ['stake', 'number', false, 'Accumulators only: the one stake for the whole ticket, at least ₦50.'],
      ['bets', 'array', true, '1 to 50 bets (at least 2 for an accumulator).'],
      ['bets[].betTypeId', 'number', true, 'From GET bet-types.'],
      ['bets[].numbers', 'number[]', false, 'Single tickets: the numbers picked, 1–90, each once. Banker: just the banker number.'],
      ['bets[].againstNumbers', 'number[]', false, 'Against bets only: the numbers played against. None may also be in numbers.'],
      ['bets[].stakePerLine', 'number', false, 'Single tickets: required. What to put on each line.'],
      ['bets[].drawSet', 'string', false, 'winning (default), machine, or double (half the stake on each).'],
    ],
    examples: [
      { title: 'A single ticket', about: 'Perm 2 on 7, 21 and 45 at ₦100 a line (3 lines), and 2 Direct on 18 and 40 at ₦50 (1 line). Cost: ₦350; commission at 5%: ₦17.50.', request: { method: 'POST', path: 'tickets', body: placeSingle }, response: { status: '201 Created', body: placedTicket } },
      { title: 'Banker', about: 'One number against all 89 others: 89 lines. At ₦10 a line it costs ₦890.', request: { method: 'POST', path: 'tickets', body: { reference: 'order-10047', customerId: CUSTOMER_ID, dailyGameId: GAME.id, bets: [{ betTypeId: BANKER, numbers: [7], stakePerLine: 10 }] } } },
      { title: 'Against', about: '4 and 9 against 33, 61 and 80: 2 × 3 = 6 lines, ₦120 at ₦20 a line.', request: { method: 'POST', path: 'tickets', body: { reference: 'order-10048', customerId: CUSTOMER_ID, dailyGameId: GAME.id, bets: [{ betTypeId: AGAINST, numbers: [4, 9], againstNumbers: [33, 61, 80], stakePerLine: 20 }] } } },
      { title: 'On the machine numbers', about: 'Only when the draw has machineNumbersAllowed. With double, half the stake plays the winning numbers and half the machine numbers.', request: { method: 'POST', path: 'tickets', body: { reference: 'order-10049', customerId: CUSTOMER_ID, dailyGameId: GAME.id, bets: [{ betTypeId: DIRECT2, numbers: [18, 40], stakePerLine: 50, drawSet: 'machine' }, { betTypeId: PERM2, numbers: [3, 11, 64], stakePerLine: 100, drawSet: 'double' }] } } },
      { title: 'An accumulator', about: 'One stake on 2 or more markets (ticketType accumulator), each at most once. All must win. It can win at most ₦500,000.', request: { method: 'POST', path: 'tickets', body: { reference: 'order-10050', customerId: CUSTOMER_ID, dailyGameId: GAME.id, type: 'accumulator', stake: 200, bets: [{ betTypeId: 41 }, { betTypeId: 52 }, { betTypeId: 60 }] } } },
    ],
    fields: [
      ['ticketId', 'MaxiLotto’s id for the ticket.'],
      ['status', 'pending until the draw, then won, lost, cancelled or paid.'],
      ['stake, possibleWin', 'What the ticket cost, and the most it can pay.'],
      ['customer', 'The customer it is for: id and your externalReference.'],
      ['commission', 'Commission paid to you on it.'],
      ['bets[].lines', 'How many lines MaxiLotto worked out for the bet.'],
      ['balanceAfter', 'Your wallet balance once the ticket was paid for and the commission paid (only in this answer).'],
    ],
    errors: [
      ['400 customer_required', 'customerId is missing. Record the customer first.'],
      ['404 customer_not_found', 'You have no customer with that id.'],
      ['403 customer_blocked', 'MaxiLotto has blocked this customer.'],
      ['400 game_not_open', 'The draw has closed or does not exist.'],
      ['400 invalid_ticket', 'The ticket breaks a rule: the wrong count of numbers, a number outside 1–90, a stake outside the bet type’s minStake/maxStake, more than 50 bets. The message says which.'],
      ['400 invalid_numbers', 'A number picked twice, a Banker with more than one number, or againstNumbers missing or where they do not belong.'],
      ['400 invalid_stake', 'stakePerLine missing on a single ticket, stake sent on a single ticket, an accumulator stake under ₦50 or able to win over ₦500,000, or more than your max stake per ticket.'],
      ['400 invalid_bet_type', 'No such bet type, or it does not fit this ticket type.'],
      ['400 invalid_draw_set', 'machine or double on a draw without machine numbers.'],
      ['402 insufficient_balance', 'The stake is more than available to play. Nothing was charged.'],
      ['402 daily_limit_reached', 'It would pass your daily stake limit. The message says what is left today.'],
      ['403 permission_denied', 'MaxiLotto has not allowed this account to play.'],
      ['403 play_disabled', 'Play is paused for now. Try later.'],
      ['409 reference_reused', 'This reference was used for a different ticket.'],
    ],
  },
  {
    id: 'cancel-ticket',
    method: 'POST',
    path: 'tickets/{ticketId}/cancel',
    title: 'Cancel a ticket',
    about: <CancelAbout />,
    pathParams: [['ticketId', 'number', true, 'The ticket to cancel.']],
    body: [['reason', 'string', false, 'Why, kept in your account’s history. At most 200 characters.']],
    examples: [{ request: { method: 'POST', path: 'tickets/5510290/cancel', body: { reason: 'Customer changed their mind' } }, response: { status: '200 OK', body: cancelledTicket } }],
    fields: [
      ['status', 'cancelled.'],
      ['refund', 'The stake put back in your wallet (only in this answer).'],
      ['commissionReversed', 'The commission taken back.'],
      ['balanceAfter', 'Your wallet balance after both.'],
    ],
    errors: [
      ['409 cancel_window_passed', 'The ticket is older than your cancel window. The message says when the window ended.'],
      ['409 game_closed', 'The draw has closed. No window setting changes this.'],
      ['409 ticket_settled', 'The ticket has won, lost or been paid.'],
      ['409 not_cancellable', 'The ticket was placed on the website, not through the API.'],
      ['403 permission_denied', 'MaxiLotto has not allowed this account to cancel tickets.'],
      ['404 ticket_not_found', 'You have no ticket with that id.'],
      ['400 invalid_reason', 'reason is over 200 characters.'],
    ],
    notes: (
      <p>
        Cancelling a ticket that is already cancelled (by you or by MaxiLotto) answers <Code>200 OK</Code> with the ticket as it is: nothing is
        refunded twice, and no second webhook is sent. MaxiLotto can also cancel tickets, or a whole draw; you are told with{' '}
        <Code>ticket.cancelled</Code>.
      </p>
    ),
  },
  {
    id: 'list-tickets',
    method: 'GET',
    path: 'tickets',
    title: 'List tickets',
    about: 'Tickets placed in a date range, newest first, including tickets placed on the website (their customer is null). Each item is the top part of a ticket, without bets and result.',
    query: [
      ...dateQuery(7).slice(0, 2),
      ['status', 'string', false, 'Only tickets that are pending, won, lost, cancelled or paid.'],
      ['customerId', 'number', false, 'Only this customer’s tickets.'],
      ['dailyGameId', 'number', false, 'Only tickets on this draw.'],
      ...dateQuery(7).slice(2),
    ],
    examples: [{ request: { method: 'GET', path: 'tickets', query: { from: '2026-12-14', to: '2026-12-20', customerId: String(CUSTOMER_ID), status: 'won' } }, response: { status: '200 OK', body: page([{ ...ticketSummary, status: 'won', wonAmount: 24000, settledAt: '2026-12-20T20:05:01+01:00' }]) } }],
    fields: [['reference', 'Set only on tickets placed through the API.'], ['settledAt', 'When it was settled (null while pending).'], ['commissionReversed', 'Commission taken back when it was cancelled (0 otherwise).']],
  },
  {
    id: 'get-ticket',
    method: 'GET',
    path: 'tickets/{ticketId}',
    title: 'Get one ticket',
    about: 'One ticket with all its bets. Once the draw’s numbers are out, result holds them.',
    pathParams: [['ticketId', 'number', true, 'From the ticket you placed or the list.']],
    examples: [{ request: { method: 'GET', path: `tickets/${TICKET_ID}` }, response: { status: '200 OK', body: settledTicket } }],
    fields: [
      ['bets[].status, bets[].wonAmount', 'How each bet did.'],
      ['result.winning', 'The winning numbers of the draw.'],
      ['result.machine', 'The machine numbers, when the draw has them.'],
    ],
    errors: [['404 ticket_not_found', 'You have no ticket with that id.']],
  },
  {
    id: 'transactions',
    method: 'GET',
    path: 'transactions',
    title: 'Transactions',
    about: 'Every movement on your wallet in a date range, newest first: tickets, commission, winnings, refunds, deposits and payouts.',
    query: dateQuery(7),
    examples: [{
      request: { method: 'GET', path: 'transactions', query: { from: '2026-12-20', to: '2026-12-20' } },
      response: {
        status: '200 OK',
        body: page([
          { id: 901240, date: '2026-12-20T20:05:01+01:00', type: 'Winning', code: 'WIN', direction: 'credit', amount: 24000, balanceAfter: 123667.5, ticketId: TICKET_ID, description: null },
          { id: 901224, date: '2026-12-20T14:05:43+01:00', type: 'Partner Commission', code: 'PCM', direction: 'credit', amount: 17.5, balanceAfter: 99667.5, ticketId: TICKET_ID, description: null },
          { id: 901223, date: '2026-12-20T14:05:43+01:00', type: 'Bet Placed', code: 'BP', direction: 'debit', amount: 350, balanceAfter: 99650, ticketId: TICKET_ID, description: null },
        ]),
      },
    }],
    fields: [
      ['type, code', 'What it was. PCM is commission paid, PCMR commission taken back, BPR a cancelled ticket’s refund.'],
      ['direction', 'credit (money in) or debit (money out). amount is always positive.'],
      ['balanceAfter', 'The wallet balance right after it.'],
      ['ticketId', 'The ticket it belongs to, if any.'],
    ],
  },
  {
    id: 'commissions',
    method: 'GET',
    path: 'commissions',
    title: 'Commissions',
    about: 'Each commission paid and taken back in a date range, newest first, with the totals for the whole range.',
    query: [...dateQuery(30).slice(0, 2), ['customerId', 'number', false, 'Only this customer’s tickets.'], ...dateQuery(30).slice(2)],
    examples: [{
      request: { method: 'GET', path: 'commissions', query: { from: '2026-12-20', to: '2026-12-20' } },
      response: {
        status: '200 OK',
        body: {
          from: '2026-12-20', to: '2026-12-20', paid: 35, takenBack: 17.5, net: 17.5,
          ...page([
            { id: 901330, type: 'reversal', ticketId: 5510290, customer: customerRef, stake: 350, ratePercent: 5, amount: 17.5, date: '2026-12-20T14:09:12+01:00' },
            { id: 901301, type: 'commission', ticketId: 5510290, customer: customerRef, stake: 350, ratePercent: 5, amount: 17.5, date: '2026-12-20T14:07:02+01:00' },
            { id: 901224, type: 'commission', ticketId: TICKET_ID, customer: customerRef, stake: 350, ratePercent: 5, amount: 17.5, date: '2026-12-20T14:05:43+01:00' },
          ]),
        },
      },
    }],
    fields: [
      ['type', 'commission, or reversal when it was taken back because the ticket was cancelled.'],
      ['ratePercent', 'The rate it was paid at.'],
      ['paid, takenBack, net', 'Totals for the whole range, not just this page.'],
    ],
  },
  {
    id: 'deposits',
    method: 'GET',
    path: 'deposits',
    title: 'Deposits',
    about: 'Deposits credited to your wallet in a date range, newest first, to match against your own payments.',
    query: dateQuery(30),
    examples: [{ request: { method: 'GET', path: 'deposits', query: { from: '2026-12-01', to: '2026-12-20' } }, response: { status: '200 OK', body: page([{ id: 30418, amount: 400000, provider: 'PayStack WebPay Deposit', providerReference: 'T928374650192', receivedAt: '2026-12-19T10:22:31+01:00', reversal: false, balanceAfter: 100000 }]) } }],
    fields: [['provider, providerReference', 'How it was paid, and the payment’s reference with that provider.'], ['reversal', 'true when a deposit was taken back.']],
  },
  {
    id: 'request-payout',
    method: 'POST',
    path: 'payouts',
    title: 'Withdrawing (request a payout)',
    about: <WithdrawAbout />,
    body: [
      ['reference', 'string', true, 'Your own unique id for this payout.'],
      ['amount', 'number', true, 'Naira, more than 0, at most 2 decimals, at most withdrawable.'],
    ],
    examples: [{ request: { method: 'POST', path: 'payouts', body: { reference: 'wd-2026-12-20-001', amount: 50000 } }, response: { status: '201 Created', body: payout } }],
    fields: [
      ['status, statusCode', 'Where the payout stands, as the website shows it.'],
      ['paid', 'true once the money has been sent to your bank.'],
    ],
    errors: [
      ['402 insufficient_balance', 'More than withdrawable, or the balance is below ₦0.'],
      ['400 payout_details_missing', 'No bank account saved on the website, or details missing.'],
      ['400 daily_limit_exceeded', 'Over today’s payout limit.'],
      ['400 invalid_amount', 'Zero, negative, more than 2 decimals, or outside the allowed range.'],
      ['403 permission_denied', 'MaxiLotto has not allowed this account to request payouts.'],
      ['403 account_not_allowed', 'The account cannot be paid out yet (e.g. not verified).'],
    ],
    notes: <p>With a webhook you are told when the payout is requested and when it is paid (<Code>payout.requested</Code>, <Code>payout.completed</Code>), so you do not need to keep asking.</p>,
  },
  {
    id: 'list-payouts',
    method: 'GET',
    path: 'payouts',
    title: 'List payouts',
    about: 'Payouts requested in a date range, newest first.',
    query: dateQuery(30),
    examples: [{ request: { method: 'GET', path: 'payouts', query: { from: '2026-12-01', to: '2026-12-20' } }, response: { status: '200 OK', body: page([{ ...payout, status: 'Payout Reimbursed', statusCode: 'PAP', paid: true }]) } }],
    fields: [['paid', 'true once the money has reached your bank. Act on this rather than on status, whose names are the website’s.']],
  },
  {
    id: 'get-payout',
    method: 'GET',
    path: 'payouts/{payoutId}',
    title: 'Get one payout',
    about: 'One payout, to check where it stands.',
    pathParams: [['payoutId', 'number', true, 'From the payout you requested or the list.']],
    examples: [{ request: { method: 'GET', path: `payouts/${payout.payoutId}` }, response: { status: '200 OK', body: payout } }],
    errors: [['404 payout_not_found', 'You have no payout with that id.']],
  },
]

function EndpointSection({ spec }: { spec: EndpointSpec }) {
  return (
    <Section id={spec.id} title={spec.title}>
      <EndpointBar method={spec.method} path={spec.path} />
      {typeof spec.about === 'string' ? <p>{spec.about}</p> : spec.about}
      {spec.pathParams && <Params title="In the path" rows={spec.pathParams} />}
      {spec.query && <Params title="Query parameters" rows={spec.query} />}
      {spec.body && <Params title="Body" rows={spec.body} />}
      {spec.examples.map((ex, i) => (
        <div key={i} className="space-y-2">
          {ex.title && <h3 className="pt-2 font-semibold text-gray-900">{ex.title}</h3>}
          {ex.about && <p>{ex.about}</p>}
          <Example request={ex.request} />
          {ex.response && <Response status={ex.response.status} body={ex.response.body} />}
        </div>
      ))}
      {spec.fields && <Fields rows={spec.fields} />}
      {spec.errors && <Errors rows={spec.errors} />}
      {spec.notes}
    </Section>
  )
}

// ---------------------------------------------------------------- webhooks

const ticketEventBase = { ticketId: TICKET_ID, reference: 'order-10045', customer: customerRef, dailyGameId: GAME.id, game: GAME.name, drawDate: GAME.drawDate, type: 'single' }
const wonEventData = { ...ticketEventBase, status: 'won', stake: 350, wonAmount: 24000, result, settledAt: '2026-12-20T20:05:01+01:00' }

const webhookBody = (type: string, data: unknown, id = 'evt_6f1c9a0e2b7d4c13a8e5f0b2', createdAt = '2026-12-20T20:05:43+01:00') => ({ id, type, createdAt, data })

/** A sample data object for each event, as ApiWebhooks.cs (and the admin actions) build them */
const EVENT_DATA: Record<string, { data: unknown; notes?: string }> = {
  'ticket.placed': { data: { ...ticketEventBase, stake: 350, commission: 17.5, placedAt: '2026-12-20T14:05:43+01:00' }, notes: 'You already have the answer to POST /tickets; this is for keeping a second system in step.' },
  'ticket.won': { data: wonEventData, notes: 'The winnings are already in your wallet.' },
  'ticket.lost': { data: { ...wonEventData, ticketId: 5510244, reference: 'order-10052', status: 'lost', wonAmount: 0 } },
  'ticket.cancelled': { data: { ...ticketEventBase, ticketId: 5510290, reference: 'order-10051', stake: 350, cancelledBy: 'partner', reason: 'Customer changed their mind', refund: 350, commissionReversed: 17.5, balanceAfter: 99667.5, cancelledAt: '2026-12-20T14:09:12+01:00' }, notes: 'cancelledBy is partner (you), maxilotto, or draw_cancelled when the whole draw was cancelled.' },
  'ticket.result_changed': { data: { ...wonEventData, previous: { status: 'lost', wonAmount: 0 }, current: { status: 'won', wonAmount: 24000 }, walletChange: 24000 }, notes: 'walletChange is what the correction did to your wallet: negative when a win was taken back.' },
  'draw.payouts_held': { data: { dailyGameId: GAME.id, game: GAME.name, drawDate: GAME.drawDate, held: true, at: '2026-12-20T20:01:15+01:00', undecidedTickets: 214 }, notes: 'Wins on this draw are paid when the hold is lifted. undecidedTickets counts your tickets on it still waiting.' },
  'draw.payouts_released': { data: { dailyGameId: GAME.id, game: GAME.name, drawDate: GAME.drawDate, held: false, at: '2026-12-20T21:30:00+01:00', undecidedTickets: 214 } },
  'payout.requested': { data: payout },
  'payout.completed': { data: { ...payout, status: 'Payout Reimbursed', statusCode: 'PAP', paid: true }, notes: 'Act on paid: the status names are the website’s and may change. A transfer that fails is sent again by MaxiLotto, so there is no failure event: the payout stays requested until it is paid.' },
  'deposit.received': { data: { depositId: 30418, amount: 400000, provider: 'PayStack WebPay Deposit', providerReference: 'T928374650192', reversal: false, balanceAfter: 100000, receivedAt: '2026-12-19T10:22:31+01:00' } },
  'deposit.reversed': { data: { depositId: 30418, amount: 400000, provider: 'PayStack WebPay Deposit', providerReference: 'T928374650192', reversal: true, balanceAfter: -300000, receivedAt: '2026-12-19T15:40:02+01:00' }, notes: 'MaxiLotto staff took the amount back out of your wallet. balanceAfter can be below zero, and below minus your credit limit: new tickets are then refused until available to play covers them.' },
  'wallet.low_balance': { data: { availableToPlay: 42000, alertAmount: 50000, balance: -458000, creditLimit: 500000, at: '2026-12-20T18:15:00+01:00' }, notes: 'Sent once each time available to play drops below your alert; again only after it has gone back up.' },
  'credit.limit_changed': { data: { previous: 500000, current: 750000, reason: 'Raised for the Christmas draws', changedAt: '2026-12-20T09:00:00+01:00' } },
  'account.permissions_changed': { data: { changes: [{ field: 'Cancel window (minutes)', from: '5', to: '10' }], permissions: { createCustomers: true, play: true, cancel: true, cancelWindowMinutes: 10, requestPayouts: true, commissionPercent: 5, maxStakePerTicket: null, dailyStakeLimit: null, noDepositBonus: true, noPromotions: true, webhookEvents: ['ticket.won', 'ticket.cancelled'], allowedIps: [] }, reason: null, changedAt: '2026-12-20T09:00:00+01:00' } },
  'customer.blocked': { data: { customer: customerRef, reason: 'Duplicate account', at: '2026-12-20T11:00:00+01:00' }, notes: 'Tickets for this customer are refused until they are unblocked.' },
  'customer.unblocked': { data: { customer: customerRef, reason: 'Checked and cleared', at: '2026-12-21T09:30:00+01:00' } },
  'account.switched_off': { data: { switchedOffAt: '2026-12-20T22:00:00+01:00', reason: 'Requested by the partner' }, notes: 'The only event sent while access is off.' },
  'webhook.test': { data: { message: 'This is a test event from MaxiLotto. Your webhook is reachable when you answer with any 2xx status.' } },
}

function Webhooks() {
  return (
    <Section id="webhooks" title="How webhooks work">
      <p>
        A webhook is an address on your server that MaxiLotto calls when something happens, so you do not have to keep asking. Set it on the{' '}
        <b>Webhooks</b> tab; you get a <b>signing secret</b> (<Code>whsec_…</Code>) to check that each call really comes from MaxiLotto.
      </p>
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>Something happens, e.g. a ticket wins. Within a minute MaxiLotto sends an HTTPS POST to your address.</li>
        <li>Your server checks the signature, stores the event id, and answers with any 2xx status within 10 seconds.</li>
        <li>Then it does its own work (pay your customer, update your order…).</li>
      </ol>
      <CodeBlock
        title="What arrives at your server"
        code={`POST /maxilotto/webhook HTTP/1.1
Content-Type: application/json
User-Agent: MaxiLotto-Webhooks/1.0
X-MaxiLotto-Event: ticket.won
X-MaxiLotto-Delivery: evt_6f1c9a0e2b7d4c13a8e5f0b2
X-MaxiLotto-Timestamp: 1797793550
X-MaxiLotto-Signature: v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd

${JSON.stringify(webhookBody('ticket.won', wonEventData))}`}
      />
      <Table
        head={['Header', 'What it is']}
        rows={[
          ['X-MaxiLotto-Event', 'The event type, also in the body as type.'],
          ['X-MaxiLotto-Delivery', 'The event id, also in the body as id. The same on every retry and resend of that event.'],
          ['X-MaxiLotto-Timestamp', 'When this attempt was sent, in Unix seconds.'],
          ['X-MaxiLotto-Signature', 'v1= and the signature, see Checking the signature.'],
        ]}
      />
      <h3 className="pt-2 font-semibold text-gray-900">If your server does not answer</h3>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Any answer other than 2xx, or none within 10 seconds, is a failure.</li>
        <li>The event is sent again after 30 seconds, 2 minutes, 10 minutes, 30 minutes, then 1, 3, 6 and 12 hours. After that it is marked failed; you can still resend it for 30 days.</li>
        <li>After 5 failures in a row we email your notification address, at most once a day.</li>
        <li>The Webhooks tab lists every event with the answer your server gave.</li>
      </ul>
      <h3 className="pt-2 font-semibold text-gray-900">Good to know</h3>
      <ul className="list-disc space-y-1.5 pl-5">
        <li><b>At least once:</b> an event can arrive more than once. See Deduplicating events.</li>
        <li><b>Order is not guaranteed.</b> Use <Code>createdAt</Code>, and when in doubt read the ticket or payout with the API.</li>
        <li><b>Customers are named by id and externalReference only.</b> Names, emails and phone numbers never go out in webhooks.</li>
        <li>The address must be https on the public internet. Redirects are not followed.</li>
        <li>Only what happens after the address is set is sent. While API access is off, events wait and are sent if it is switched on again within 30 days.</li>
        <li>Press <b>Send test event</b> on the Webhooks tab to try your endpoint.</li>
      </ul>
    </Section>
  )
}

function WebhookEvents() {
  const mine = useContext(MineContext)
  const all = [...WEBHOOK_EVENTS, ...ALWAYS_SENT_EVENTS]
  const [open, setOpen] = useState('ticket.won')
  const event = all.find((e) => e.type === open) ?? all[0]
  const sample = EVENT_DATA[event.type]
  const always = ALWAYS_SENT_EVENTS.some((e) => e.type === event.type)
  const on = always || mine.events.includes(event.type)
  return (
    <Section id="webhook-events" title="Events">
      <p>
        MaxiLotto chooses which of these events your account receives; the Webhooks tab shows the choice
        {mine.known && <> (you get {mine.events.length} of {WEBHOOK_EVENTS.length}, plus the two that are always sent)</>}. Ask MaxiLotto to
        switch one on or off. Every event has the same envelope: <Code>id</Code>, <Code>type</Code>, <Code>createdAt</Code>, and the details
        in <Code>data</Code>.
      </p>
      <p>Pick an event to see its body{mine.known && ' (yours are highlighted)'}:</p>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Webhook events">
        {all.map((e) => {
          const yours = mine.known && (ALWAYS_SENT_EVENTS.some((a) => a.type === e.type) || mine.events.includes(e.type))
          return (
            <button
              key={e.type}
              type="button"
              role="tab"
              aria-selected={open === e.type}
              onClick={() => setOpen(e.type)}
              className={cn(
                'rounded-lg border px-3 py-1.5 font-mono text-xs',
                open === e.type ? 'border-blue-600 bg-blue-600 text-white' : yours ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
              )}
            >
              {e.type}
            </button>
          )
        })}
      </div>
      <p>
        <b>When:</b> {event.when} {sample?.notes}{' '}
        {always ? <span className="text-gray-500">Always sent.</span> : mine.known ? <span className="text-gray-500">{on ? 'Switched on for you.' : 'Not switched on for you.'}</span> : null}
      </p>
      <CodeBlock title={`${event.type} body`} code={prettyJson(webhookBody(event.type, sample?.data ?? {}))} />
    </Section>
  )
}

function WebhookSignature() {
  return (
    <Section id="webhook-signature" title="Checking the signature">
      <p>Check every call before you trust it. It takes three steps:</p>
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>Take the raw body exactly as it arrived (before parsing it) and the <Code>X-MaxiLotto-Timestamp</Code> header.</li>
        <li>Work out HMAC-SHA256 of <Code>{'{timestamp}.{raw body}'}</Code> with your signing secret as the key, in hex, and put <Code>v1=</Code> in front.</li>
        <li>It must equal <Code>X-MaxiLotto-Signature</Code>, and the timestamp must be less than 5 minutes old. Otherwise answer 400 and ignore it.</li>
      </ol>
      <p>A resent event is signed again, with a new timestamp and your current secret, so the same checks work.</p>
      <CodeBlock
        title="Node.js (Express)"
        code={`const crypto = require('crypto')
const express = require('express')
const app = express()

// express.raw keeps the body exactly as it arrived, which the signature needs
app.post('/maxilotto/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const timestamp = req.get('X-MaxiLotto-Timestamp')
  const signature = req.get('X-MaxiLotto-Signature') || ''
  const expected = 'v1=' + crypto
    .createHmac('sha256', process.env.MAXILOTTO_WEBHOOK_SECRET)
    .update(\`\${timestamp}.\${req.body}\`)
    .digest('hex')

  const fresh = Math.abs(Date.now() / 1000 - Number(timestamp)) < 300
  const valid = signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  if (!fresh || !valid) return res.sendStatus(400)

  const event = JSON.parse(req.body)
  res.sendStatus(200) // answer first, then do the work

  if (!(await firstTimeSeen(event.id))) return // see Deduplicating events
  if (event.type === 'ticket.won') {
    // e.g. pay customer event.data.customer.externalReference event.data.wonAmount for order event.data.reference
  }
})

app.listen(3000)`}
      />
      <CodeBlock
        title="Python (Flask)"
        code={`import hashlib, hmac, os, time
from flask import Flask, request, abort

app = Flask(__name__)

@app.post("/maxilotto/webhook")
def maxilotto_webhook():
    timestamp = request.headers.get("X-MaxiLotto-Timestamp", "")
    signature = request.headers.get("X-MaxiLotto-Signature", "")
    raw = request.get_data()  # the body exactly as it arrived
    expected = "v1=" + hmac.new(
        os.environ["MAXILOTTO_WEBHOOK_SECRET"].encode(),
        timestamp.encode() + b"." + raw,
        hashlib.sha256,
    ).hexdigest()

    if not timestamp.isdigit() or abs(time.time() - int(timestamp)) > 300:
        abort(400)
    if not hmac.compare_digest(signature, expected):
        abort(400)

    event = request.get_json()
    if first_time_seen(event["id"]):  # see Deduplicating events
        if event["type"] == "ticket.won":
            pass  # e.g. pay event["data"]["customer"]["externalReference"] event["data"]["wonAmount"]
    return "", 200`}
      />
      <CodeBlock
        title="PHP"
        code={`<?php
$raw = file_get_contents('php://input');
$timestamp = $_SERVER['HTTP_X_MAXILOTTO_TIMESTAMP'] ?? '';
$signature = $_SERVER['HTTP_X_MAXILOTTO_SIGNATURE'] ?? '';
$expected = 'v1=' . hash_hmac('sha256', $timestamp . '.' . $raw, getenv('MAXILOTTO_WEBHOOK_SECRET'));

if (!ctype_digit($timestamp) || abs(time() - (int)$timestamp) > 300 || !hash_equals($expected, $signature)) {
    http_response_code(400);
    exit;
}

$event = json_decode($raw, true);
http_response_code(200);
// handle $event['type'] and $event['data'], skipping ids you have already handled`}
      />
    </Section>
  )
}

function WebhookDedupe() {
  return (
    <Section id="webhook-dedupe" title="Deduplicating events">
      <p>
        The same event can reach you more than once: a retry after your server answered too slowly, or a resend. It always has the same{' '}
        <Code>id</Code> (also in <Code>X-MaxiLotto-Delivery</Code>). Handle each id once:
      </p>
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>Keep a table of event ids you have handled, with the id as a unique key.</li>
        <li>When an event arrives, try to insert its id. If it is already there, answer 200 and stop.</li>
        <li>Do the work only after the insert succeeded, in the same database transaction if you can, so two copies arriving together cannot both pay.</li>
      </ol>
      <CodeBlock
        title="SQL (PostgreSQL)"
        code={`CREATE TABLE maxilotto_events (
  id          varchar(40) PRIMARY KEY,   -- evt_…
  type        varchar(40) NOT NULL,
  received_at timestamp   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 1 row inserted: the first time, handle it. 0 rows: seen before, skip it.
INSERT INTO maxilotto_events (id, type) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING;`}
      />
      <Tip>
        Different events about the same ticket have different ids: a ticket can send <Code>ticket.won</Code> and later{' '}
        <Code>ticket.result_changed</Code>. Deduplicate on the event id, not the ticket id, and use each event’s figures.
      </Tip>
      <p>Keep ids for at least 30 days: after that an event can no longer be resent.</p>
    </Section>
  )
}

function WebhookResend() {
  return (
    <Section id="webhook-resend" title="Resending a webhook">
      <p>
        Missed an event, or fixed a bug on your side? Any event from the last 30 days can be sent again: from the <b>Webhooks</b> tab (Resend,
        or Resend all failed), or with the API. A resend posts the same event (same id and body) with a new timestamp and signature, to your
        current address. If it fails, the normal retries start again.
      </p>
      <EndpointBar method="GET" path="webhooks/events" />
      <p>
        Your events, newest first, with how delivery went. Filter with <Code>status</Code> (delivered, pending, retrying, failed),{' '}
        <Code>type</Code>, <Code>customerId</Code>, <Code>from</Code> and <Code>to</Code>.
      </p>
      <Example request={{ method: 'GET', path: 'webhooks/events', query: { status: 'failed' } }} />
      <Response status="200 OK" body={page([{ id: 'evt_6f1c9a0e2b7d4c13a8e5f0b2', type: 'ticket.won', createdAt: '2026-12-20T20:05:43+01:00', status: 'failed', attempts: 9, lastAttemptAt: '2026-12-21T18:05:43+01:00', lastStatusCode: 503, lastError: 'HTTP 503', deliveredAt: null, nextAttemptAt: null, customerId: CUSTOMER_ID, ticketId: TICKET_ID, resendCount: 0, lastResentAt: null, lastResentBy: null }])} />
      <EndpointBar method="GET" path="webhooks/events/{eventId}" />
      <p>One event, with <Code>body</Code>: exactly what is posted and signed.</p>
      <EndpointBar method="POST" path="webhooks/events/{eventId}/resend" />
      <p>Sends one event again. Answers with the event, now pending.</p>
      <Example request={{ method: 'POST', path: 'webhooks/events/evt_6f1c9a0e2b7d4c13a8e5f0b2/resend' }} />
      <EndpointBar method="POST" path="webhooks/events/resend-failed" />
      <p>Sends every failed event made in the dates again (default the last 30 days), at most 500 per call. Call again while <Code>remaining</Code> is more than 0.</p>
      <Example request={{ method: 'POST', path: 'webhooks/events/resend-failed', body: { from: '2026-12-14', to: '2026-12-20' } }} />
      <Response status="200 OK" body={{ queued: 37, failed: 37, remaining: 0 }} />
      <Errors
        rows={[
          ['429 resend_too_soon', 'This event was resent less than a minute ago.'],
          ['410 event_expired', 'The event is over 30 days old.'],
          ['404 event_not_found', 'You have no event with that id.'],
          ['400 no_webhook', 'There is no webhook address to send to. Set one on the Webhooks tab.'],
        ]}
      />
    </Section>
  )
}

function Troubleshooting() {
  const rows: [string, ReactNode][] = [
    ['401 unauthorized on every call', <>The Authorization header is missing or wrong. It must be exactly <Code>Authorization: Bearer eyJ…</Code>, with the token from login.</>],
    ['401 token_expired', 'The token ran out. Log in again; the helper under Logging in does this for you.'],
    ['401 invalid_credentials at login', 'The key or secret is wrong. Copy them again; the secret starts with mxs_. Lost the secret? Make a new key and revoke the old one.'],
    ['403 api_access_inactive', 'MaxiLotto has switched API access off for this account. Your keys work again when it is switched on.'],
    ['403 permission_denied', 'MaxiLotto has not allowed what you tried. The message names the permission; see Permissions.'],
    ['400 customer_required', 'Every ticket needs a customerId. Record the customer with POST /customers first.'],
    ['409 customer_exists', 'You already recorded this email with other details. Use error.customerId, or change them with POST /customers/{id}.'],
    ['400 game_not_open', 'The draw closed (look at closesAt) or the id is wrong. Read GET daily-games again.'],
    ['402 insufficient_balance', 'The stake is more than available to play. Deposit on the website, or wait for winnings. Nothing was charged.'],
    ['409 cancel_window_passed or game_closed', 'Too late to cancel: the window has passed or the draw has closed.'],
    ['409 reference_reused', 'The reference was already used for something different. Use a new reference for every new ticket or payout.'],
    ['My webhook gets nothing', 'Check the address is https and reachable from the internet, then press Send test event and look at the list on the Webhooks tab: it shows the answer your server gave. Check that MaxiLotto has switched the event on for you.'],
    ['The signature never matches', 'Use the raw body exactly as it arrived (not re-encoded JSON), the timestamp header, a full stop between them, and the current signing secret.'],
    ['curl does nothing on Windows', 'In PowerShell, curl is a different command: use curl.exe, or Git Bash.'],
  ]
  return (
    <Section id="troubleshooting" title="Troubleshooting">
      <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100">
        {rows.map(([q, a]) => (
          <div key={q} className="grid gap-1 p-3 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-4">
            <dt className="font-mono text-xs font-semibold text-gray-900">{q}</dt>
            <dd className="text-gray-600">{a}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

// ---------------------------------------------------------------- building blocks

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={`api-${id}`} className="scroll-mt-24 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-3 text-lg font-bold text-gray-900">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-gray-700">{children}</div>
    </section>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="rounded-xl border border-gray-100 bg-gray-50 p-4">
      <div className="mb-1 flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{n}</span>
        <span className="font-semibold text-gray-900">{title}</span>
      </div>
      <p className="text-gray-600">{children}</p>
    </li>
  )
}

function QuickStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="relative border-l-2 border-blue-100 pb-2 pl-6">
      <span className="absolute -left-[13px] top-0 flex size-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{n}</span>
      <h3 className="mb-2 font-semibold text-gray-900">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function EndpointBar({ method, path }: { method: 'GET' | 'POST'; path: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-sm">
      <span className={cn('rounded-md px-2 py-0.5 text-xs font-bold text-white', method === 'GET' ? 'bg-emerald-600' : 'bg-blue-600')}>{method}</span>
      <span className="break-all text-gray-800">/{path}</span>
    </div>
  )
}

/** One request in the reader's chosen language */
function Example({ request }: { request: SampleRequest }) {
  const { lang, setLang } = useContext(LangContext)
  const base = useContext(BaseContext)
  const code = snippet(lang, base, request)
  const { copied, copy } = useCopy()
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-2 py-1">
        <div className="flex gap-1" role="tablist" aria-label="Example language">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="tab"
              aria-selected={lang === l.id}
              onClick={() => setLang(l.id)}
              className={cn('rounded-md px-2.5 py-1 text-xs font-semibold', lang === l.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white')}
            >
              {l.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => copy(code, 'Example copied')} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white">
          {copied === code ? <CheckIcon className="size-3.5 text-green-400" /> : <CopyIcon className="size-3.5" />}
          {copied === code ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[12.5px] leading-relaxed"><code>{code}</code></pre>
    </div>
  )
}

function Response({ status, body }: { status: string; body: unknown }) {
  const ok = status.startsWith('2')
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
      <div className="flex items-center gap-2 border-b border-gray-200 px-3 py-1.5 text-xs">
        <span className="font-semibold uppercase tracking-wider text-gray-500">Response</span>
        <span className={cn('rounded-full px-2 py-0.5 font-mono font-semibold', ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>{status}</span>
      </div>
      <pre className="max-h-96 overflow-auto p-4 text-[12.5px] leading-relaxed text-gray-800"><code>{prettyJson(body)}</code></pre>
    </div>
  )
}

function Params({ title, rows }: { title: string; rows: ParamRow[] }) {
  // A grid rather than a table: on a phone each parameter stacks (name and type, then what it is)
  return (
    <div>
      <h3 className="mb-1.5 font-semibold text-gray-900">{title}</h3>
      <div className="divide-y divide-gray-100 rounded-xl border border-gray-100">
        {rows.map(([name, type, required, about]) => (
          <div key={name} className="grid gap-1 px-3 py-2 sm:grid-cols-[minmax(0,200px)_130px_minmax(0,1fr)] sm:gap-4">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:contents">
              <span className="break-all font-mono text-xs font-semibold text-gray-900 sm:pt-0.5">{name}</span>
              <span className="text-xs text-gray-500 sm:pt-0.5">
                {type}
                {required ? <span className="ml-1.5 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">required</span> : <span className="ml-1.5 text-[10px] text-gray-400">optional</span>}
              </span>
            </div>
            <div className="text-gray-600">{about}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Fields({ rows }: { rows: FieldRow[] }) {
  return (
    <div>
      <h3 className="mb-1.5 font-semibold text-gray-900">What the answer means</h3>
      <dl className="divide-y divide-gray-100 rounded-xl border border-gray-100">
        {rows.map(([name, about]) => (
          <div key={name} className="grid gap-1 px-3 py-2 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-4">
            <dt className="font-mono text-xs font-semibold text-gray-900">{name}</dt>
            <dd className="text-gray-600">{about}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Errors({ rows }: { rows: FieldRow[] }) {
  return (
    <div>
      <h3 className="mb-1.5 font-semibold text-gray-900">Errors you may get</h3>
      <dl className="divide-y divide-gray-100 rounded-xl border border-amber-100 bg-amber-50/40">
        {rows.map(([code, about]) => (
          <div key={code} className="grid gap-1 px-3 py-2 sm:grid-cols-[190px_minmax(0,1fr)] sm:gap-4">
            <dt className="font-mono text-xs font-semibold text-amber-900">{code}</dt>
            <dd className="text-gray-600">{about}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[0.85em] text-gray-800">{children}</code>
}

function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  const Icon = tone === 'warn' ? TriangleAlert : Info
  return (
    <p className={cn('flex gap-2 rounded-xl p-3', tone === 'warn' ? 'bg-amber-50 text-amber-900' : 'bg-blue-50 text-blue-900')}>
      <Icon className="mt-0.5 size-4 flex-shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function Tip({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 rounded-xl bg-emerald-50 p-3 text-emerald-900">
      <Lightbulb className="mt-0.5 size-4 flex-shrink-0" />
      <span>{children}</span>
    </p>
  )
}

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <>
      {/* phones: one card per row, each value under its heading */}
      <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 sm:hidden">
        {rows.map((r, i) => (
          <div key={i} className="space-y-1 px-3 py-2">
            <div className="font-semibold text-gray-900">{r[0]}</div>
            {r.slice(1).map((c, j) => (
              <div key={j} className="text-gray-600">
                {head.length > 2 && <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{head[j + 1]}</span>}
                {c}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-xl border border-gray-100 sm:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
            <tr>{head.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r, i) => (
              <tr key={i} className="align-top">
                {r.map((c, j) => (
                  <td key={j} className={cn('px-3 py-2', j === 0 ? 'font-semibold text-gray-900' : 'text-gray-600')}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
