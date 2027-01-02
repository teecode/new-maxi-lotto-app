import { type EmblaOptionsType } from 'embla-carousel'
import useEmblaCarousel from 'embla-carousel-react'
import { DotButton, useDotButton } from '@/components/embla-carousel-dot-circle'
import CreditCard from '@/components/credit-card'
import type { DebitCard } from '@/types/user'

type PropType = {
  debitCards: DebitCard[]
  options?: EmblaOptionsType
  onSetDefault?: (cardId: number) => void
  onDelete?: (cardId: number) => void
  onTopUp?: (cardId: number) => void
  isBusy?: boolean
}

export function formatCardExpiry(card: DebitCard): string {
  if (card.expiryMonth && card.expiryYear) {
    const mm = String(card.expiryMonth).padStart(2, '0');
    const yy = String(card.expiryYear % 100).padStart(2, '0');
    return `${mm}/${yy}`;
  }
  return card.type || '--/--';
}

export function formatMaskedCard(card: DebitCard): string {
  if (card.maskedCardNumber) return card.maskedCardNumber;
  if (card.accountNumber) return card.accountNumber;
  if (card.last4Digits) return `**** **** **** ${card.last4Digits}`;
  return '**** **** **** ****';
}

const BankCard = (props: PropType) => {
  const { debitCards, options, onSetDefault, onDelete, onTopUp, isBusy } = props
  const [emblaRef, emblaApi] = useEmblaCarousel(options)

  const { selectedIndex, scrollSnaps, onDotButtonClick } =
    useDotButton(emblaApi)

  return (
    <section className="embla">
      <div className="embla__viewport" ref={emblaRef}>
        <div className="embla__container">
          {debitCards.map((debitCard) => (
            <div className="embla__slide" key={debitCard.id}>
              <CreditCard
                bankName={debitCard.bankName || debitCard.paymentGateway}
                cardNumber={formatMaskedCard(debitCard)}
                expiryDate={formatCardExpiry(debitCard)}
                holderName={debitCard.cardHolderName || debitCard.accountName || 'Saved Card'}
                cardType={debitCard.cardType}
                isDefault={debitCard.isDefault}
                isBusy={isBusy}
                onSetDefault={onSetDefault ? () => onSetDefault(debitCard.id) : undefined}
                onDelete={onDelete ? () => onDelete(debitCard.id) : undefined}
                onTopUp={onTopUp ? () => onTopUp(debitCard.id) : undefined}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="embla__controls justify-center flex">
        <div className="embla__dots gap-2 flex justify-center">
          {scrollSnaps.map((_: unknown, index: number) => (
            <DotButton
              key={index}
              onClick={() => onDotButtonClick(index)}
              className={'embla__dot'.concat(
                index === selectedIndex ? ' embla__dot--selected' : ''
              )}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

export default BankCard
