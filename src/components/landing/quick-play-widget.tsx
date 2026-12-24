import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookmarkCheck, Clock, Dices, Flame, Loader2, Sparkles, Ticket, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BookedTicketDialog } from "@/components/play/booked-ticket-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import Countdown from "@/components/count-down";
import { useFetchDailyGames, useGetBetTypes } from "@/hooks/useGames";
import { useSureballRules, useSureballState } from "@/hooks/useSureballs";
import {
  getSureballColour,
  roundEndMs,
  roundStartMs,
  SUREBALL_COLOURS,
  SUREBALLS_CLIENT_CLOSE_MARGIN_MS,
} from "@/services/SureballService";
import { isGameClosed, timeOnlyFormat } from "@/lib/game-time";
import { cn, combination, formatCurrency } from "@/lib/utils";
import { useBetStore } from "@/store/bet-store";
import useAuthStore from "@/store/authStore";
import { usePlaceBet } from "@/hooks/usePlaceBet";
import type { BetList, BetType, Game } from "@/types/game";

type ProductTab = "590" | "sureballs";
type SbQuickMode = "straight-6" | "system-7" | "colour";
type QuickModeKey = "2-sure" | "perm-2" | "3-direct";
type WinningType = 1 | 2 | 3;

interface QuickModeOption {
  key: QuickModeKey;
  label: string;
  defaultCount: number;
  fallbackFactor: number;
  hint: string;
}

const QUICK_MODES: QuickModeOption[] = [
  { key: "2-sure", label: "2 Sure", defaultCount: 2, fallbackFactor: 240, hint: "Most popular · 240×" },
  { key: "perm-2", label: "Perm 2", defaultCount: 4, fallbackFactor: 240, hint: "Cover pairs · 240×/pair" },
  { key: "3-direct", label: "3 Direct", defaultCount: 3, fallbackFactor: 2100, hint: "Big payout · 2,100×" },
];

const PERM_BALL_COUNTS = [3, 4, 5];
const QUICK_STAKES = [50, 100, 200, 500];

