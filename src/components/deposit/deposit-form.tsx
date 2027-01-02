import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from '@tanstack/react-router';
import { Building2, Check, CreditCard, Lock, Smartphone, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { formatCardExpiry, formatMaskedCard } from '@/components/bank-card';
import { useChargeSavedCard, useGetCreditCards } from '@/hooks/useCreditCards';
import { cn, formatCurrency } from '@/lib/utils';
import { depositFunds } from '@/services/PaymentService';
import useAuthStore from '@/store/authStore';
import type { DepositResponse } from '@/types/api';
import type { User } from '@/types/user';
import { ConfirmationModal } from './deposit-confirmation';

const paymentMethods = [
  {
    id: 'cards-paystack',
    label: 'Paystack Card',
    subtitle: 'Instant debit card',
    icon: CreditCard,
  },
  {
    id: 'transfer',
    label: 'Bank Transfer',
    subtitle: 'Sarepay virtual acct',
    icon: Building2,
  },
  {
    id: 'ussd',
    label: 'USSD',
    subtitle: 'Dial bank *code#',
    icon: Smartphone,
  },
] as const;

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

const FormSchema = z.object({
  selectedOption: z.string().min(1, { message: 'Please select a payment method.' }),
  channel: z.string().optional(),
  amount: z
    .number({ error: 'Please enter a valid deposit amount.' })
    .min(100, { message: 'Minimum deposit is ₦100.' }),
});

interface DepositFormProps {
  user: User;
  onAmountChange?: (amount: number) => void;
  initialCardId?: number;
}

export const DepositForm = ({ user, onAmountChange, initialCardId }: DepositFormProps) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [open, setOpen] = useState<boolean>(false);
  const [depositData, setDepositData] = useState<DepositResponse | null>(null);
  const [saveCard, setSaveCard] = useState<boolean>(true);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(initialCardId ?? null);
  const hasChosenMethodRef = useRef<boolean>(false);

  const navigate = useNavigate();
  const { syncUser } = useAuthStore();
  const { data: savedCards = [] } = useGetCreditCards();
  const chargeSavedCardMutation = useChargeSavedCard();

  const paystackCards = savedCards.filter(
    (c) => (c.paymentGateway || '').toLowerCase() === 'paystack'
  );

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      selectedOption: initialCardId ? 'saved-card' : 'cards-paystack',
      channel: 'Paystack',
      amount: 1000,
    },
  });

  useEffect(() => {
    if (paystackCards.length > 0) {
      if (selectedCardId === null || !paystackCards.some((c) => c.id === selectedCardId)) {
        const preferred =
          (initialCardId ? paystackCards.find((c) => c.id === initialCardId) : undefined) ??
          paystackCards.find((c) => c.isDefault) ??
          paystackCards[0];
        setSelectedCardId(preferred.id);
      }
      if (!hasChosenMethodRef.current && form.getValues('selectedOption') === 'cards-paystack') {
        form.setValue('selectedOption', 'saved-card', { shouldValidate: true });
      }
    }
  }, [paystackCards.length, initialCardId]);

  const watchedAmount = form.watch('amount');
  const watchedOption = form.watch('selectedOption');

  const handleAmountUpdate = (val: number) => {
    const safeVal = Number.isNaN(val) ? 0 : Math.max(0, val);
    form.setValue('amount', safeVal, { shouldValidate: true });
    onAmountChange?.(safeVal);
  };

  const handleFormReset = () => {
    form.reset({
      selectedOption: 'cards-paystack',
      channel: 'Paystack',
      amount: 1000,
    });
    onAmountChange?.(1000);
  };

  async function onSubmit(values: z.infer<typeof FormSchema>) {
    try {
      setLoading(true);
      const { amount, selectedOption, channel } = values;

      if (selectedOption === 'saved-card') {
        if (!selectedCardId) {
          toast.error('Please select a saved card.');
          return;
        }
        const chargeRes = await chargeSavedCardMutation.mutateAsync({
          cardId: selectedCardId,
          amount,
          description: 'Wallet deposit via saved Paystack card',
        });
        if (chargeRes.requiresAction && chargeRes.authorizationUrl) {
          window.location.href = chargeRes.authorizationUrl;
          return;
        }
        if (chargeRes.success) {
          await syncUser();
          handleFormReset();
          await navigate({
            to: '/deposit/verify/$depositId',
            params: { depositId: chargeRes.reference },
            search: { provider: 'saved-card' },
          });
        } else {
          toast.error(chargeRes.message || 'Saved card charge failed.');
        }
      } else if (selectedOption === 'transfer') {
        await navigate({
          to: '/deposit/sarepay-transfer',
          search: {
            amount,
          },
        });
      } else {
        const customerId = user.customerId;
        const response = await depositFunds(customerId, amount, channel, undefined, saveCard);
        if (response) {
          setOpen(true);
          setDepositData(response);
        }
      }
    } catch (error: any) {
      toast.error(error.message || 'Account validation failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="w-full space-y-6 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm"
      >
        {/* Payment Method */}
        <FormField
          control={form.control}
          name="selectedOption"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel className="text-base font-extrabold text-[#0A4B7F]">
                1. Choose Payment Method
              </FormLabel>
              <FormControl>
                <div className={cn('grid grid-cols-1 gap-3', paystackCards.length > 0 ? 'sm:grid-cols-4' : 'sm:grid-cols-3')}>
                  {paystackCards.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        hasChosenMethodRef.current = true;
                        field.onChange('saved-card');
                      }}
                      className={cn(
                        'relative flex flex-col items-center justify-center p-4 rounded-2xl border-2 cursor-pointer transition-all duration-200 group text-center',
                        field.value === 'saved-card'
                          ? 'bg-emerald-50/70 border-emerald-600 shadow-md shadow-emerald-500/10'
                          : 'bg-white border-slate-200 hover:border-emerald-200 hover:bg-slate-50/60',
                      )}
                    >
                      <div
                        className={cn(
                          'w-11 h-11 rounded-xl mb-2.5 flex items-center justify-center transition-colors',
                          field.value === 'saved-card'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-500 group-hover:bg-emerald-100 group-hover:text-emerald-700',
                        )}
                      >
                        <Star className="w-5 h-5" />
                      </div>
                      <span
                        className={cn(
                          'text-xs sm:text-sm font-bold leading-tight',
                          field.value === 'saved-card' ? 'text-emerald-700' : 'text-slate-800',
                        )}
                      >
                        Saved Card
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        1-tap Paystack ({paystackCards.length})
                      </span>

                      {field.value === 'saved-card' && (
                        <div className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </button>
                  )}

                  {paymentMethods.map((method) => {
                    const isActive = field.value === method.id;
                    const Icon = method.icon;
                    return (
                      <button
                        type="button"
                        key={method.id}
                        onClick={() => {
                          hasChosenMethodRef.current = true;
                          field.onChange(method.id);
                        }}
                        className={cn(
                          'relative flex flex-col items-center justify-center p-4 rounded-2xl border-2 cursor-pointer transition-all duration-200 group text-center',
                          isActive
                            ? 'bg-pink-50/70 border-[#FF005C] shadow-md shadow-pink-500/10'
                            : 'bg-white border-slate-200 hover:border-pink-200 hover:bg-slate-50/60',
                        )}
                      >
                        <div
                          className={cn(
                            'w-11 h-11 rounded-xl mb-2.5 flex items-center justify-center transition-colors',
                            isActive
                              ? 'bg-[#FF005C] text-white'
                              : 'bg-slate-100 text-slate-500 group-hover:bg-pink-100 group-hover:text-[#FF005C]',
                          )}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span
                          className={cn(
                            'text-xs sm:text-sm font-bold leading-tight',
                            isActive ? 'text-[#FF005C]' : 'text-slate-800',
                          )}
                        >
                          {method.label}
                        </span>
                        <span className="mt-0.5 text-[11px] text-slate-500">
                          {method.subtitle}
                        </span>

                        {isActive && (
                          <div className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF005C] text-white">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Saved Card Picker */}
        {watchedOption === 'saved-card' && paystackCards.length > 0 && (
          <div className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
              Select Saved Card
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {paystackCards.map((card) => {
                const selected = selectedCardId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedCardId(card.id)}
                    className={cn(
                      'flex items-center justify-between rounded-xl border p-3 text-left transition cursor-pointer',
                      selected
                        ? 'border-emerald-600 bg-white shadow-sm'
                        : 'border-slate-200 bg-white/70 hover:bg-white'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A4B7F] truncate">
                        {card.bankName || 'Paystack'} {card.cardType ? `· ${card.cardType}` : ''}
                      </p>
                      <p className="text-xs font-mono text-slate-700 mt-0.5">
                        {formatMaskedCard(card)}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Exp {formatCardExpiry(card)}{card.isDefault ? ' · Default' : ''}
                      </p>
                    </div>
                    {selected && (
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Save Card Preference for Paystack */}
        {(watchedOption === 'cards-paystack' || watchedOption === 'ussd') && (
          <div className="space-y-3">
            {paystackCards.length > 0 && watchedOption === 'cards-paystack' && (
              <button
                type="button"
                onClick={() => {
                  hasChosenMethodRef.current = true;
                  form.setValue('selectedOption', 'saved-card', { shouldValidate: true });
                }}
                className="w-full flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-left text-xs hover:bg-emerald-50 transition cursor-pointer"
              >
                <span className="font-bold text-emerald-800">
                  You have {paystackCards.length} saved card{paystackCards.length > 1 ? 's' : ''} ready for 1-tap top-up
                </span>
                <span className="font-extrabold text-emerald-700 underline">Use Saved Card →</span>
              </button>
            )}
            <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 cursor-pointer">
              <Checkbox
                checked={saveCard}
                onCheckedChange={(checked) => setSaveCard(checked === true)}
              />
              <div className="text-xs">
                <p className="font-bold text-slate-800">Save card for future deposits</p>
                <p className="text-slate-500">Securely tokenized by Paystack so you can pay in one tap next time.</p>
              </div>
            </label>
          </div>
        )}

        {/* Amount Input + Quick Chips */}
        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel className="text-base font-extrabold text-[#0A4B7F]">
                  2. Enter Amount (NGN)
                </FormLabel>
                <span className="text-xs text-slate-500 font-medium">Min: ₦100</span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {QUICK_AMOUNTS.map((val) => {
                  const active = watchedAmount === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleAmountUpdate(val)}
                      className={cn(
                        'rounded-xl py-2 text-xs font-bold border transition-all cursor-pointer tabular-nums',
                        active
                          ? 'bg-[#0A4B7F] text-white border-[#0A4B7F] shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
                      )}
                    >
                      ₦{val.toLocaleString()}
                    </button>
                  );
                })}
              </div>

              <FormControl>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-extrabold text-slate-400">
                    ₦
                  </span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={100}
                    placeholder="Enter deposit amount"
                    value={Number.isFinite(field.value) && field.value > 0 ? field.value : ''}
                    onChange={(e) => {
                      const val = e.target.valueAsNumber;
                      const safeVal = Number.isNaN(val) ? 0 : Math.max(0, val);
                      field.onChange(safeVal);
                      onAmountChange?.(safeVal);
                    }}
                    className="pl-9 h-12 rounded-xl border-2 border-slate-200 focus:border-[#0185B6] text-lg font-extrabold text-[#0A4B7F] tabular-nums"
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Submit */}
        <Button
          type="submit"
          disabled={loading || chargeSavedCardMutation.isPending}
          size="lg"
          className="w-full h-12 rounded-full bg-[#FF005C] text-white hover:bg-[#e60052] font-extrabold text-sm sm:text-base shadow-lg shadow-rose-500/20 cursor-pointer"
        >
          {loading || chargeSavedCardMutation.isPending ? (
            <>
              <Spinner className="mr-2" /> {watchedOption === 'saved-card' ? 'Charging saved card...' : 'Starting deposit...'}
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 mr-2" />
              {watchedOption === 'saved-card' ? 'Pay with Saved Card · ' : 'Deposit '}
              {Number.isFinite(watchedAmount) && watchedAmount >= 100 ? formatCurrency(watchedAmount) : 'Now'}
            </>
          )}
        </Button>

        {/* Confirmation Modal */}
        {depositData && (
          <ConfirmationModal
            open={open}
            handleFormReset={handleFormReset}
            setOpen={setOpen}
            user={user}
            saveCard={saveCard}
            data={depositData}
          />
        )}
      </form>
    </Form>
  );
};
