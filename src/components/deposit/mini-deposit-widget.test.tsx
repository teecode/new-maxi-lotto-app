// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MiniDepositWidget } from "./mini-deposit-widget";
import type { DebitCard, MinimalUser } from "@/types/user";

const mockNavigate = vi.fn().mockResolvedValue(undefined);
const mockInvalidateQueries = vi.fn();
const mockDepositFunds = vi.fn();
const mockNewTransaction = vi.fn();
const mockResumeTransaction = vi.fn();
const mockChargeMutateAsync = vi.fn();

const sampleUser: MinimalUser = {
  customerId: 101,
  username: "adaokafor",
  displayName: "Ada Okafor",
  email: "player@maxilotto.ng",
  phoneNumber: "08012345678",
  token: "test-token",
  isVerified: true,
  isActive: true,
  walletBalance: 1500,
};

const mockAuthState = {
  isAuthenticated: true,
  minimalUser: sampleUser,
  syncUser: vi.fn().mockResolvedValue(undefined),
};

let mockSavedCards: DebitCard[] = [];

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
}));

vi.mock("@/hooks/useCreditCards", () => ({
  useGetCreditCards: () => ({ data: mockSavedCards, isLoading: false }),
  useChargeSavedCard: () => ({ mutateAsync: mockChargeMutateAsync, isPending: false }),
}));

vi.mock("@paystack/inline-js", () => ({
  default: class PaystackPop {
    newTransaction = mockNewTransaction;
    resumeTransaction = mockResumeTransaction;
  },
}));

vi.mock("@/services/PaymentService", () => ({
  depositFunds: (...args: unknown[]) => mockDepositFunds(...args),
}));

vi.mock("@/store/authStore", () => ({
  default: () => mockAuthState,
}));

describe("MiniDepositWidget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.isAuthenticated = true;
    mockAuthState.minimalUser = sampleUser;
    mockSavedCards = [];
    if (!globalThis.ResizeObserver) {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    cleanup();
  });

  it("lets the user pick quick amounts, enforces minimum ₦100, and routes bank transfer deposits", () => {
    const onSuccess = vi.fn();
    render(<MiniDepositWidget onSuccess={onSuccess} />);

    const submitButton = screen.getByRole("button", { name: /Fund/i });
    expect(submitButton.textContent).toContain("1,000");

    fireEvent.click(screen.getByRole("button", { name: "₦2,000" }));
    expect(submitButton.textContent).toContain("2,000");

    const amountInput = screen.getByLabelText("Deposit amount in Naira");
    fireEvent.change(amountInput, { target: { value: "50" } });
    expect((submitButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "₦5,000" }));
    expect((submitButton as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: /Bank Transfer/i }));
    fireEvent.click(submitButton);

    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/deposit/sarepay-transfer",
      search: { amount: 5000 },
    });
  });

  it("resumes Paystack transaction using accessCode and passes saveCard to verification", async () => {
    mockDepositFunds.mockResolvedValue({
      transactionRefrence: "REF-123",
      accessCode: "ACC-999",
      amount: 1000,
    });

    render(<MiniDepositWidget />);
    fireEvent.click(screen.getByRole("button", { name: /Fund/i }));

    await waitFor(() => {
      expect(mockDepositFunds).toHaveBeenCalledWith(101, 1000, "Paystack", undefined, true);
      expect(mockResumeTransaction).toHaveBeenCalledWith(
        "ACC-999",
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onCancel: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });
  });

  it("supports one-tap deposit using a saved Paystack card", async () => {
    mockSavedCards = [
      {
        id: 42,
        paymentGateway: "PayStack",
        bankName: "GTBank",
        last4Digits: "4081",
        cardType: "visa",
        isDefault: true,
      },
    ];
    mockChargeMutateAsync.mockResolvedValue({
      success: true,
      status: "success",
      message: "ok",
      reference: "PYSTKC_123",
      amount: 1000,
    });

    render(<MiniDepositWidget />);
    fireEvent.click(screen.getByRole("button", { name: /Saved/i }));
    fireEvent.click(screen.getByRole("button", { name: /Fund/i }));

    await waitFor(() => {
      expect(mockChargeMutateAsync).toHaveBeenCalledWith({
        cardId: 42,
        amount: 1000,
        description: "Quick wallet deposit via saved Paystack card",
      });
      expect(mockNavigate).toHaveBeenCalledWith({
        to: "/deposit/verify/$depositId",
        params: { depositId: "PYSTKC_123" },
        search: { provider: "saved-card" },
      });
    });
  });

  it("renders a sign-in prompt when unauthenticated and no user prop is supplied", () => {
    mockAuthState.isAuthenticated = false;
    render(<MiniDepositWidget />);

    expect(screen.getByText("Quick Wallet Top-Up")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign In to Deposit" }).getAttribute("href")).toBe(
      "/auth/login",
    );
  });
});
