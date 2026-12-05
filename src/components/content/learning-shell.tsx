import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import {
	ArrowLeft,
	ArrowRight,
	BookOpen,
	ChevronDown,
	ChevronRight,
	FolderOpen,
	Home,
	ListTree,
	Play,
	Search,
	Sparkles,
	X,
} from 'lucide-react';
import PageHeader from '@/components/layouts/page-header';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
	findLearningContext,
	LEARNING_CATEGORIES,
	type LearningCategory,
	type LearningTopic,
} from '@/content/learning-tree';
import { cn } from '@/lib/utils';

interface LearningShellProps {
	title: string;
	subtitle?: string;
	playProduct?: 'sureballs' | '590';
	children: ReactNode;
}

const normalize = (p: string) => {
	const t = p.replace(/\/+$/, '').toLowerCase();
	return t === '' ? '/' : t;
};

function TreeSidebarBody({
	pathname,
	hash,
	search,
	onSearchChange,
	expandedCats,
	onToggleCat,
	expandedTopics,
	onToggleTopic,
	onNavigate,
}: {
	pathname: string;
	hash: string;
	search: string;
	onSearchChange: (val: string) => void;
	expandedCats: Record<string, boolean>;
	onToggleCat: (id: string) => void;
	expandedTopics: Record<string, boolean>;
	onToggleTopic: (path: string) => void;
	onNavigate?: () => void;
}) {
	const currentNorm = normalize(pathname);
	const cleanHash = hash.replace(/^#/, '');
	const q = search.trim().toLowerCase();

	const filteredCategories = useMemo(() => {
		if (!q) return LEARNING_CATEGORIES;
		return LEARNING_CATEGORIES.map((cat) => {
			const catMatches = cat.title.toLowerCase().includes(q);
			const matchedTopics = cat.topics.filter(
				(t) =>
					catMatches ||
					t.title.toLowerCase().includes(q) ||
					t.summary.toLowerCase().includes(q) ||
					t.subtopics?.some((s) => s.title.toLowerCase().includes(q)),
			);
			return { ...cat, topics: matchedTopics };
		}).filter((cat) => cat.topics.length > 0);
	}, [q]);

	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between gap-2 px-1">
				<div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0A4B7F]">
					<ListTree className="w-4 h-4 text-[#0185B6]" />
					Learning Topics
				</div>
				<span className="text-[10px] font-bold rounded-full bg-slate-100 text-slate-600 px-2 py-0.5">
					Tree View
				</span>
			</div>

			{/* Learning Hub Home Link + Filter Search */}
			<Link
				to="/learn"
				onClick={onNavigate}
				className={cn(
					'flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold border transition',
					currentNorm === '/learn'
						? 'bg-[#0A4B7F] text-white border-[#0A4B7F] shadow-sm'
						: 'bg-slate-50 text-[#0A4B7F] border-slate-200 hover:bg-slate-100',
				)}
			>
				<span className="flex items-center gap-2">
					<BookOpen className="w-3.5 h-3.5" />
					All Learning Guides
				</span>
				<span className="text-[10px] opacity-75">Index</span>
			</Link>

			<div className="relative">
				<Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
				<input
					type="text"
					value={search}
					onChange={(e) => onSearchChange(e.target.value)}
					placeholder="Filter topics (e.g. clover, paytable)..."
					aria-label="Filter learning topics"
					className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0185B6]/40 focus:bg-white transition"
				/>
				{search && (
					<button
						type="button"
						onClick={() => onSearchChange('')}
						aria-label="Clear filter"
						className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
					>
						<X className="w-3.5 h-3.5" />
					</button>
				)}
			</div>

			{/* Tree Categories */}
			<nav aria-label="Learning topic tree" className="space-y-2">
				{filteredCategories.length === 0 ? (
					<p className="text-xs text-slate-500 px-2 py-4 text-center">No guides match &ldquo;{search}&rdquo;.</p>
				) : (
					filteredCategories.map((cat: LearningCategory) => {
						const hasActiveTopic = cat.topics.some((t) => normalize(t.path) === currentNorm);
						const isOpen = q.length > 0 || (expandedCats[cat.id] ?? cat.defaultOpen ?? hasActiveTopic);

						return (
							<div key={cat.id} className="rounded-2xl border border-slate-100 bg-slate-50/60 overflow-hidden">
								<button
									type="button"
									onClick={() => onToggleCat(cat.id)}
									aria-expanded={isOpen}
									className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-extrabold text-[#0A4B7F] hover:bg-slate-100/80 transition cursor-pointer"
								>
									<span className="flex items-center gap-1.5 min-w-0">
										<ChevronDown
											className={cn(
												'w-3.5 h-3.5 shrink-0 text-slate-500 transition-transform duration-200',
												!isOpen && '-rotate-90',
											)}
										/>
										<span className="truncate">{cat.title}</span>
									</span>
									{cat.badge && (
										<span className="rounded-full bg-amber-100 text-amber-900 px-2 py-0.5 text-[9px] font-black shrink-0">
											{cat.badge}
										</span>
									)}
								</button>

								{isOpen && (
									<ul className="border-t border-slate-100 bg-white px-2 py-1.5 space-y-1">
										{cat.topics.map((topic: LearningTopic) => {
											const isActive = normalize(topic.path) === currentNorm;
											const hasSub = Boolean(topic.subtopics?.length);
											const isTopicExpanded =
												isActive || q.length > 0 || expandedTopics[topic.path] === true;

											return (
												<li key={topic.path}>
													<div className="flex items-center gap-1">
														{hasSub ? (
															<button
																type="button"
																onClick={() => onToggleTopic(topic.path)}
																aria-label={`Toggle subtopics for ${topic.title}`}
																className="p-1 text-slate-400 hover:text-[#0A4B7F] rounded cursor-pointer shrink-0"
															>
																<ChevronRight
																	className={cn(
																		'w-3 h-3 transition-transform',
																		isTopicExpanded && 'rotate-90 text-[#0185B6]',
																	)}
																/>
															</button>
														) : (
															<span className="w-5 shrink-0" />
														)}

														<Link
															to={topic.path as any}
															onClick={onNavigate}
															className={cn(
																'flex-1 flex items-center justify-between gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition',
																isActive
																	? 'bg-[#0A4B7F] text-white font-bold shadow-sm'
																	: 'text-slate-700 hover:bg-slate-100 hover:text-[#0A4B7F]',
															)}
														>
															<span className="leading-snug flex items-center gap-1.5 min-w-0">
																<span
																	className={cn(
																		'text-[10px] font-mono font-black px-1.5 py-0.5 rounded shrink-0',
																		isActive ? 'bg-white/20 text-amber-300' : 'bg-slate-100 text-slate-600',
																	)}
																>
																	{topic.stepNumber}
																</span>
																<span className="truncate">{topic.title}</span>
															</span>
															{topic.badge && (
																<span
																	className={cn(
																		'rounded px-1.5 py-0.5 text-[9px] font-black shrink-0',
																		isActive ? 'bg-amber-400 text-slate-950' : 'bg-cyan-50 text-[#0185B6]',
																	)}
																>
																	{topic.badge}
																</span>
															)}
														</Link>
													</div>

													{/* Subtopics nested tree */}
													{hasSub && isTopicExpanded && (
														<ul className="ml-4 pl-3 mt-1 mb-1.5 border-l-2 border-slate-200 space-y-0.5">
															{topic.subtopics!.map((sub) => {
																const activeSub = isActive && cleanHash === sub.id;
																return (
																	<li key={`${topic.path}#${sub.id}`}>
																		<Link
																			to={topic.path as any}
																			hash={sub.id}
																			onClick={onNavigate}
																			className={cn(
																				'block rounded-md px-2 py-1 text-[11px] transition',
																				activeSub
																					? 'bg-[#0185B6]/12 text-[#0A4B7F] font-bold'
																					: 'text-slate-500 hover:text-[#0185B6] hover:bg-slate-50',
																			)}
																		>
																			{sub.title}
																		</Link>
																	</li>
																);
															})}
														</ul>
													)}
												</li>
											);
										})}
									</ul>
								)}
							</div>
						);
					})
				)}
			</nav>

			{/* Quick Play Promo Box in Sidebar */}
			<div className="rounded-2xl bg-gradient-to-br from-[#14072E] to-[#0A4B7F] p-4 text-white space-y-2.5">
				<div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
					<Sparkles className="w-3.5 h-3.5" /> Ready to Try?
				</div>
				<p className="text-xs text-white/85 leading-relaxed">
					Test your knowledge on live 10-minute Sure Balls 6/48 draws or daily 5/90 games.
				</p>
				<div className="grid grid-cols-2 gap-1.5 pt-0.5">
					<Button asChild size="sm" className="h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px]">
						<Link to="/sure-balls">Play 6/48</Link>
					</Button>
					<Button asChild size="sm" variant="outline" className="h-8 rounded-lg bg-white/10 border-white/25 text-white hover:bg-white/20 text-[11px] font-bold">
						<Link to="/play">Play 5/90</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}

