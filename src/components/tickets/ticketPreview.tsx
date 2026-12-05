import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCallback, useRef, useState } from "react"
import { toast } from "sonner"
import Ball from "@/components/ball.tsx"
import { TicketBall, TicketHitLegend } from "@/components/tickets/ticket-ball.tsx"
import { extractSureballRoundNumber, isSureballTicket, SureballTicketView } from "@/components/tickets/SureballTicketView.tsx"
import { drawnBalls, hitKind } from "@/lib/ticketHits"
import type { GameTicket } from "@/types/game"
import { formatCurrency } from "@/lib/utils"
import { fullDateTimeFormat } from "@/lib/game-time"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { DownloadIcon, Share2, Loader2 } from "lucide-react";
import { ScrollArea } from "../ui/scroll-area"
import { useQuery } from "@tanstack/react-query"
import { fetchGameResultByDailyGameId } from "@/services/GameService"

type TicketPreviewProps = {
  open: boolean
  setOpen: (open: boolean) => void
  ticket: GameTicket
}

export function TicketPreview({ open, setOpen, ticket }: TicketPreviewProps) {

  const ticketCardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const isAccumulator = ticket.ticketType === 2;
  const isSureBalls = isSureballTicket(ticket);
  const sureballRoundNumber = isSureBalls ? extractSureballRoundNumber(ticket) : null;
  const totalOdds = isAccumulator
    ? ticket.betslips.reduce((acc, slip) => acc * (slip.betType.winFactor || 1), 1)
    : 0;

  const { data: gameResult } = useQuery({
    queryKey: ['gameResult', ticket.game.id],
    queryFn: () => fetchGameResultByDailyGameId(ticket.game.id),
    enabled: !isSureBalls && (ticket.status.name === 'Won' || ticket.status.name === 'Lost'),
  });

  // A picked number that came up is drawn as the result ball it matched, on the set(s) its bet is settled on
  const winningBalls = drawnBalls(gameResult?.result, 'winning');
  const machineBalls = drawnBalls(gameResult?.result, 'machine');
  const hasWinningBets = ticket.betslips.some((slip) => slip.winningType !== 2);
  const hasMachineBets = ticket.betslips.some((slip) => slip.winningType === 2 || slip.winningType === 3);

  const handleDownload = useCallback(async () => {
    if (!ticketCardRef.current) return;
    setDownloading(true);

    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(ticketCardRef.current, {
        backgroundColor: '#f9fafb',
        pixelRatio: 2,
        quality: 1,
      });

      const link = document.createElement('a');
      link.download = `ticket-${ticket.id}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Ticket downloaded successfully!");
    } catch (error) {
      console.error('Download failed:', error);
      toast.error("Failed to download ticket. Please try again.");
    } finally {
      setDownloading(false);
    }
  }, [ticket.id]);

  const handleShare = useCallback(async () => {
    const statusEmoji = ticket.status.name === 'Won' ? '🏆' : ticket.status.name === 'Lost' ? '❌' : '⏳';
    const shareText = [
      `${statusEmoji} MaxiLotto Ticket #${ticket.id}`,
      `🎮 Game: ${ticket.game.name}${isSureBalls && sureballRoundNumber ? ` (Round #${String(sureballRoundNumber).padStart(3, '0')})` : ''}`,
      ...(isSureBalls && ticket.sureballRoundCode ? [`🔢 Round Code: ${ticket.sureballRoundCode}`] : []),
      ...(isSureBalls && ticket.sureballJackpotCode ? [`🏆 Jackpot Code: ${ticket.sureballJackpotCode}`] : []),
      `💰 Stake: ${formatCurrency(ticket.amount)}`,
      ticket.status.name === 'Won'
        ? `🏆 Won: ${formatCurrency(ticket.wonAmount)}`
        : `🎯 Potential Win: ${formatCurrency(ticket.possibleWin)}`,
      `📊 Status: ${ticket.status.name}`,
      `📅 Date: ${fullDateTimeFormat(ticket.dateRegistered).split(',')[0]}`,
      '',
      `Bet Slips:`,
      ...ticket.betslips.map((slip, i) =>
        `  ${i + 1}. ${slip.betType.code} - Numbers: [${slip.bet1.join(', ')}] - ${slip.status.name}`
      ),
    ].join('\n');

    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `MaxiLotto Ticket #${ticket.id}`,
          text: shareText,
          url: shareUrl,
        });
      } catch (error) {
        // User cancelled share — not an error
        if ((error as Error).name !== 'AbortError') {
          console.error('Share failed:', error);
        }
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`);
        toast.success("Ticket details copied to clipboard!");
      } catch {
        toast.error("Failed to copy ticket details.");
      }
    }
  }, [ticket]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:mx-auto max-w-[95%] sm:max-w-xl mx-auto bg-background p-4 rounded">
        <DialogHeader className="text-left space-y-2">
          <DialogTitle className="font-semibold">Ticket Details</DialogTitle>
          <span className="text-primary-900 font-medium text-xs">

          </span>
        </DialogHeader>
        <ScrollArea className="h-[85vh] w-full">
          <div ref={ticketCardRef}>
            <Card className="bg-white border-0 shadow-xl overflow-hidden rounded-2xl">
              {isSureBalls ? (
                <SureballTicketView ticket={ticket} compact />
              ) : (
              <>
              {/* Header */}
              <CardHeader className="p-0 border-b border-gray-100">
                <div className="bg-[#0A4B7F] w-full p-4 sm:p-6 text-white text-center relative overflow-hidden">
                  <div className="relative z-10 flex flex-col items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold font-poppins">Ticket Details</h1>
                    <p className="text-blue-100 text-xs sm:text-sm font-medium opacity-90">
                      ID: #{ticket.id}
                    </p>
                    <Badge
                      className={`mt-1 px-4 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold uppercase tracking-wider ${ticket.status.name === 'Won' ? 'bg-teal-500 hover:bg-teal-600' :
                        ticket.status.name === 'Lost' ? 'bg-red-500 hover:bg-red-600' :
                          'bg-gray-500 hover:bg-gray-600'
                        }`}
                    >
                      {ticket.status.name}
                    </Badge>

                    {gameResult && gameResult.result && (
                      <div className="flex flex-col gap-3 mt-3 items-center animate-in fade-in slide-in-from-top-2 duration-500 z-10 relative">
                        <div className="flex flex-col items-center gap-1.5">
                          <p className="text-[9px] sm:text-[10px] text-blue-200 font-bold uppercase tracking-widest leading-none">Winning Numbers</p>
                          <div className="flex gap-1.5 sm:gap-2">
                            {[gameResult.result.winningBall1, gameResult.result.winningBall2, gameResult.result.winningBall3, gameResult.result.winningBall4, gameResult.result.winningBall5].map((ball, i) => (
                              <Ball key={i} value={ball} variant="winning" className="h-7 w-7 text-[9px] sm:h-8 sm:w-8 sm:text-[10px] md:h-10 md:w-10 md:text-xs shadow-lg border-white/10" />
                            ))}
                          </div>
                        </div>

                        {gameResult.result.machineBall1 > 0 && (
                          <div className="flex flex-col items-center gap-1.5">
                            <p className="text-[9px] sm:text-[10px] text-yellow-300 font-bold uppercase tracking-widest leading-none">Machine Numbers</p>
                            <div className="flex gap-1.5 sm:gap-2">
                              {[gameResult.result.machineBall1, gameResult.result.machineBall2, gameResult.result.machineBall3, gameResult.result.machineBall4, gameResult.result.machineBall5].map((ball, i) => (
                                <Ball key={i} value={ball} variant="machine" className="h-7 w-7 text-[9px] sm:h-8 sm:w-8 sm:text-[10px] md:h-10 md:w-10 md:text-xs shadow-lg border-white/10" />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Decorational Circles */}
                  <div className="absolute top-0 left-0 w-32 h-32 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
                  <div className="absolute bottom-0 right-0 w-40 h-40 bg-white/5 rounded-full translate-x-1/3 translate-y-1/3" />
                </div>
              </CardHeader>

               {/* Summary Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 p-4 sm:p-6 bg-blue-50/50 border-b border-blue-100">
                <div>
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">Date</p>
                  <p className="text-xs sm:text-sm font-medium text-[#0A4B7F]">{fullDateTimeFormat(ticket.dateRegistered).split(',')[0]}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">Stake</p>
                  <p className="text-xs sm:text-sm font-bold text-[#0A4B7F]">{formatCurrency(ticket.amount)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">
                    {ticket.status.name === 'Won' ? 'Won Amount' : 'Potential Win'}
                  </p>
                  <p className={`text-xs sm:text-sm font-bold ${ticket.status.name === 'Won' ? 'text-teal-600' : 'text-[#0A4B7F]'}`}>
                    {ticket.status.name === 'Won' ? formatCurrency(ticket.wonAmount) : formatCurrency(ticket.possibleWin)}
                  </p>
                </div>
                {isAccumulator && (
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Total Odds</p>
                    <p className="text-xs sm:text-sm font-bold text-[#0A4B7F]">{totalOdds.toFixed(2)}</p>
                  </div>
                )}
              </div>

              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h4 className="flex items-center gap-2 font-bold text-[#0A4B7F]">
                    <span className="w-1 h-6 bg-[#FFF100] rounded-full block"></span>
                    {isAccumulator ? 'Accumulator Legs' : 'Bet Slips'}
                  </h4>
                  {!isAccumulator && (
                    <TicketHitLegend winning={hasWinningBets && winningBalls.length > 0} machine={hasMachineBets && machineBalls.length > 0} />
                  )}
                </div>

                <div className="space-y-4">
                  {ticket.betslips.map((betslip, index) => (
                    <div key={index} className="border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow bg-white">
                      {/* Betslip Header */}
                      <div className="bg-gray-50 px-3 sm:px-4 py-2 flex justify-between items-center border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0A4B7F] text-sm">{betslip.betType.code}</span>
                          {isAccumulator && <Badge variant="outline" className="text-xs bg-white text-gray-600 border-gray-200">Odds: {(betslip.betType.winFactor || 1).toFixed(2)}</Badge>}
                          {betslip.winningType === 2 && (
                            <Badge variant="outline" className="text-[10px] sm:text-xs bg-purple-50 text-purple-700 border-purple-200">Machine Bet</Badge>
                          )}
                          {betslip.winningType === 3 && (
                            <Badge variant="outline" className="text-[10px] sm:text-xs bg-cyan-50 text-cyan-700 border-cyan-200">Double Chance</Badge>
                          )}
                        </div>
                        <Badge
                          variant={betslip.status.name === 'Won' ? 'default' : 'secondary'}
                          className={
                            betslip.status.name === 'Won'
                              ? 'bg-teal-100 text-teal-700 hover:bg-teal-100 text-[10px] sm:text-xs'
                              : betslip.status.name === 'Lost'
                                ? 'bg-red-100 text-red-700 hover:bg-red-100 text-[10px] sm:text-xs'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-100 text-[10px] sm:text-xs'
                          }
                        >
                          {betslip.status.name}
                        </Badge>
                      </div>

                      <div className="p-3 sm:p-4">
                        {/* Game Info for Accumulator context, or generally useful */}
                        <div className="mb-3 flex justify-between items-center text-xs text-gray-500">
                          <span>Game: <span className="font-medium text-gray-700">{ticket.game.name}</span></span>
                          {!isAccumulator && <span>Lines: {betslip.lines}</span>}
                        </div>

                        {/* Selections */}
                        <div className="space-y-3">
                          {/* Bet 1 / Selection */}
                          <div>
                            <div className="flex justify-between items-end">
                              <div>
                                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1 block">
                                  {isAccumulator ? 'Selection' : 'Selected Numbers'}
                                </span>
                                <div className="flex flex-wrap gap-2">
                                  {betslip.bet1 && betslip.bet1.length > 0 ? (
                                    betslip.bet1.every((b) => b === 0) ? (
                                      <span className="text-sm font-medium text-[#0A4B7F]"> Standard - {betslip.betType.description} </span>
                                    ) : (
                                      betslip.bet1.filter((b) => b > 0).map((ball, idx) => (
                                        <TicketBall key={`${ball}-${idx}`} className="h-7 w-7 text-[10px] sm:h-8 sm:w-8 sm:text-xs font-bold" value={ball}
                                          hit={hitKind(betslip.winningType, ball, winningBalls, machineBalls)} />
                                      ))
                                    )
                                  ) : (
                                    <span className="text-sm text-gray-400 italic">None</span>
                                  )}
                                </div>
                              </div>

                              {/* Big Stake Display for Singles - ONLY for Singles */}
                              {!isAccumulator && (
                                <div className="text-right">
                                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-0.5">Stake</span>
                                  <span className="text-2xl font-bold font-mono text-teal-600 bg-teal-50 px-2 py-1 rounded border border-teal-100 inline-block shadow-sm">
                                    {betslip.stakePerLine}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Bet 2 / Against (Only if non-zero balls present) */}
                          {betslip.bet2 && betslip.bet2.some((b) => b > 0) && (
                            <div>
                              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1 block">
                                Against
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {betslip.bet2.filter((b) => b > 0).map((ball, idx) => (
                                  <TicketBall key={`${ball}-${idx}`} className="h-7 w-7 text-[10px] sm:h-8 sm:w-8 sm:text-xs" missClassName="bg-red-50 text-red-600 border-red-100" value={ball}
                                    hit={hitKind(betslip.winningType, ball, winningBalls, machineBalls)} />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

              </CardContent>
              </>
              )}

              <CardFooter className="bg-gray-50 p-4 sm:p-6 flex flex-col gap-4 border-t border-gray-100">
                <div className="flex justify-between gap-4 w-full">
                  <Button
                    variant="outline"
                    className="flex-1 border-[#0A4B7F]/20 text-[#0A4B7F] hover:bg-[#0A4B7F]/5"
                    onClick={handleDownload}
                    disabled={downloading}
                  >
                    {downloading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <DownloadIcon className="mr-2 h-4 w-4" />
                    )}
                    {downloading ? 'Saving...' : 'Download'}
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-[#0A4B7F]/20 text-[#0A4B7F] hover:bg-[#0A4B7F]/5"
                    onClick={handleShare}
                  >
                    <Share2 className="mr-2 h-4 w-4" /> Share
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}