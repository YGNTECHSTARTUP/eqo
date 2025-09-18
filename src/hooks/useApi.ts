import { useState, useEffect, useCallback, useRef } from 'react';
import { ApiResponse, ApiError } from '@/lib/api/client';
import { toast } from 'sonner';

// Generic API hook types
export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => Promise<void>;
  refresh: () => Promise<void>;
  lastFetch: number | null;
}

export interface UseApiOptions {
  immediate?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: ApiError) => void;
  showToast?: boolean;
  refetchOnWindowFocus?: boolean;
  refetchInterval?: number;
  staleTime?: number; // ms - data is considered stale after this time
  cacheTime?: number; // ms - how long to keep data in cache when unmounted
}

export interface UseMutationState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  mutate: (variables?: any) => Promise<T | null>;
  reset: () => void;
}

export interface UseMutationOptions<T> {
  onSuccess?: (data: T, variables: any) => void;
  onError?: (error: ApiError, variables: any) => void;
  onSettled?: (data: T | null, error: ApiError | null, variables: any) => void;
  showToast?: boolean;
}

// Cache for storing API data
const apiCache = new Map<string, { data: any; timestamp: number; promise?: Promise<any> }>();

// Helper function to generate cache key
const getCacheKey = (fn: Function, args: any[]): string => {
  return `${fn.name}_${JSON.stringify(args)}`;
};

// Helper function to check if data is stale
const isStale = (timestamp: number, staleTime: number): boolean => {
  return Date.now() - timestamp > staleTime;
};

