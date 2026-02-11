/**
 * Enterprise API React Hooks
 * 
 * React hooks for:
 * - Data fetching
 * - Mutations
 * - Optimistic updates
 * - Infinite loading
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ApiClient, ApiResponse, ApiError, getApiClient } from './client';
import { RequestBatcher, DataLoader } from './batch';

// ============================================================================
// TYPES
// ============================================================================

export interface UseQueryOptions<T> {
  enabled?: boolean;
  refetchInterval?: number;
  refetchOnWindowFocus?: boolean;
  staleTime?: number;
  cacheTime?: number;
  retry?: boolean;
  retryCount?: number;
  onSuccess?: (data: T) => void;
  onError?: (error: ApiError) => void;
  initialData?: T;
}

export interface UseQueryResult<T> {
  data: T | undefined;
  error: ApiError | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isSuccess: boolean;
  refetch: () => Promise<void>;
}

export interface UseMutationOptions<T, V> {
  onSuccess?: (data: T, variables: V) => void;
  onError?: (error: ApiError, variables: V) => void;
  onSettled?: (data: T | undefined, error: ApiError | undefined, variables: V) => void;
  optimisticUpdate?: (variables: V) => void;
  rollback?: (variables: V) => void;
}

export interface UseMutationResult<T, V> {
  data: T | undefined;
  error: ApiError | undefined;
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  mutate: (variables: V) => Promise<T>;
  mutateAsync: (variables: V) => Promise<T>;
  reset: () => void;
}

export interface UseInfiniteQueryOptions<T> {
  enabled?: boolean;
  getNextPageParam?: (lastPage: T, allPages: T[]) => unknown | undefined;
  getPreviousPageParam?: (firstPage: T, allPages: T[]) => unknown | undefined;
}

export interface UseInfiniteQueryResult<T> {
  data: { pages: T[]; pageParams: unknown[] } | undefined;
  error: ApiError | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isFetchingNextPage: boolean;
  isFetchingPreviousPage: boolean;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  fetchNextPage: () => Promise<void>;
  fetchPreviousPage: () => Promise<void>;
  refetch: () => Promise<void>;
}

// ============================================================================
// USE QUERY HOOK
// ============================================================================

export function useQuery<T>(
  key: string | string[],
  fetcher: () => Promise<ApiResponse<T>>,
  options: UseQueryOptions<T> = {}
): UseQueryResult<T> {
  const {
    enabled = true,
    refetchInterval,
    refetchOnWindowFocus = true,
    retry = true,
    retryCount = 3,
    onSuccess,
    onError,
    initialData,
  } = options;

  const [data, setData] = useState<T | undefined>(initialData);
  const [error, setError] = useState<ApiError | undefined>();
  const [isLoading, setIsLoading] = useState(!initialData && enabled);
  const [isFetching, setIsFetching] = useState(false);

  const queryKey = Array.isArray(key) ? key.join(':') : key;
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const fetchData = useCallback(async () => {
    if (!enabled) return;

    setIsFetching(true);
    if (!data) setIsLoading(true);

    let attempts = 0;
    let lastError: ApiError | undefined;

    while (attempts <= (retry ? retryCount : 0)) {
      try {
        const response = await fetcherRef.current();
        setData(response.data);
        setError(undefined);
        onSuccess?.(response.data);
        return;
      } catch (err) {
        lastError = err as ApiError;
        attempts++;
        if (attempts <= retryCount) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
        }
      }
    }

    setError(lastError);
    onError?.(lastError!);
  }, [enabled, data, retry, retryCount, onSuccess, onError]);

  // Initial fetch
  useEffect(() => {
    fetchData().finally(() => {
      setIsLoading(false);
      setIsFetching(false);
    });
  }, [queryKey, enabled]);

  // Refetch interval
  useEffect(() => {
    if (!refetchInterval || !enabled) return;

    const interval = setInterval(() => {
      fetchData().finally(() => setIsFetching(false));
    }, refetchInterval);

    return () => clearInterval(interval);
  }, [refetchInterval, enabled, fetchData]);

  // Refetch on window focus
  useEffect(() => {
    if (!refetchOnWindowFocus || !enabled) return;

    const handleFocus = () => {
      fetchData().finally(() => setIsFetching(false));
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refetchOnWindowFocus, enabled, fetchData]);

  const refetch = useCallback(async () => {
    await fetchData();
    setIsFetching(false);
  }, [fetchData]);

  return {
    data,
    error,
    isLoading,
    isFetching,
    isError: !!error,
    isSuccess: !!data && !error,
    refetch,
  };
}

// ============================================================================
// USE MUTATION HOOK
// ============================================================================

export function useMutation<T, V = void>(
  mutationFn: (variables: V) => Promise<ApiResponse<T>>,
  options: UseMutationOptions<T, V> = {}
): UseMutationResult<T, V> {
  const { onSuccess, onError, onSettled, optimisticUpdate, rollback } = options;

  const [data, setData] = useState<T | undefined>();
  const [error, setError] = useState<ApiError | undefined>();
  const [isLoading, setIsLoading] = useState(false);

  const mutate = useCallback(async (variables: V): Promise<T> => {
    setIsLoading(true);
    setError(undefined);

    // Apply optimistic update
    if (optimisticUpdate) {
      optimisticUpdate(variables);
    }

    try {
      const response = await mutationFn(variables);
      setData(response.data);
      onSuccess?.(response.data, variables);
      onSettled?.(response.data, undefined, variables);
      return response.data;
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError);
      
      // Rollback optimistic update
      if (rollback) {
        rollback(variables);
      }
      
      onError?.(apiError, variables);
      onSettled?.(undefined, apiError, variables);
      throw apiError;
    } finally {
      setIsLoading(false);
    }
  }, [mutationFn, onSuccess, onError, onSettled, optimisticUpdate, rollback]);

  const reset = useCallback(() => {
    setData(undefined);
    setError(undefined);
    setIsLoading(false);
  }, []);

  return {
    data,
    error,
    isLoading,
    isError: !!error,
    isSuccess: !!data && !error,
    mutate,
    mutateAsync: mutate,
    reset,
  };
}

// ============================================================================
// USE INFINITE QUERY HOOK
// ============================================================================

export function useInfiniteQuery<T>(
  key: string | string[],
  fetcher: (pageParam: unknown) => Promise<ApiResponse<T>>,
  options: UseInfiniteQueryOptions<T> = {}
): UseInfiniteQueryResult<T> {
  const { enabled = true, getNextPageParam, getPreviousPageParam } = options;

  const [pages, setPages] = useState<T[]>([]);
  const [pageParams, setPageParams] = useState<unknown[]>([undefined]);
  const [error, setError] = useState<ApiError | undefined>();
  const [isLoading, setIsLoading] = useState(enabled);
  const [isFetching, setIsFetching] = useState(false);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
  const [isFetchingPreviousPage, setIsFetchingPreviousPage] = useState(false);

  const queryKey = Array.isArray(key) ? key.join(':') : key;
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  // Initial fetch
  useEffect(() => {
    if (!enabled) return;

    const fetchInitial = async () => {
      setIsLoading(true);
      try {
        const response = await fetcherRef.current(undefined);
        setPages([response.data]);
        setError(undefined);
      } catch (err) {
        setError(err as ApiError);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInitial();
  }, [queryKey, enabled]);

  const hasNextPage = useMemo(() => {
    if (!getNextPageParam || pages.length === 0) return false;
    return getNextPageParam(pages[pages.length - 1], pages) !== undefined;
  }, [pages, getNextPageParam]);

  const hasPreviousPage = useMemo(() => {
    if (!getPreviousPageParam || pages.length === 0) return false;
    return getPreviousPageParam(pages[0], pages) !== undefined;
  }, [pages, getPreviousPageParam]);

  const fetchNextPage = useCallback(async () => {
    if (!hasNextPage || isFetchingNextPage) return;

    setIsFetchingNextPage(true);
    setIsFetching(true);

    try {
      const nextPageParam = getNextPageParam!(pages[pages.length - 1], pages);
      const response = await fetcherRef.current(nextPageParam);
      setPages(prev => [...prev, response.data]);
      setPageParams(prev => [...prev, nextPageParam]);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setIsFetchingNextPage(false);
      setIsFetching(false);
    }
  }, [hasNextPage, isFetchingNextPage, pages, getNextPageParam]);

  const fetchPreviousPage = useCallback(async () => {
    if (!hasPreviousPage || isFetchingPreviousPage) return;

    setIsFetchingPreviousPage(true);
    setIsFetching(true);

    try {
      const prevPageParam = getPreviousPageParam!(pages[0], pages);
      const response = await fetcherRef.current(prevPageParam);
      setPages(prev => [response.data, ...prev]);
      setPageParams(prev => [prevPageParam, ...prev]);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setIsFetchingPreviousPage(false);
      setIsFetching(false);
    }
  }, [hasPreviousPage, isFetchingPreviousPage, pages, getPreviousPageParam]);

  const refetch = useCallback(async () => {
    setIsFetching(true);
    try {
      const response = await fetcherRef.current(undefined);
      setPages([response.data]);
      setPageParams([undefined]);
      setError(undefined);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setIsFetching(false);
    }
  }, []);

  return {
    data: pages.length > 0 ? { pages, pageParams } : undefined,
    error,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isFetchingPreviousPage,
    hasNextPage,
    hasPreviousPage,
    fetchNextPage,
    fetchPreviousPage,
    refetch,
  };
}

// ============================================================================
// USE BATCHED QUERY HOOK
// ============================================================================

export function useBatchedQuery<T>(
  batcher: RequestBatcher<T>
): {
  add: (operation: () => Promise<T>, options?: { priority?: number }) => Promise<T>;
  flush: () => Promise<void>;
  queueSize: number;
} {
  const [queueSize, setQueueSize] = useState(0);

  const add = useCallback(async (
    operation: () => Promise<T>,
    options?: { priority?: number }
  ): Promise<T> => {
    setQueueSize(batcher.getQueueSize() + 1);
    try {
      return await batcher.add(operation, options);
    } finally {
      setQueueSize(batcher.getQueueSize());
    }
  }, [batcher]);

  const flush = useCallback(async () => {
    await batcher.flush();
    setQueueSize(0);
  }, [batcher]);

  return { add, flush, queueSize };
}

// ============================================================================
// USE DATA LOADER HOOK
// ============================================================================

export function useDataLoader<K, V>(
  batchFn: (keys: K[]) => Promise<Map<K, V>>,
  options?: { batchDelay?: number; maxBatchSize?: number }
): {
  load: (key: K) => Promise<V>;
  loadMany: (keys: K[]) => Promise<Map<K, V>>;
  prime: (key: K, value: V) => void;
  clear: (key?: K) => void;
} {
  const loaderRef = useRef<DataLoader<K, V>>();

  if (!loaderRef.current) {
    loaderRef.current = new DataLoader(batchFn, options);
  }

  return {
    load: useCallback((key: K) => loaderRef.current!.load(key), []),
    loadMany: useCallback((keys: K[]) => loaderRef.current!.loadMany(keys), []),
    prime: useCallback((key: K, value: V) => loaderRef.current!.prime(key, value), []),
    clear: useCallback((key?: K) => loaderRef.current!.clear(key), []),
  };
}

// ============================================================================
// USE API CLIENT HOOK
// ============================================================================

export function useApiClient(config?: Parameters<typeof getApiClient>[0]): ApiClient {
  return useMemo(() => getApiClient(config), []);
}

// ============================================================================
// USE OPTIMISTIC UPDATE HOOK
// ============================================================================

export function useOptimisticUpdate<T>(
  initialData: T,
  updateFn: (data: T) => Promise<T>
): {
  data: T;
  isPending: boolean;
  update: (optimisticData: T) => Promise<void>;
} {
  const [data, setData] = useState(initialData);
  const [isPending, setIsPending] = useState(false);
  const previousDataRef = useRef<T>(initialData);

  const update = useCallback(async (optimisticData: T) => {
    previousDataRef.current = data;
    setData(optimisticData);
    setIsPending(true);

    try {
      const result = await updateFn(optimisticData);
      setData(result);
    } catch (error) {
      // Rollback on error
      setData(previousDataRef.current);
      throw error;
    } finally {
      setIsPending(false);
    }
  }, [data, updateFn]);

  return { data, isPending, update };
}

// ============================================================================
// USE POLLING HOOK
// ============================================================================

export function usePolling<T>(
  fetcher: () => Promise<T>,
  interval: number,
  options?: {
    enabled?: boolean;
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
  }
): {
  data: T | undefined;
  error: Error | undefined;
  isPolling: boolean;
  start: () => void;
  stop: () => void;
} {
  const [data, setData] = useState<T | undefined>();
  const [error, setError] = useState<Error | undefined>();
  const [isPolling, setIsPolling] = useState(options?.enabled ?? true);
  const intervalRef = useRef<NodeJS.Timeout>();

  const poll = useCallback(async () => {
    try {
      const result = await fetcher();
      setData(result);
      setError(undefined);
      options?.onSuccess?.(result);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      options?.onError?.(error);
    }
  }, [fetcher, options]);

  useEffect(() => {
    if (!isPolling) return;

    poll(); // Initial fetch
    intervalRef.current = setInterval(poll, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPolling, interval, poll]);

  const start = useCallback(() => setIsPolling(true), []);
  const stop = useCallback(() => setIsPolling(false), []);

  return { data, error, isPolling, start, stop };
}