export function LearningShell({ title, subtitle, playProduct, children }: LearningShellProps) {
	const location = useLocation();
	const pathname = location.pathname;
	const hash = location.hash ?? '';

	const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
	const [search, setSearch] = useState('');
	const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
	const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});

	const { currentCategory, currentTopic, prevTopic, nextTopic, lessonIndex, categoryTotal } = useMemo(
		() => findLearningContext(pathname),
		[pathname],
	);

	// Ensure active category starts open when switching pages
	useEffect(() => {
		if (currentCategory) {
			setExpandedCats((prev) => ({ ...prev, [currentCategory.id]: true }));
		}
	}, [currentCategory]);

	const toggleCat = (id: string) =>
		setExpandedCats((prev) => {
			const fallback = LEARNING_CATEGORIES.find((c) => c.id === id)?.defaultOpen ?? false;
			return { ...prev, [id]: !(prev[id] ?? fallback) };
		});

	const toggleTopic = (path: string) =>
		setExpandedTopics((prev) => ({ ...prev, [path]: !prev[path] }));

	const resolvedProduct = playProduct ?? currentTopic?.playProduct ?? 'sureballs';

	return (
		<>
			<PageHeader title={title} subtitle={subtitle} />

			<section className="py-6 sm:py-10 bg-slate-50/70 min-h-[70vh]">
				<div className="container mx-auto px-4 max-w-7xl space-y-5">
					{/* Top Breadcrumb + Mobile Tree Menu Button */}
					<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/80 px-4 py-2.5 shadow-sm">
						<nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500">
							<Link to="/" className="hover:text-[#0A4B7F] inline-flex items-center gap-1 font-medium">
								<Home className="w-3.5 h-3.5" /> Home
							</Link>
							<ChevronRight className="w-3.5 h-3.5 text-slate-300" />
							<Link to="/learn" className="hover:text-[#0A4B7F] font-semibold">
								Learning Hub
							</Link>
							{currentCategory && (
								<>
									<ChevronRight className="w-3.5 h-3.5 text-slate-300" />
									<span className="font-semibold text-slate-600">{currentCategory.title}</span>
								</>
							)}
							{currentTopic && (
								<>
									<ChevronRight className="w-3.5 h-3.5 text-slate-300" />
									<span className="font-bold text-[#0A4B7F]">
										{currentTopic.stepNumber} · {currentTopic.title}
									</span>
								</>
							)}
						</nav>

						{currentTopic && categoryTotal > 0 && (
							<span className="hidden sm:inline-flex items-center rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-[11px] font-bold text-[#0A4B7F]">
								Lesson {lessonIndex} of {categoryTotal}
							</span>
						)}

						{/* Mobile Topics Drawer Trigger */}
						<div className="lg:hidden">
							<Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
								<SheetTrigger asChild>
									<Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 text-xs font-bold border-[#0185B6]/40 text-[#0A4B7F]">
										<FolderOpen className="w-3.5 h-3.5" /> Browse Topics
									</Button>
								</SheetTrigger>
								<SheetContent side="left" className="w-80 p-4 overflow-y-auto">
									<SheetHeader className="mb-3">
										<SheetTitle className="flex items-center gap-2 text-base text-[#0A4B7F]">
											<BookOpen className="w-4 h-4 text-[#0185B6]" /> MaxiLotto Learning Hub
										</SheetTitle>
									</SheetHeader>
									<TreeSidebarBody
										pathname={pathname}
										hash={hash}
										search={search}
										onSearchChange={setSearch}
										expandedCats={expandedCats}
										onToggleCat={toggleCat}
										expandedTopics={expandedTopics}
										onToggleTopic={toggleTopic}
										onNavigate={() => setMobileDrawerOpen(false)}
									/>
								</SheetContent>
							</Sheet>
						</div>
					</div>

					{/* Desktop Two-Column Modular Grid */}
					<div className="flex flex-col lg:flex-row gap-6 items-start">
						{/* Left Sticky Tree Sidebar */}
						<aside className="hidden lg:block w-72 xl:w-80 shrink-0 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-3xl bg-white border border-slate-200/80 shadow-sm p-4">
							<TreeSidebarBody
								pathname={pathname}
								hash={hash}
								search={search}
								onSearchChange={setSearch}
								expandedCats={expandedCats}
								onToggleCat={toggleCat}
								expandedTopics={expandedTopics}
								onToggleTopic={toggleTopic}
							/>
						</aside>

						{/* Right Main Content */}
						<div className="flex-1 min-w-0 w-full space-y-8">
							{children}

							{/* Contextual Play CTA */}
							<div
								className={cn(
									'rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-md',
									resolvedProduct === 'sureballs'
										? 'bg-gradient-to-br from-[#14072E] via-[#2C105B] to-[#0A4B7F]'
										: 'bg-gradient-to-br from-[#0A4B7F] via-[#0185B6] to-[#01B1A8]',
								)}
							>
								<div>
									<h2 className="text-xl sm:text-2xl font-bold">
										{resolvedProduct === 'sureballs'
											? 'Ready to play Sure Balls 6/48 live?'
											: 'Ready to play 5/90 online?'}
									</h2>
									<p className="text-white/85 text-sm mt-1">
										{resolvedProduct === 'sureballs'
											? 'Watch 35 balls draw live every 10 minutes for up to 10,000x payouts & Progressive Jackpot. 18+ only.'
											: "Pick your numbers for today's MaxiLotto draws in under a minute. 18+ only."}
									</p>
								</div>
								<div className="flex flex-wrap gap-3 shrink-0">
									{resolvedProduct === 'sureballs' ? (
										<>
											<Button asChild className="rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6">
												<Link to="/sure-balls" className="flex items-center gap-2">
													<Play className="size-4 fill-current" /> Play Sure Balls
												</Link>
											</Button>
											<Button asChild variant="outline" className="rounded-full bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white px-5">
												<Link to="/sure-balls" hash="results">Past Results</Link>
											</Button>
										</>
									) : (
										<>
											<Button asChild className="rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold px-6">
												<Link to="/play" className="flex items-center gap-2">
													Play 5/90 <ArrowRight className="size-4" />
												</Link>
											</Button>
											<Button asChild variant="outline" className="rounded-full bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white px-6">
												<Link to="/auth/signup">Create free account</Link>
											</Button>
										</>
									)}
								</div>
							</div>

							{/* Prev / Next Lesson Cards */}
							{(prevTopic || nextTopic) && (
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
									{prevTopic ? (
										<Link
											to={prevTopic.path as any}
											className="group rounded-2xl border border-slate-200 bg-white p-4 hover:border-[#0185B6] hover:shadow-sm transition flex items-start gap-3"
										>
											<ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-[#0185B6] mt-0.5 shrink-0" />
											<div className="min-w-0">
												<div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Previous Guide</div>
												<div className="text-sm font-bold text-[#0A4B7F] group-hover:text-[#0185B6] truncate mt-0.5">
													{prevTopic.title}
												</div>
											</div>
										</Link>
									) : (
										<div />
									)}

									{nextTopic && (
										<Link
											to={nextTopic.path as any}
											className="group rounded-2xl border border-slate-200 bg-white p-4 hover:border-[#0185B6] hover:shadow-sm transition flex items-start justify-end gap-3 text-right"
										>
											<div className="min-w-0">
												<div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Next Guide</div>
												<div className="text-sm font-bold text-[#0A4B7F] group-hover:text-[#0185B6] truncate mt-0.5">
													{nextTopic.title}
												</div>
											</div>
											<ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0185B6] mt-0.5 shrink-0" />
										</Link>
									)}
								</div>
							)}
						</div>
					</div>
				</div>
			</section>
		</>
	);
}
