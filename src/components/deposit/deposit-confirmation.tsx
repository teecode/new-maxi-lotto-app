import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import {Button} from "@/components/ui/button"
import {Separator} from "@/components/ui/separator"
import {formatCurrency} from "@/lib/utils"
import type {DepositResponse} from "@/types/api"
import {useState} from "react"
import {toast} from "sonner"
import PaystackPop from "@paystack/inline-js"
import {Spinner} from "@/components/ui/spinner"
import type {User} from "@/types/user"
import {useQueryClient} from "@tanstack/react-query"
import {useNavigate} from "@tanstack/react-router";

interface ConfirmationModalProps {
  open: boolean,
  setOpen: (open: boolean) => void,
  data: DepositResponse,
  user: User,
  saveCard?: boolean,
  handleFormReset: () => void
}

export function ConfirmationModal({open, setOpen, data, user, saveCard = true, handleFormReset}: ConfirmationModalProps) {

  const [isLoading, setIsLoading] = useState(false)

  const queryClient = useQueryClient();

  const navigate = useNavigate();

  const depositFunds = async () => {

    try {
      setIsLoading(true)

      const paystack = new PaystackPop();
      const callbacks = {
        onSuccess: (response: { reference?: string }) => {
          const ref = response?.reference || data.transactionRefrence;
          setOpen(false);
          queryClient.invalidateQueries({queryKey: ['userProfile']});
          queryClient.invalidateQueries({queryKey: ['creditCards']});
          handleFormReset();
          navigate({
            to: "/deposit/verify/$depositId",
            params: {
              depositId: ref
            },
            search: {
              saveCard
            }
          });
        },
        onCancel: () => {
          toast.warning('Transaction was not completed, window closed.');
          setOpen(false);
        },
        onError: (err: { message?: string }) => {
          toast.error(err?.message || 'Paystack checkout encountered an error.');
        },
      };

      if (data.accessCode) {
        paystack.resumeTransaction(data.accessCode, callbacks);
      } else {
        const paystackKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
        if (!paystackKey) {
          throw new Error("Payment configuration is missing.");
        }
        paystack.newTransaction({
          key: paystackKey,
          email: user.email,
          amount: data.amount * 100, // Paystack expects amount in kobo
          reference: data.transactionRefrence,
          metadata: {
            save_card: saveCard,
            customer_id: user.customerId,
          },
          ...callbacks,
        });
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to initiate payment gateway.")
    } finally {
      setIsLoading(false)
    }
  }

  return (

    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="sm:mx-auto max-w-[95%] sm:max-w-xl mx-auto bg-background p-6 rounded-2xl">

        <AlertDialogHeader className="text-left">
          <AlertDialogTitle className="font-bold text-lg text-[#0A4B7F]">Confirm Deposit Details</AlertDialogTitle>
          <AlertDialogDescription>
            Please review the details below before proceeding to the payment gateway.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid gap-4 py-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="">Amount to pay:</p>
            <span className="font-bold text-lg text-primary-900 tabular-nums">{formatCurrency(data.amount)}</span>
          </div>
          <Separator/>
          <div className="flex items-center justify-between gap-2">
            <p className="">Payment Method:</p>
            <span className="font-medium">{data.providerName}</span>
          </div>
          <Separator/>
          <div className="flex items-center justify-between gap-2">
            <p className="">Reference:</p>
            <span className="font-medium text-gray-600">{data.transactionRefrence}</span>
          </div>
          <Separator/>
          <div className="flex items-center justify-between gap-2">
            <p className="">Save Card:</p>
            <span className="font-medium text-gray-700">{saveCard ? "Yes, save for future use" : "No"}</span>
          </div>
        </div>

        <AlertDialogFooter className="pt-4 flex flex-row justify-between w-full">
          <AlertDialogCancel asChild>
            <Button variant="outline" onClick={() => setOpen(false)} className="w-full">
              Cancel
            </Button>
          </AlertDialogCancel>

          <AlertDialogAction asChild>
            <Button
              variant={"primary"}
              disabled={isLoading}
              onClick={depositFunds}
              className="w-full bg-primary-900 text-white flex items-center gap-2 rounded px-6 py-5 uppercase"
            >
              {isLoading && <Spinner/>}
              {isLoading ? "Loading Gateway..." : "Proceed to Pay"}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
