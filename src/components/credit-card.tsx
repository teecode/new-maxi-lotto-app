import { CheckCircle2, Star, Trash2, Zap } from "lucide-react";

interface BankCardProps {
  holderName?: string;
  cardNumber?: string;
  expiryDate?: string;
  bankName?: string;
  cardType?: string;
  isDefault?: boolean;
  onSetDefault?: () => void;
  onDelete?: () => void;
  onTopUp?: () => void;
  isBusy?: boolean;
  className?: string;
}

const CreditCard = ({
  holderName = "Card Holder",
  cardNumber = "**** **** **** ****",
  expiryDate = "--/--",
  bankName = "Bank Card",
  cardType,
  isDefault = false,
  onSetDefault,
  onDelete,
  onTopUp,
  isBusy = false,
  className = ""
}: BankCardProps) => {
  return (
    <div className={`relative w-80 rounded-2xl bg-gradient-to-br from-[#0A4B7F] via-[#0185B6] to-[#01B1A8] p-5 text-white shadow-xl ${className}`}>
      {/* Top Row: Chip + Bank & Card Type */}
      <div className="flex items-start justify-between gap-2">
        <div className="w-10 h-7 bg-gradient-to-br from-amber-200 to-amber-300 rounded-md relative shrink-0">
          <div className="absolute inset-1 bg-gradient-to-br from-amber-100 to-amber-200 rounded-sm"></div>
        </div>
        <div className="text-right">
          <div className="flex items-center justify-end gap-1.5">
            {isDefault && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-100 ring-1 ring-emerald-300/40">
                <CheckCircle2 className="h-3 w-3" /> Default
              </span>
            )}
            {cardType && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                {cardType}
              </span>
            )}
          </div>
          <h3 className="mt-1 text-sm font-semibold text-white/95 truncate max-w-[180px]">
            {bankName || "Paystack Card"}
          </h3>
        </div>
      </div>

      {/* Card number */}
      <div className="mt-6 mb-5">
        <p className="text-lg font-mono tracking-wider font-semibold">
          {cardNumber}
        </p>
      </div>

      {/* Bottom row with name and expiry */}
      <div className="flex justify-between items-end">
        <div className="min-w-0 pr-2">
          <p className="text-[11px] uppercase tracking-wider text-white/75">Card Holder</p>
          <p className="text-sm font-semibold truncate">{holderName || "Saved Card"}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[11px] uppercase tracking-wider text-white/75">Expires</p>
          <p className="text-sm font-semibold tabular-nums">{expiryDate}</p>
        </div>
      </div>

      {(onSetDefault || onDelete || onTopUp) && (
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 relative z-10">
          <div className="flex items-center gap-1.5">
            {onTopUp && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onTopUp}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FFF100] hover:bg-yellow-300 px-2.5 py-1 text-[11px] font-extrabold text-[#0A4B7F] transition cursor-pointer disabled:opacity-50"
              >
                <Zap className="h-3 w-3" /> Top Up
              </button>
            )}
            {!isDefault && onSetDefault ? (
              <button
                type="button"
                disabled={isBusy}
                onClick={onSetDefault}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 text-[11px] font-bold text-white transition cursor-pointer disabled:opacity-50"
              >
                <Star className="h-3 w-3" /> Set Default
              </button>
            ) : (
              !onTopUp && <span className="text-[11px] font-semibold text-white/75">Primary deposit card</span>
            )}
          </div>
          {onDelete && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onDelete}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/45 px-2.5 py-1 text-[11px] font-bold text-white transition cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-3 w-3" /> Remove
            </button>
          )}
        </div>
      )}

      {/* Subtle overlay for depth */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-2xl pointer-events-none"></div>
    </div>
  );
};

export default CreditCard;
