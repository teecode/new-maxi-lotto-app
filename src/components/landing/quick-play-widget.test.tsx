// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import QuickPlayWidget from "./quick-play-widget";
import { getLagosDateKey } from "@/lib/utils";
import { useBetStore } from "@/store/bet-store";
import type { BetType, Game } from "@/types/game";

const mockNavigate = vi.fn().mockResolvedValue(undefined);

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
  Link: ({ children }: { children: unknown }) => children,
}));

const mockBookBet = vi.fn();
let mockGames: Game[];
vi.mock("@/services/GameService", () => ({
  bookBet: (...args: unknown[]) => mockBookBet(...args),
  placeBet: vi.fn(),
}));

// The widget books through usePlaceBet, which refreshes queries afterwards
const render = (ui: ReactElement) =>
  rtlRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

const futureEnd = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

const mockGame: Game = {
  gameName: "MIDDAY 5/90",
  gameID: 42,
  templateGameId: 1,
  gameType: null,
  gameDay: "Sunday",
  gameImageUrl: "",
  gameBackgroundImageUrl: "",
  gameCode: "MID",
  date: futureEnd,
  startDateTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  endDateTime: futureEnd,
  isValidated: false,
  isActive: true,
  isGhanaGame: false,
  result: null,
  allowMachineNumberBet: true,
};

const mockBetTypes: BetType[] = [
  {
    betTypeID: 2,
    nap: "2",
    napDescription: "2 Direct",
    code: "2 DIRECT",
    description: "2 Direct",
    groupCode: "",
    quickPlayCode: 0,
    winFactor: 240,
    minimumNumberOfBalls: 2,
    maximumNumberOfBalls: 2,
    minimumStake: 10,
    maximumStake: 50000,
  },
  {
    betTypeID: 3,
    nap: "P2",
    napDescription: "Perm 2",
    code: "PERM 2",
    description: "Perm 2",
    groupCode: "",
    quickPlayCode: 0,
    winFactor: 240,
    minimumNumberOfBalls: 2,
    maximumNumberOfBalls: 30,
    minimumStake: 10,
    maximumStake: 50000,
  },
];

vi.mock("@/hooks/useGames", () => ({
  useFetchDailyGames: () => ({ data: mockGames, isLoading: false }),
  useGetBetTypes: () => ({ data: mockBetTypes }),
}));

vi.mock("@/hooks/useSureballs", () => ({
  useSureballRules: () => ({
    data: {
      isEnabled: true,
      minStake: 50,
      maxStake: 500,
      jackpotMinTicketStake: 200,
      jackpotPoolAmount: 1_250_000,
      maxPayoutPerTicket: 2_000_000,
      drawIntervalMinutes: 10,
    },
  }),
  useSureballState: () => ({
    serverNowMs: Date.now(),
    data: {
      jackpotPoolAmount: 1_250_000,
      activeRound: {
        dailyGameId: 901,
        roundNumber: 12,
        roundCode: "SB-0901",
        phase: "OPEN",
        startDatetime: new Date(Date.now() - 60_000).toISOString(),
        endDatetime: new Date(Date.now() + 300_000).toISOString(),
        startUnixMs: Date.now() - 60_000,
        endUnixMs: Date.now() + 300_000,
      },
      recentRounds: [],
      lastRevealedRound: null,
    },
  }),
}));

describe("getLagosDateKey", () => {
  it("formats UTC 23:30 as next day in Africa/Lagos (UTC+1)", () => {
    const utcLateNight = new Date("2026-11-15T23:30:00.000Z");
    expect(getLagosDateKey(utcLateNight)).toBe("2026-11-16");
  });
});

describe("QuickPlayWidget", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockBookBet.mockReset();
    mockGames = [mockGame];
    useBetStore.setState({ selectedGame: null, betsList: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it("supports 2 Sure, Perm 2, and Normal / Double Chance / Machine modes", async () => {
    render(<QuickPlayWidget />);

    expect(screen.getByText("MIDDAY 5/90")).toBeTruthy();
    // Default stake is 100 and 2 Direct winFactor is 240 -> 24,000
    expect(screen.getByText(/24,000/)).toBeTruthy();

    // Switch to Perm 2 (default 4 balls -> 6 lines × 100 = 600; max win = 6 * 100 * 240 = 144,000)
    fireEvent.click(screen.getByRole("button", { name: "Perm 2" }));
    expect(screen.getByText(/6 lines × ₦100 = ₦600/)).toBeTruthy();
    expect(screen.getByText(/144,000/)).toBeTruthy();

    // Switch to Double Chance -> halves max winning (144,000 / 2 = 72,000)
    fireEvent.click(screen.getByRole("button", { name: "Double Chance" }));
    expect(screen.getByText(/72,000/)).toBeTruthy();

    // Switch stake to 200 -> 6 lines * 200 = 1,200; max win = 144,000
    fireEvent.click(screen.getByRole("button", { name: "₦200" }));
    expect(screen.getByText(/6 lines × ₦200 = ₦1,200/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Play This Ticket/i }));

    const state = useBetStore.getState();
    expect(state.selectedGame?.gameID).toBe(42);
    expect(state.betsList).toHaveLength(1);
    expect(state.betsList[0].betType.betTypeID).toBe(3);
    expect(state.betsList[0].selectedBalls).toHaveLength(4);
    expect(state.betsList[0].numberOfLines).toBe(6);
    expect(state.betsList[0].stake).toBe(1200);
    expect(state.betsList[0].winningType).toBe(3);
    expect(state.betsList[0].maxWinning).toBe(144000);
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/play" });
  });

  it("books the ticket on screen beside Play This Ticket and shows its code", async () => {
    mockBookBet.mockResolvedValue({ ticketId: 10004200 });
    render(<QuickPlayWidget />);

    fireEvent.click(screen.getByRole("button", { name: "₦200" }));
    fireEvent.click(screen.getByRole("button", { name: /Book this ticket/i }));

    await waitFor(() => expect(mockBookBet).toHaveBeenCalledTimes(1));
    const [payload, slips] = mockBookBet.mock.calls[0];
    expect(payload).toMatchObject({ customerID: 0, dailyGameId: 42 });
    expect(slips).toHaveLength(1);
    expect(slips[0]).toMatchObject({ betTypeId: 2, bet2: [0], stakeperline: 200, lines: 1, winningType: 1 });
    expect(slips[0].bet1).toHaveLength(2);
    expect(await screen.findByText("10004200")).toBeTruthy();
    // Booking does not touch the bet slip or leave the page
    expect(useBetStore.getState().betsList).toHaveLength(0);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("does not offer an inactive upcoming draw in quick play", () => {
    mockGames = [{ ...mockGame, isActive: false }];
    render(<QuickPlayWidget />);
    expect(screen.queryByText("MIDDAY 5/90")).toBeNull();
    expect(screen.queryByRole("button", { name: /Book this ticket/i })).toBeNull();
  });

  it("supports switching to Sure Balls 6/48 quick play and routing to /sure-balls with prefilled balls", () => {
    render(<QuickPlayWidget />);

    fireEvent.click(screen.getByRole("button", { name: /Sure Balls 6\/48/i }));
    expect(screen.getByText(/Quick Sure Balls Ticket/i)).toBeTruthy();
    expect(screen.getByText(/1,250,000/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Play Sure Balls Now/i }));
    expect(mockNavigate).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "/sure-balls",
        search: expect.objectContaining({
          src: "quick",
          balls: expect.stringMatching(/^\d+(,\d+){5}$/),
        }),
      }),
    );
  });
});
