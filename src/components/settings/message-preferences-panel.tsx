import { useState } from 'react'
import { BellRing, Cake, Coffee, Gift, Mail, MessageSquare, Smartphone, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { useMessagePreferences, useUpdateMessagePreferences } from '@/hooks/useMessagePreferences'
import type { MessageTopic, UpdateMessagePreferences } from '@/services/MessagePreferencesService'
import { cn } from '@/lib/utils'

const TOPICS: { id: MessageTopic; icon: typeof Gift; title: string; text: string }[] = [
	{ id: 'bonuses', icon: Gift, title: 'Bonuses and referrals', text: 'How close you are to a bonus, and what you can earn from inviting friends.' },
	{ id: 'reminders', icon: Cake, title: 'Reminders', text: 'Free tickets about to run out, and your birthday countdown.' },
	{ id: 'games', icon: BellRing, title: 'Draws and favourite numbers', text: 'When your favourite balls come out, and the odd "we miss you".' },
	{ id: 'rank', icon: Trophy, title: 'Rank and leaderboard', text: 'Your rank each month and your place on the leaderboard. Never by SMS.' },
]

const BREAKS = [7, 30, 90]

export function Toggle({ on, onChange, disabled, label }: { on: boolean; onChange: (on: boolean) => void; disabled?: boolean; label: string }) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={on}
			aria-label={label}
			disabled={disabled}
			onClick={() => onChange(!on)}
			className={cn(
				'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-50',
				on ? 'bg-emerald-500' : 'bg-slate-300'
			)}
		>
			<span className={cn('inline-block size-5 rounded-full bg-white shadow transition-transform', on ? 'translate-x-6' : 'translate-x-1')} />
		</button>
	)
}

function Row({ icon: Icon, title, text, children }: { icon: typeof Gift; title: string; text: string; children: React.ReactNode }) {
	return (
		<div className="flex items-start gap-4 py-4">
			<div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#0A4B7F]">
				<Icon className="size-5" />
			</div>
			<div className="min-w-0 flex-1">
				<div className="font-semibold text-slate-900">{title}</div>
				<p className="text-sm text-slate-500">{text}</p>
			</div>
			<div className="pt-1">{children}</div>
		</div>
	)
}

function friendlyDate(iso: string) {
	return new Date(iso).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function MessagePreferencesPanel() {
	const { data, isLoading, isError, refetch } = useMessagePreferences()
	const update = useUpdateMessagePreferences()
	const [saving, setSaving] = useState<string | null>(null)

	const save = async (what: string, request: UpdateMessagePreferences, done?: string) => {
		setSaving(what)
		try {
			await update.mutateAsync(request)
			if (done) toast.success(done)
		} catch (error) {
			toast.error((error as Error).message)
		} finally {
			setSaving(null)
		}
	}

	if (isLoading)
		return <div className="h-96 animate-pulse rounded-3xl bg-slate-200/70" />
	if (isError || !data)
		return (
			<div className="rounded-3xl border border-slate-200 bg-white p-6 text-center">
				<p className="text-slate-600">Your message choices could not be loaded.</p>
				<button type="button" onClick={() => refetch()} className="mt-3 font-semibold text-blue-600 hover:underline">Try again</button>
			</div>
		)

	const onBreak = !!data.breakUntil
	return (
		<div className="mx-auto max-w-3xl space-y-6">
			<div className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-5 text-sm text-emerald-900">
				Wins, payouts, deposits and security codes always reach you. These switches are only for offers, reminders and news.
			</div>

			{onBreak && (
				<div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-5">
					<div className="flex items-center gap-3 text-amber-900">
						<Coffee className="size-5" />
						<span>You're taking a break from promotional messages until <b>{friendlyDate(data.breakUntil!)}</b>.</span>
					</div>
					<button type="button" disabled={saving !== null} onClick={() => save('break', { breakDays: 0 }, 'Welcome back! Messages are on again.')}
						className="rounded-full bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60">
						End the break
					</button>
				</div>
			)}

			<section className="rounded-3xl border border-slate-200 bg-white px-6 py-2 shadow-sm">
				<h2 className="pt-4 text-lg font-black text-[#0A4B7F]">How we reach you</h2>
				<div className="divide-y divide-slate-100">
					<Row icon={MessageSquare} title="SMS" text={data.hasPhone ? `Bonus alerts and offers to ${data.maskedPhone ?? 'your phone'}. At most 2 a week.` : 'Add a phone number to your account to get SMS.'}>
						<Toggle label="Promotional SMS" on={data.sms} disabled={!data.hasPhone || saving !== null} onChange={(on) => save('sms', { sms: on }, on ? 'SMS alerts are on.' : 'No more promotional SMS.')} />
					</Row>
					<Row icon={Mail} title="Email" text={data.hasEmail ? 'Offers and news by email.' : 'Add an email address to get these by email.'}>
						<Toggle label="Promotional email" on={data.email} disabled={!data.hasEmail || saving !== null} onChange={(on) => save('email', { email: on }, on ? 'Email offers are on.' : 'No more promotional email.')} />
					</Row>
					<Row icon={Smartphone} title="Push notifications" text="Offers and reminders on this browser and in the MaxiLotto app.">
						<Toggle label="Promotional push" on={data.push} disabled={saving !== null} onChange={(on) => save('push', { push: on }, on ? 'Push reminders are on.' : 'No more promotional push.')} />
					</Row>
				</div>
			</section>

			<section className="rounded-3xl border border-slate-200 bg-white px-6 py-2 shadow-sm">
				<h2 className="pt-4 text-lg font-black text-[#0A4B7F]">What we tell you about</h2>
				<div className="divide-y divide-slate-100">
					{TOPICS.map((topic) => (
						<Row key={topic.id} icon={topic.icon} title={topic.title} text={topic.text}>
							<Toggle label={topic.title} on={data.topics?.[topic.id] !== false} disabled={saving !== null}
								onChange={(on) => save(topic.id, { topics: { [topic.id]: on } })} />
						</Row>
					))}
				</div>
			</section>

			{!onBreak && (
				<section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
					<h2 className="text-lg font-black text-[#0A4B7F]">Need a break?</h2>
					<p className="mt-1 text-sm text-slate-500">Pause every offer and reminder for a while. Your switches stay as they are for when you come back.</p>
					<div className="mt-4 flex flex-wrap gap-2">
						{BREAKS.map((days) => (
							<button key={days} type="button" disabled={saving !== null}
								onClick={() => save('break', { breakDays: days }, `Break started: no promotional messages for ${days} days.`)}
								className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[#0A4B7F] hover:text-[#0A4B7F] disabled:opacity-60">
								{days} days
							</button>
						))}
					</div>
				</section>
			)}

			<p className="text-center text-xs text-slate-400">
				Every promotional SMS ends with a stop link that switches SMS off at once. Need help? Use Responsible Gambling to set limits.
			</p>
		</div>
	)
}
