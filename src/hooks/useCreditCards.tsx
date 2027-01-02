import {
  chargeSavedCard,
  deleteCard,
  fetchUserCreditCards,
  setDefaultCard,
} from '@/services/CreditCardService';
import type { ChargeCardResponse, DebitCard } from '@/types/user';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useGetCreditCards = () => {
  return useQuery<DebitCard[], Error>({
    queryKey: ['creditCards'],
    queryFn: () => fetchUserCreditCards(),
  });
};

export const useSetDefaultCard = () => {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, number>({
    mutationFn: (cardId: number) => setDefaultCard(cardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creditCards'] });
    },
  });
};

export const useDeleteCard = () => {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, number>({
    mutationFn: (cardId: number) => deleteCard(cardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creditCards'] });
    },
  });
};

export const useChargeSavedCard = () => {
  const queryClient = useQueryClient();
  return useMutation<ChargeCardResponse, Error, { cardId: number; amount: number; description?: string }>({
    mutationFn: ({ cardId, amount, description }) => chargeSavedCard(cardId, amount, description),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['creditCards'] });
    },
  });
};
