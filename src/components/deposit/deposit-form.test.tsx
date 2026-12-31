// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DepositForm } from './deposit-form';
import type { DebitCard, User } from '@/types/user';

const mockNavigate = vi.fn().mockResolvedValue(undefined);
const mockInvalidateQueries = vi.fn();
const mockDepositFunds = vi.fn();
const mockChargeMutateAsync = vi.fn();
const mockSyncUser = vi.fn().mockResolvedValue(undefined);

const sampleUser = {
  customerId: 101,
  username: 'adaokafor',
  displayName: 'Ada Okafor',
  email: 'player@maxilotto.ng',
  phoneNumber: '08012345678',
  token: 'test-token',
  isVerified: true,
  isActive: true,
  walletBalance: 1500,
} as User;

let mockSavedCards: DebitCard[] = [];

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }),
}));

vi.mock('@/hooks/useCreditCards', () => ({
  useGetCreditCards: () => ({ data: mockSavedCards, isLoading: false }),
  useChargeSavedCard: () => ({ mutateAsync: mockChargeMutateAsync, isPending: false }),
}));

vi.mock('@/services/PaymentService', () => ({
  depositFunds: (...args: unknown[]) => mockDepositFunds(...args),
}));

vi.mock('@/store/authStore', () => ({
  default: () => ({ syncUser: mockSyncUser }),
}));

vi.mock('./deposit-confirmation', () => ({
  ConfirmationModal: () => null,
}));

describe('DepositForm saved cards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('shows saved Paystack cards automatically and charges selected card on submit', async () => {
    mockSavedCards = [
      {
        id: 55,
        paymentGateway: 'PayStack',
        bankName: 'GTBank',
        cardType: 'visa',
        maskedCardNumber: '408408******4081',
        last4Digits: '4081',
        expiryMonth: 8,
        expiryYear: 2029,
        isDefault: true,
      },
    ];
    mockChargeMutateAsync.mockResolvedValue({
      success: true,
      status: 'success',
      message: 'Charged',
      reference: 'PYSTKC_5501',
      amount: 2000,
    });

    render(<DepositForm user={sampleUser} />);

    expect(await screen.findByText(/Select Saved Card/i)).toBeTruthy();
    expect(screen.getByText(/408408\*{6}4081/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '₦2,000' }));
    fireEvent.click(screen.getByRole('button', { name: /Pay with Saved Card/i }));

    await waitFor(() => {
      expect(mockChargeMutateAsync).toHaveBeenCalledWith({
        cardId: 55,
        amount: 2000,
        description: 'Wallet deposit via saved Paystack card',
      });
      expect(mockSyncUser).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith({
        to: '/deposit/verify/$depositId',
        params: { depositId: 'PYSTKC_5501' },
        search: { provider: 'saved-card' },
      });
    });
  });

  it('shows standard Paystack deposit form when user has no saved cards', () => {
    render(<DepositForm user={sampleUser} />);

    expect(screen.queryByText(/Select Saved Card/i)).toBeNull();
    expect(screen.getByText(/Save card for future deposits/i)).toBeTruthy();
  });
});
