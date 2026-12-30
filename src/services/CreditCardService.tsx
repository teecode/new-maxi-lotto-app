/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ChargeCardResponse, DebitCard } from "@/types/user";
import apiClient from "@/utils/apiClient";

export const fetchUserCreditCards = async (): Promise<DebitCard[]> => {
  try {
    const response = await apiClient.get<DebitCard[]>('Card');
    return response.data ?? [];
  } catch (error: any) {
    if (error.response?.data) {
      throw new Error(
        error.response.data.message || 'Failed to fetch saved cards.'
      );
    }
    throw new Error('Network error, please try again.');
  }
};

export const setDefaultCard = async (cardId: number): Promise<{ message: string }> => {
  try {
    const response = await apiClient.post<{ message: string }>(`Card/${cardId}/default`);
    return response.data;
  } catch (error: any) {
    if (error.response?.data) {
      throw new Error(error.response.data.message || 'Failed to set default card.');
    }
    throw new Error('Network error, please try again.');
  }
};

export const deleteCard = async (cardId: number): Promise<{ message: string }> => {
  try {
    const response = await apiClient.delete<{ message: string }>(`Card/${cardId}`);
    return response.data;
  } catch (error: any) {
    if (error.response?.data) {
      throw new Error(error.response.data.message || 'Failed to delete card.');
    }
    throw new Error('Network error, please try again.');
  }
};

export const chargeSavedCard = async (
  cardId: number,
  amount: number,
  description = 'Wallet deposit via saved card'
): Promise<ChargeCardResponse> => {
  try {
    const response = await apiClient.post<ChargeCardResponse>(`Card/${cardId}/charge`, {
      amount,
      currency: 'NGN',
      description,
    });
    return response.data;
  } catch (error: any) {
    if (error.response?.data) {
      throw new Error(error.response.data.message || 'Failed to charge saved card.');
    }
    throw new Error('Network error, please try again.');
  }
};