function pickUniqueBalls(count: number, maxBall = 90): number[] {
  const pool = Array.from({ length: maxBall }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

function formatMsCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function findMatchingBetType(betTypes: BetType[] | undefined, mode: QuickModeKey): BetType | undefined {
  if (!betTypes?.length) return undefined;

  if (mode === "perm-2") {
    return (
      betTypes.find((b) => b.nap === "P2" || b.code.toUpperCase().replace(/\s+/g, "") === "PERM2") ??
      betTypes.find(
        (b) =>
          b.minimumNumberOfBalls === 2 &&
          b.maximumNumberOfBalls > 2 &&
          b.nap !== "AG" &&
          b.nap !== "AGS",
      )
    );
  }

  const targetCount = mode === "3-direct" ? 3 : 2;
  return (
    betTypes.find(
      (b) =>
        b.minimumNumberOfBalls === targetCount &&
        b.maximumNumberOfBalls === targetCount &&
        b.code.toUpperCase() !== "BANKER" &&
        b.nap !== "AG" &&
        b.nap !== "AGS",
    ) ??
    betTypes.find(
      (b) =>
        b.minimumNumberOfBalls === targetCount &&
        b.code.toUpperCase() !== "BANKER" &&
        b.nap !== "AGS",
    )
  );
}

export default function QuickPlayWidget() {
  const navigate = useNavigate();
  const { selectedGame: currentSelectedGame, setSelectedGame, addBet, setBetsList } = useBetStore();
  const { data: games, isLoading: gamesLoading } = useFetchDailyGames();
  const { data: betTypes } = useGetBetTypes();
  const { data: sbRules } = useSureballRules();
  const { data: sbState, serverNowMs } = useSureballState();

  const [product, setProduct] = useState<ProductTab>("590");
  const [sbMode, setSbMode] = useState<SbQuickMode>("straight-6");
  const [sbColourId, setSbColourId] = useState<number>(1);
  const [sbBalls, setSbBalls] = useState<number[]>(() => pickUniqueBalls(6, 48));
  const [sbStake, setSbStake] = useState<number>(100);

  const openGames = useMemo(() => {
    if (!games?.length) return [];
    return games
      .filter((g) => !isGameClosed(g.endDateTime))
      .sort((a, b) => new Date(a.endDateTime).getTime() - new Date(b.endDateTime).getTime());
  }, [games]);

  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [modeKey, setModeKey] = useState<QuickModeKey>("2-sure");
  const [permCount, setPermCount] = useState<number>(4);
  const [winningType, setWinningType] = useState<WinningType>(1);
  const [balls, setBalls] = useState<number[]>(() => pickUniqueBalls(2));
  const [stake, setStake] = useState<number>(100);
  const [isRolling, setIsRolling] = useState(false);

  const activeGame: Game | undefined = useMemo(() => {
    if (!openGames.length) return undefined;
    return openGames.find((g) => g.gameID === selectedGameId) ?? openGames[0];
  }, [openGames, selectedGameId]);

  const allowMachine = activeGame ? activeGame.allowMachineNumberBet : true;

  useEffect(() => {
    if (!allowMachine && winningType !== 1) {
      setWinningType(1);
    }
  }, [allowMachine, winningType]);

  const activeMode = QUICK_MODES.find((m) => m.key === modeKey) ?? QUICK_MODES[0];
  const ballCount = modeKey === "perm-2" ? permCount : activeMode.defaultCount;

  const matchedBetType = useMemo(
    () => findMatchingBetType(betTypes, modeKey),
    [betTypes, modeKey],
  );

  useEffect(() => {
    setBalls(pickUniqueBalls(ballCount));
  }, [ballCount]);

  const numberOfLines = modeKey === "perm-2" ? combination(balls.length, 2) : 1;
  const totalStake = numberOfLines * stake;
  const winFactor = matchedBetType?.winFactor || activeMode.fallbackFactor;
  const winningLinesCap = modeKey === "perm-2" ? combination(Math.min(balls.length, 5), 2) : 1;
  const rawMaxWinning = winningLinesCap * stake * winFactor;
  const potentialWin = winningType === 3 ? rawMaxWinning / 2 : rawMaxWinning;

  const handleLuckyDip = () => {
    setIsRolling(true);
    setBalls(pickUniqueBalls(ballCount));
    window.setTimeout(() => setIsRolling(false), 260);
  };

  const handleRerollSingleBall = (index: number) => {
    const used = new Set(balls);
    const available: number[] = [];
    for (let n = 1; n <= 90; n++) {
      if (!used.has(n)) available.push(n);
    }
    if (!available.length) return;
    const replacement = available[Math.floor(Math.random() * available.length)];
    const next = [...balls];
    next[index] = replacement;
    setBalls(next.sort((a, b) => a - b));
  };

  // The ticket on screen, when its bet type exists and the total stake is within that bet type's limits
  const stakeWithinLimits =
    !!matchedBetType &&
    totalStake >= matchedBetType.minimumStake &&
    totalStake <= matchedBetType.maximumStake;
  const quickBet: BetList | null =
    matchedBetType && stakeWithinLimits
      ? {
          betType: matchedBetType,
          selectedBalls: balls,
          bankerBalls: [],
          againstBalls: [],
          stake: totalStake,
          amount: stake,
          maxWinning: potentialWin,
          numberOfLines,
          winningType: allowMachine ? winningType : 1,
        }
      : null;

  // Booking: the same call as the Play page, for just this ticket. Guests can book too (they show as Anonymous).
  const user = useAuthStore((s) => s.minimalUser);
  const syncUser = useAuthStore((s) => s.syncUser);
  const { handleBookBet, bookingLoading, bookedTicketId, setBookedTicketId } = usePlaceBet({
    user,
    betsList: quickBet ? [quickBet] : [],
    selectedGame: activeGame
      ? { gameID: activeGame.gameID, gameName: activeGame.gameName, endDateTime: activeGame.endDateTime }
      : null,
    // Keep the numbers on screen: the booking dialog shows the code for them
    resetAllGames: () => {},
    syncUser,
  });

  const handleBookTicket = async () => {
    if (!activeGame) return;
    if (!matchedBetType) {
      toast.error("This bet isn't available right now. Open the Play page to book.");
      return;
    }
    if (!quickBet) {
      toast.error(
        `Total stake for ${matchedBetType.napDescription || matchedBetType.description || activeMode.label} must be between ${formatCurrency(matchedBetType.minimumStake)} and ${formatCurrency(matchedBetType.maximumStake)}.`,
      );
      return;
    }
    await handleBookBet();
  };

  const handlePlayTicket = async () => {
    if (activeGame) {
      const sameGame = currentSelectedGame?.gameID === activeGame.gameID;
      setSelectedGame(activeGame);
      if (quickBet) {
        if (sameGame) {
          addBet(quickBet);
        } else {
          setBetsList([quickBet]);
        }
      } else if (!sameGame) {
        setBetsList([]);
      }
    }
    await navigate({ to: "/play" });
  };

  // Sure Balls quick-play calculations
  const sbPlayRound = useMemo(() => {
    if (!sbState) return null;
    const candidates = [sbState.activeRound, sbState.nextRound].filter(Boolean);
    return (
      candidates.find(
        (r) => r && serverNowMs >= roundStartMs(r) && serverNowMs < roundEndMs(r) - SUREBALLS_CLIENT_CLOSE_MARGIN_MS,
      ) ?? sbState.activeRound ?? null
    );
  }, [sbState, serverNowMs]);
  const sbCountdownMs = sbPlayRound
    ? Math.max(0, roundEndMs(sbPlayRound) - SUREBALLS_CLIENT_CLOSE_MARGIN_MS - serverNowMs)
    : 0;

  const sbTargetCount = sbMode === "system-7" ? 7 : 6;
  useEffect(() => {
    if (sbMode === "colour") {
      setSbBalls(Array.from({ length: 6 }, (_, i) => sbColourId + i * 8));
    } else {
      setSbBalls(pickUniqueBalls(sbTargetCount, 48));
    }
  }, [sbMode, sbColourId, sbTargetCount]);

  const sbLines = sbMode === "system-7" ? 7 : 1;
  const sbTotalStake = sbLines * sbStake;
  const sbTopMult = sbRules?.paytable?.find((p) => p.position === 6)?.multiplier ?? 10_000;
  const sbMaxWin = Math.min(sbRules?.maxPayout ?? 2_000_000, sbStake * Math.min(sbLines, 3) * sbTopMult);
  const sbQualifiesJackpot = sbTotalStake >= (sbRules?.jackpotMinTicketStake ?? 200);

  const handleRerollSbBall = (index: number) => {
    if (sbMode === "colour") return;
    const used = new Set(sbBalls);
    const available: number[] = [];
    for (let n = 1; n <= 48; n++) {
      if (!used.has(n)) available.push(n);
    }
    if (!available.length) return;
    const replacement = available[Math.floor(Math.random() * available.length)];
    const next = [...sbBalls];
    next[index] = replacement;
    setSbBalls(next.sort((a, b) => a - b));
  };

  const handleSbDip = () => {
    if (sbMode === "colour") {
      const nextCol = ((sbColourId % 8) + 1);
      setSbColourId(nextCol);
      return;
    }
    setIsRolling(true);
    setSbBalls(pickUniqueBalls(sbTargetCount, 48));
    window.setTimeout(() => setIsRolling(false), 260);
  };

  const handlePlaySureballs = async () => {
    await navigate({
      to: "/sure-balls",
      search: { balls: sbBalls.join(","), src: "quick" } as any,
    });
  };

  return (
    <div className="w-full rounded-3xl border border-white/15 bg-[#0c1a30]/85 p-5 sm:p-6 shadow-2xl shadow-black/40 backdrop-blur-xl text-white">
      {/* Product Switcher: 5/90 Lotto | Sure Balls 6/48 */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white/5 p-1 border border-white/10 mb-4">
        <button
          type="button"
          onClick={() => setProduct("590")}
          className={cn(
            "rounded-xl py-2 px-3 text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5",
            product === "590"
              ? "bg-gradient-to-r from-[#01B1A8] to-[#0185B6] text-white shadow-md"
              : "text-slate-300 hover:text-white hover:bg-white/5",
          )}
        >
          <Ticket className="w-3.5 h-3.5" />
          5/90 Lotto
        </button>
        <button
          type="button"
          onClick={() => setProduct("sureballs")}
          className={cn(
            "rounded-xl py-2 px-3 text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5",
            product === "sureballs"
              ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md"
              : "text-amber-300 hover:text-amber-200 hover:bg-white/5",
          )}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Sure Balls 6/48
          <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[9px] font-black uppercase">10m</span>
        </button>
      </div>

      {product === "sureballs" ? (
        <>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Live Fast-Draw · 6/48
              </p>
              <h2 className="text-base font-bold text-white leading-tight">
                Quick Sure Balls Ticket
              </h2>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold flex items-center justify-end gap-1">
                <Trophy className="w-3 h-3" /> Jackpot Pool
              </div>
              <div className="text-xs font-extrabold text-white tabular-nums">
                {formatCurrency(sbState?.jackpotPoolAmount ?? sbRules?.jackpotPoolAmount ?? 10000)}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-2xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                {sbPlayRound ? `Draw #${String(sbPlayRound.roundNumber).padStart(3, "0")}` : "Next 10-Min Draw"}
              </p>
              <p className="text-xs font-bold text-white truncate">
                {sbState?.isEnabled === false
                  ? "Draws paused — view past draws"
                  : sbPlayRound?.roundCode ?? "05:00–24:00 Daily WAT"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300 font-semibold">
                <Clock className="w-3 h-3" /> {sbPlayRound ? "Closes in" : "Schedule"}
              </span>
              <div className="text-sm font-mono font-bold text-[#FFF100]">
                {sbPlayRound ? formatMsCountdown(sbCountdownMs) : "10:00"}
              </div>
            </div>
          </div>

          {/* Sure Balls Mode Switcher */}
          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-white/5 p-1 border border-white/10">
            {(
              [
                { id: "straight-6", label: "6/48 Pick" },
                { id: "system-7", label: "System 7" },
                { id: "colour", label: "8 Colours" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSbMode(opt.id)}
                className={cn(
                  "rounded-xl py-1.5 px-2 text-xs font-bold transition-all cursor-pointer",
                  sbMode === opt.id
                    ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-white/5",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {sbMode === "colour" && (
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {SUREBALL_COLOURS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSbColourId(c.id)}
                  className={cn(
                    "rounded-lg py-1 px-1.5 text-[10px] font-extrabold border transition cursor-pointer flex items-center justify-center gap-1",
                    sbColourId === c.id ? "ring-2 ring-white border-white" : "border-white/20 opacity-85 hover:opacity-100",
                  )}
                  style={{ backgroundColor: c.hex, color: c.id === 6 ? "#111827" : "#ffffff" }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {/* Coloured 1-48 Balls */}
          <div className="mt-3 rounded-2xl bg-white/5 border border-white/10 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {sbBalls.map((num, idx) => {
                  const col = getSureballColour(num);
                  return (
                    <button
                      key={`sb-${idx}-${num}`}
                      type="button"
                      onClick={() => handleRerollSbBall(idx)}
                      title={sbMode === "colour" ? `${col.name} #${num}` : "Tap to swap number"}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full text-xs font-black shadow-md transition-transform hover:scale-105 cursor-pointer tabular-nums border-2 border-white/40",
                        isRolling && "scale-90 opacity-75",
                      )}
                      style={{ backgroundColor: col.hex, color: col.id === 6 ? "#111827" : "#ffffff" }}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSbDip}
                className="rounded-full border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 h-8 shrink-0 cursor-pointer"
              >
                <Dices className={cn("w-3.5 h-3.5 mr-1", isRolling && "animate-spin")} />
                Dip
              </Button>
            </div>
          </div>

          {/* Stake Picker */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 font-semibold">
                {sbLines > 1 ? `7 lines × ₦${sbStake} = ₦${sbTotalStake.toLocaleString()}` : "Stake per line"}
              </span>
              <span className="text-slate-400">
                Max Win:{" "}
                <strong className="text-[#43f7c8] font-extrabold tabular-nums">
                  {formatCurrency(sbMaxWin)}
                </strong>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_STAKES.map((amount) => (
                <button
                  key={`sb-stk-${amount}`}
                  type="button"
                  onClick={() => setSbStake(amount)}
                  className={cn(
                    "rounded-xl py-1.5 text-xs font-bold border transition-all cursor-pointer tabular-nums",
                    sbStake === amount
                      ? "bg-amber-400 text-slate-950 border-amber-300 shadow-md"
                      : "bg-white/5 text-white/85 border-white/15 hover:bg-white/10",
                  )}
                >
                  ₦{amount}
                </button>
              ))}
            </div>
            <p className={cn("mt-1.5 text-[11px] font-semibold", sbQualifiesJackpot ? "text-emerald-300" : "text-amber-300")}>
              {sbQualifiesJackpot
                ? "✓ Includes Progressive Jackpot code + Bonus Clovers"
                : `Tip: Stake ₦${sbRules?.jackpotMinTicketStake ?? 200}+ to unlock free Jackpot code`}
            </p>
          </div>

          <Button
            type="button"
            size="lg"
            onClick={handlePlaySureballs}
            className="mt-3.5 w-full h-11 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm sm:text-base shadow-lg shadow-amber-500/25 transition-all hover:scale-[1.01] cursor-pointer"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Play Sure Balls Now
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </>
      ) : (
        <>
          {/* Header */}
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#01B1A8] to-[#0185B6] text-white shadow-md">
                <Ticket className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Quick Pick · 5/90
                </p>
                <h2 className="text-base font-bold text-white leading-tight">
                  Instant Lucky Ticket
                </h2>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF100]/15 border border-[#FFF100]/30 px-2.5 py-1 text-[11px] font-bold text-[#FFF100]">
              <Flame className="w-3 h-3" />
              Tap ball to swap
            </span>
          </div>

      {/* Next Draw Selector */}
      <div className="mt-3.5">
        {gamesLoading ? (
          <Skeleton className="h-14 w-full rounded-2xl bg-white/10" />
        ) : activeGame ? (
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                  Next Closing Draw
                </p>
                {openGames.length > 1 ? (
                  <select
                    aria-label="Choose upcoming draw"
                    value={activeGame.gameID}
                    onChange={(e) => setSelectedGameId(Number(e.target.value))}
                    className="mt-0.5 w-full bg-transparent text-sm font-bold text-white focus:outline-none cursor-pointer"
                  >
                    {openGames.slice(0, 6).map((g) => (
                      <option key={g.gameID} value={g.gameID} className="bg-[#0f172a] text-white">
                        {g.gameName} ({timeOnlyFormat(g.endDateTime)})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm font-bold text-white truncate">
                    {activeGame.gameName}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="inline-flex items-center gap-1 text-[10px] text-cyan-300 font-semibold">
                  <Clock className="w-3 h-3" /> Closes in
                </span>
                <div className="text-sm font-mono font-bold text-[#FFF100]">
                  <Countdown targetDate={activeGame.endDateTime} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">All Today&apos;s Draws Closed</p>
              <p className="text-xs text-slate-300">View tomorrow&apos;s schedule or latest results.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate({ to: "/games" })}
              className="rounded-full text-xs font-bold shrink-0"
            >
              Schedule
            </Button>
          </div>
        )}
      </div>

      {/* Mode Tabs: 2 Sure | Perm 2 | 3 Direct */}
      <div className="mt-3.5">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-white/5 p-1 border border-white/10">
          {QUICK_MODES.map((m) => {
            const active = m.key === modeKey;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setModeKey(m.key)}
                className={cn(
                  "rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer",
                  active
                    ? "bg-gradient-to-r from-[#01B1A8] to-[#0185B6] text-white shadow-md"
                    : "text-slate-300 hover:text-white hover:bg-white/5",
                )}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-slate-300">
          <span>{activeMode.hint}</span>
          {modeKey === "perm-2" ? (
            <div className="flex items-center gap-1">
              {PERM_BALL_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPermCount(cnt)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-bold border transition-colors cursor-pointer",
                    permCount === cnt
                      ? "bg-[#FFF100] text-[#0A4B7F] border-[#FFF100]"
                      : "border-white/20 text-slate-300 hover:bg-white/10",
                  )}
                >
                  {cnt} balls
                </button>
              ))}
            </div>
          ) : (
            <span className="text-cyan-300 font-semibold">1–90 Pool</span>
          )}
        </div>
      </div>

      {/* Normal / Double Chance / Machine Toggle */}
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-white/5 p-1 border border-white/10">
        {(
          [
            { id: 1 as const, label: "Normal" },
            { id: 3 as const, label: "Double Chance" },
            { id: 2 as const, label: "Machine" },
          ] as const
        ).map((pool) => {
          const disabled = !allowMachine && pool.id !== 1;
          const active = winningType === pool.id;
          return (
            <button
              key={pool.id}
              type="button"
              disabled={disabled}
              onClick={() => setWinningType(pool.id)}
              className={cn(
                "rounded-lg py-1.5 px-1.5 text-[11px] font-bold transition-all",
                disabled
                  ? "opacity-40 cursor-not-allowed text-slate-400"
                  : "cursor-pointer",
                active && pool.id === 1 && "bg-white text-[#0A4B7F] shadow-sm",
                active &&
                  pool.id === 3 &&
                  "bg-gradient-to-r from-[#0185B6] to-[#01B1A8] text-white shadow-sm",
                active &&
                  pool.id === 2 &&
                  "bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-sm",
                !active && !disabled && "text-slate-300 hover:text-white hover:bg-white/5",
              )}
            >
              {pool.label}
            </button>
          );
        })}
      </div>

      {/* Lucky Numbers */}
      <div className="mt-3 rounded-2xl bg-white/5 border border-white/10 p-3.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            {balls.map((num, idx) => (
              <button
                key={`${idx}-${num}`}
                type="button"
                onClick={() => handleRerollSingleBall(idx)}
                title="Tap to swap this number"
                className={cn(
                  "relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full text-sm sm:text-base font-black text-[#0A4B7F] shadow-lg transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer tabular-nums",
                  winningType === 2
                    ? "bg-gradient-to-br from-purple-200 via-purple-100 to-white"
                    : "bg-gradient-to-br from-[#FFF880] via-[#FFF100] to-[#F59E0B]",
                  isRolling && "scale-90 opacity-75",
                )}
              >
                <span className="absolute top-1 left-2 h-2 w-3 rounded-full bg-white/60 blur-[1px]" />
                <span className="relative z-10">{String(num).padStart(2, "0")}</span>
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLuckyDip}
            className="rounded-full border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 h-9 shrink-0 cursor-pointer"
          >
            <Dices className={cn("w-4 h-4 mr-1", isRolling && "animate-spin")} />
            Dip
          </Button>
        </div>
      </div>

      {/* Stake Picker */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-300 font-semibold">
            {numberOfLines > 1
              ? `${numberOfLines} lines × ₦${stake} = ₦${totalStake.toLocaleString()}`
              : "Stake per line"}
          </span>
          <span className="text-slate-400">
            Max Win:{" "}
            <strong className="text-[#43f7c8] font-extrabold tabular-nums">
              {formatCurrency(potentialWin)}
            </strong>
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_STAKES.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => setStake(amount)}
              className={cn(
                "rounded-xl py-1.5 text-xs font-bold border transition-all cursor-pointer tabular-nums",
                stake === amount
                  ? "bg-white text-[#0A4B7F] border-white shadow-md"
                  : "bg-white/5 text-white/85 border-white/15 hover:bg-white/10",
              )}
            >
              ₦{amount.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* Actions: play it (three quarters) or book it for a shop (one quarter) */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        <Button
          type="button"
          size="lg"
          onClick={handlePlayTicket}
          className={cn(
            "w-full h-11 rounded-full bg-gradient-to-r from-[#ff005c] to-rose-500 hover:from-rose-500 hover:to-[#ff005c] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-rose-500/30 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer",
            activeGame ? "col-span-3" : "col-span-4",
          )}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {activeGame ? "Play This Ticket" : "Go to Play Page"}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
        {activeGame && (
          <Button
            type="button"
            size="lg"
            onClick={handleBookTicket}
            disabled={bookingLoading}
            aria-label="Book this ticket"
            title="Get a booking code to pay at any MaxiLotto shop"
            className="col-span-1 w-full h-11 rounded-full border border-[#FFF100]/45 bg-[#FFF100]/10 px-2 text-[#FFF100] font-extrabold text-sm hover:bg-[#FFF100]/20 hover:border-[#FFF100]/70 transition-all active:scale-[0.97] cursor-pointer disabled:opacity-70"
          >
            {bookingLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
            ) : (
              <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden />
            )}
            <span>Book</span>
          </Button>
        )}
      </div>
      {/* The widget's backdrop blur would trap a fixed dialog inside it, so the dialog goes to the page body */}
      {bookedTicketId != null &&
        createPortal(
          <BookedTicketDialog ticketId={bookedTicketId} onClose={() => setBookedTicketId(null)} />,
          document.body,
        )}
        </>
      )}
    </div>
  );
}
