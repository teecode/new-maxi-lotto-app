import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	answerMessageAsk,
	fetchBirthdayCountdown,
	fetchMessagePreferences,
	updateMessagePreferences,
	type MessagePreferences,
	type UpdateMessagePreferences,
} from '@/services/MessagePreferencesService';

const KEY = ['messagePreferences'];

export const useMessagePreferences = (enabled = true) =>
	useQuery({
		queryKey: KEY,
		queryFn: fetchMessagePreferences,
		staleTime: 60000,
		enabled,
	});

export const useUpdateMessagePreferences = () => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (request: UpdateMessagePreferences) => updateMessagePreferences(request),
		onSuccess: (data: MessagePreferences) => client.setQueryData(KEY, data),
	});
};

export const useAnswerMessageAsk = () => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (yes: boolean) => answerMessageAsk(yes),
		onSuccess: (data: MessagePreferences) => client.setQueryData(KEY, data),
	});
};

export const useBirthdayCountdown = (enabled = true) =>
	useQuery({
		queryKey: ['birthdayCountdown'],
		queryFn: fetchBirthdayCountdown,
		staleTime: 10 * 60000,
		enabled,
		retry: false,
	});
