
import useSWR from 'swr';
import { api } from '@/lib/api';

// Fetcher function for SWR
const fetcher = (url: string) => api.get(url);

export function useCollection<T = any>(endpoint: string | null) {
    const { data, error, isLoading, mutate } = useSWR<T[]>(endpoint, fetcher, { keepPreviousData: true });
    return {
        data,
        error,
        isLoading,
        refresh: mutate
    };
}

export function useDoc<T = any>(endpoint: string | null) {
    const { data, error, isLoading, mutate } = useSWR<T>(endpoint, fetcher, { keepPreviousData: true });
    return {
        data,
        error,
        isLoading,
        refresh: mutate
    };
}