// Generic API data fetching hook
export function useApi<T>(
  apiFunction: (...args: any[]) => Promise<ApiResponse<T>>,
  args: any[] = [],
  options: UseApiOptions = {}
): UseApiState<T> {
  const {
    immediate = true,
    onSuccess,
    onError,
    showToast = false,
    refetchOnWindowFocus = false,
    refetchInterval,
    staleTime = 300000, // 5 minutes
    cacheTime = 600000, // 10 minutes
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(immediate);
  const [error, setError] = useState<ApiError | null>(null);
  const [lastFetch, setLastFetch] = useState<number | null>(null);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);
  const cacheKey = getCacheKey(apiFunction, args);

  const fetchData = useCallback(async (force = false): Promise<void> => {
    if (!mountedRef.current) return;

    // Check cache first
    const cached = apiCache.get(cacheKey);
    if (cached && !force && !isStale(cached.timestamp, staleTime)) {
      setData(cached.data);
      setLoading(false);
      setLastFetch(cached.timestamp);
      return;
    }

    // If there's already a request in flight, wait for it
    if (cached?.promise) {
      try {
        const result = await cached.promise;
        if (mountedRef.current) {
          setData(result);
          setLoading(false);
          setError(null);
          setLastFetch(Date.now());
        }
      } catch (err) {
        if (mountedRef.current) {
          const apiError = err as ApiError;
          setError(apiError);
          setLoading(false);
        }
      }
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const promise = apiFunction(...args);
      
      // Store the promise in cache to prevent duplicate requests
      apiCache.set(cacheKey, { 
        data: cached?.data || null, 
        timestamp: cached?.timestamp || 0,
        promise 
      });

      const response = await promise;
      
      if (mountedRef.current) {
        if (response.success && response.data) {
          setData(response.data);
          setError(null);
          setLastFetch(Date.now());
          
          // Update cache
          apiCache.set(cacheKey, { 
            data: response.data, 
            timestamp: Date.now() 
          });

          if (onSuccess) {
            onSuccess(response.data);
          }

          if (showToast && response.message) {
            toast.success(response.message);
          }
        } else {
          const error: ApiError = {
            message: response.error || 'Unknown error occurred',
            status: 0
          };
          setError(error);
          
          if (onError) {
            onError(error);
          }
        }
      }
    } catch (err) {
      if (mountedRef.current) {
        const apiError = err as ApiError;
        setError(apiError);
        
        if (onError) {
          onError(apiError);
        }
        
        if (showToast) {
          toast.error(apiError.message);
        }
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
      
      // Clear promise from cache
      const cacheEntry = apiCache.get(cacheKey);
      if (cacheEntry) {
        apiCache.set(cacheKey, { 
          data: cacheEntry.data, 
          timestamp: cacheEntry.timestamp 
        });
      }
    }
  }, [apiFunction, args, cacheKey, staleTime, onSuccess, onError, showToast]);

  const refetch = useCallback(() => fetchData(true), [fetchData]);
  const refresh = useCallback(() => fetchData(false), [fetchData]);

  // Initial fetch
  useEffect(() => {
    if (immediate) {
      fetchData();
    }
  }, [fetchData, immediate]);

  // Handle window focus refetch
  useEffect(() => {
    if (!refetchOnWindowFocus) return;

    const handleFocus = () => {
      if (lastFetch && isStale(lastFetch, staleTime)) {
        fetchData();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refetchOnWindowFocus, fetchData, lastFetch, staleTime]);

  // Handle interval refetch
  useEffect(() => {
    if (!refetchInterval) return;

    intervalRef.current = setInterval(() => {
      fetchData();
    }, refetchInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [refetchInterval, fetchData]);

  // Cleanup
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    refetch,
    refresh,
    lastFetch
  };
}

// Generic API mutation hook
export function useMutation<T>(
  apiFunction: (...args: any[]) => Promise<ApiResponse<T>>,
  options: UseMutationOptions<T> = {}
): UseMutationState<T> {
  const { onSuccess, onError, onSettled, showToast = true } = options;
  
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  
  const mountedRef = useRef(true);

  const mutate = useCallback(async (variables?: any): Promise<T | null> => {
    if (!mountedRef.current) return null;

    setLoading(true);
    setError(null);

    try {
      const response = await apiFunction(variables);
      
      if (mountedRef.current) {
        if (response.success && response.data) {
          setData(response.data);
          setError(null);

          if (onSuccess) {
            onSuccess(response.data, variables);
          }

          if (showToast && response.message) {
            toast.success(response.message);
          }

          if (onSettled) {
            onSettled(response.data, null, variables);
          }

          return response.data;
        } else {
          const error: ApiError = {
            message: response.error || 'Unknown error occurred',
            status: 0
          };
          
          setError(error);
          
          if (onError) {
            onError(error, variables);
          }

          if (onSettled) {
            onSettled(null, error, variables);
          }

          return null;
        }
      }
    } catch (err) {
      if (mountedRef.current) {
        const apiError = err as ApiError;
        setError(apiError);
        
        if (onError) {
          onError(apiError, variables);
        }

        if (showToast) {
          toast.error(apiError.message);
        }

        if (onSettled) {
          onSettled(null, apiError, variables);
        }
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }

    return null;
  }, [apiFunction, onSuccess, onError, onSettled, showToast]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    data,
    loading,
    error,
    mutate,
    reset
  };
}

// Utility hook for invalidating cache
export function useInvalidateCache() {
  return useCallback((pattern?: string) => {
    if (pattern) {
      // Invalidate specific cache keys matching pattern
      for (const [key] of apiCache) {
        if (key.includes(pattern)) {
          apiCache.delete(key);
        }
      }
    } else {
      // Clear entire cache
      apiCache.clear();
    }
  }, []);
}

// Utility hook for checking online status
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// Utility hook for debouncing API calls
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Utility hook for pagination
export interface UsePaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
}

export function usePagination(options: UsePaginationOptions = {}) {
  const { initialPage = 1, initialPageSize = 20 } = options;
  
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [total, setTotal] = useState(0);

  const totalPages = Math.ceil(total / pageSize);
  const offset = (page - 1) * pageSize;

  const goToPage = useCallback((newPage: number) => {
    setPage(Math.max(1, Math.min(newPage, totalPages)));
  }, [totalPages]);

  const nextPage = useCallback(() => {
    goToPage(page + 1);
  }, [page, goToPage]);

  const prevPage = useCallback(() => {
    goToPage(page - 1);
  }, [page, goToPage]);

  const changePageSize = useCallback((newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(1); // Reset to first page
  }, []);

  return {
    page,
    pageSize,
    total,
    totalPages,
    offset,
    setTotal,
    goToPage,
    nextPage,
    prevPage,
    changePageSize,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
}