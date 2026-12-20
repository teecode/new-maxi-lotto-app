import { useState, type ReactNode } from 'react'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 })

/** ₦1,234.50; a negative amount keeps its minus sign */
export const money = (amount?: number | null) => naira.format(amount ?? 0)

/** A day as yyyy-mm-dd in the reader's own time, for date inputs */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return isoDay(d)
}

/** A figure with its label; tone colours the figure */
export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'red' | 'green' }) {
  return (
    <div className="min-w-0 rounded-xl border border-gray-100 bg-white p-3">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={cn('mt-1 break-words text-lg font-semibold tabular-nums text-gray-900', tone === 'red' && 'text-red-600', tone === 'green' && 'text-green-700')}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-gray-500">{hint}</p>}
    </div>
  )
}

export function Pill({ children, tone = 'gray' }: { children: ReactNode; tone?: 'gray' | 'green' | 'red' | 'amber' | 'blue' }) {
  const tones = {
    gray: 'bg-gray-100 text-gray-600',
    green: 'bg-green-100 text-green-700',
    red: 'bg-red-100 text-red-700',
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-blue-700',
  }
  return <span className={cn('inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', tones[tone])}>{children}</span>
}

export function Pager({ page, hasMore, onPage, total }: { page: number; hasMore: boolean; onPage: (p: number) => void; total?: number }) {
  if (page === 1 && !hasMore) return null
  return (
    <div className="mt-3 flex flex-wrap items-center justify-end gap-2 text-sm">
      {typeof total === 'number' && <span className="mr-auto text-xs text-gray-500">{total.toLocaleString('en-NG')} in all</span>}
      <Button variant="outline" disabled={page === 1} onClick={() => onPage(page - 1)} className="h-8 rounded-lg px-3">Newer</Button>
      <span className="text-gray-500">Page {page}</span>
      <Button variant="outline" disabled={!hasMore} onClick={() => onPage(page + 1)} className="h-8 rounded-lg px-3">Older</Button>
    </div>
  )
}

/** A friendly box for an empty list */
export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl bg-gray-50 p-5 text-sm text-gray-600">{children}</div>
}

/** A small labelled control for filter rows */
export function FilterField({ label, htmlFor, children, className }: { label: string; htmlFor: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <label htmlFor={htmlFor} className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{label}</label>
      {children}
    </div>
  )
}

export const control = 'h-9 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-800 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100'

/** A date and time in the reader's own format, or a dash */
export const when = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = async (text: string, what = 'Copied') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(text)
      toast.success(what)
      setTimeout(() => setCopied((c) => (c === text ? null : c)), 2000)
    } catch {
      toast.error('Could not copy. Select the text and copy it yourself.')
    }
  }
  return { copied, copy }
}

/** A value to copy, on one line, in a monospaced box */
export function CopyField({ value, label, className }: { value: string; label?: string; className?: string }) {
  const { copied, copy } = useCopy()
  return (
    <div className={cn('space-y-1', className)}>
      {label && <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>}
      <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5">
        <code className="flex-1 select-all break-all font-mono text-sm text-gray-800">{value}</code>
        <button
          type="button"
          onClick={() => copy(value, `${label ?? 'Value'} copied`)}
          className="flex-shrink-0 rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800"
          title={`Copy ${label?.toLowerCase() ?? ''}`.trim()}
          aria-label={`Copy ${label?.toLowerCase() ?? 'value'}`}
        >
          {copied === value ? <CheckIcon className="size-4 text-green-600" /> : <CopyIcon className="size-4" />}
        </button>
      </div>
    </div>
  )
}

/** Code to read and copy */
export function CodeBlock({ code, language, title }: { code: string; language?: string; title?: string }) {
  const { copied, copy } = useCopy()
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title ?? language ?? 'code'}</span>
        <button
          type="button"
          onClick={() => copy(code, 'Code copied')}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {copied === code ? <CheckIcon className="size-3.5 text-green-400" /> : <CopyIcon className="size-3.5" />}
          {copied === code ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[12.5px] leading-relaxed"><code>{code}</code></pre>
    </div>
  )
}

export function Card({ title, icon, description, actions, children, className }: {
  title: string
  icon?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {icon && <div className="flex-shrink-0 rounded-xl bg-blue-50 p-2.5 text-blue-600">{icon}</div>}
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900">{title}</h2>
            {description && <div className="mt-0.5 text-sm text-gray-500">{description}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children && <div className="mt-5">{children}</div>}
    </section>
  )
}
