// The webhook events MaxiLotto can send a partner, in the order the API lists them (ApiWebhookEventTypes in the
// online backend). MaxiLotto chooses which ones each account gets; the partner sees the choice but cannot change it.

export interface WebhookEventInfo {
  type: string
  label: string
  /** When it is sent, in a sentence */
  when: string
  /** On when access is first switched on */
  defaultOn: boolean
}

export const WEBHOOK_EVENTS: WebhookEventInfo[] = [
  { type: 'ticket.placed', label: 'Ticket placed', when: 'A ticket was placed through the API, with the commission paid on it.', defaultOn: false },
  { type: 'ticket.won', label: 'Ticket won', when: 'A ticket won and the winnings are in your wallet.', defaultOn: true },
  { type: 'ticket.lost', label: 'Ticket lost', when: 'A ticket lost. Off unless you ask: there can be many.', defaultOn: false },
  { type: 'ticket.cancelled', label: 'Ticket cancelled', when: 'A ticket was cancelled, by you, by MaxiLotto, or with its whole draw; the stake is back in your wallet.', defaultOn: true },
  { type: 'ticket.result_changed', label: 'Result corrected', when: 'A settled ticket’s result changed after a correction, with the old and new result and the wallet change.', defaultOn: true },
  { type: 'draw.payouts_held', label: 'Draw payouts held', when: 'MaxiLotto is holding a draw’s winnings, so wins on it will come later.', defaultOn: true },
  { type: 'draw.payouts_released', label: 'Draw payouts released', when: 'The hold was lifted and the draw’s winnings are paid.', defaultOn: true },
  { type: 'payout.requested', label: 'Payout requested', when: 'A withdrawal to your bank account was asked for.', defaultOn: true },
  { type: 'payout.completed', label: 'Payout paid', when: 'A withdrawal reached your bank. If a transfer fails, MaxiLotto sends it again; you hear only when it is paid.', defaultOn: true },
  { type: 'deposit.received', label: 'Deposit received', when: 'Money was added to your wallet.', defaultOn: true },
  { type: 'deposit.reversed', label: 'Deposit reversed', when: 'MaxiLotto took a deposit back out of your wallet, for example a payment your bank reversed.', defaultOn: true },
  { type: 'wallet.low_balance', label: 'Low balance', when: 'Available to play fell below your alert amount (set on the Overview tab).', defaultOn: true },
  { type: 'credit.limit_changed', label: 'Credit limit changed', when: 'MaxiLotto changed your credit limit.', defaultOn: true },
  { type: 'account.permissions_changed', label: 'Permissions changed', when: 'MaxiLotto changed what your account may do.', defaultOn: true },
  { type: 'customer.blocked', label: 'Customer blocked', when: 'MaxiLotto blocked one of your customers: tickets for them are refused.', defaultOn: true },
  { type: 'customer.unblocked', label: 'Customer unblocked', when: 'MaxiLotto unblocked one of your customers.', defaultOn: true },
]

/** Always sent, whatever is chosen */
export const ALWAYS_SENT_EVENTS: WebhookEventInfo[] = [
  { type: 'account.switched_off', label: 'Access switched off', when: 'MaxiLotto switched your API access off. Sent even though access is now off.', defaultOn: true },
  { type: 'webhook.test', label: 'Test event', when: 'You pressed Send test event.', defaultOn: true },
]

export const eventLabel = (type: string) =>
  WEBHOOK_EVENTS.find((e) => e.type === type)?.label ?? ALWAYS_SENT_EVENTS.find((e) => e.type === type)?.label ?? type
