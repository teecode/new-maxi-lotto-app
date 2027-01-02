import { Separator } from "@/components/ui/separator";
import { formattedDate, formatCurrency, maskPublicName } from "@/lib/utils";
import type { WinnerTicket } from "@/types/game";
import { Award, ShieldCheck, Star } from "lucide-react";
import { useState } from "react";
import { getRankColor } from "@/lib/ranks";

interface WinnerCardProps {
  ticket: WinnerTicket
}
const WinnerCard = ({ ticket }: WinnerCardProps) => {

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const threshold = 10;

  const handleMove = (e: React.MouseEvent) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - left) / width - 0.5;
    const y = (e.clientY - top) / height - 0.5;
    setTilt({ x: y * -threshold, y: x * threshold });
  };

  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden transition-transform duration-200 ease-out cursor-pointer w-full"
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{ transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
    >
      <div className="bg-gradient-to-r from-[#0A4B7F] via-[#0185B6] to-[#01B1A8] px-5 py-4 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Award className="w-5 h-5 text-amber-300 shrink-0" />
          <h3 className="text-base font-black truncate">{ticket.game?.name || 'MaxiLotto Draw'}</h3>
        </div>
        {ticket.rank && (
          <span
            className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold shrink-0"
            style={{ color: getRankColor(ticket.rank) }}
          >
            <Star className="w-3 h-3" style={{ fill: getRankColor(ticket.rank), color: getRankColor(ticket.rank) }} />
            {ticket.rank}
          </span>
        )}
      </div>

      <div className="p-5 text-center space-y-3">
        <p className="text-lg font-extrabold text-[#0A4B7F]">
          {maskPublicName(ticket?.username || ticket?.name)}
        </p>
        <p className="text-2xl font-black text-emerald-600 tabular-nums">
          {formatCurrency(ticket.wonAmount)}
        </p>
        <Separator />
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Wallet Paid
          </span>
          <span>{formattedDate(ticket.date)}</span>
        </div>
      </div>
    </div>
  );
};

export default WinnerCard
