import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Smart HTTP polling hook optimized for Vercel serverless backends:
 * - Immediate fetch on mount, tab visibility restore, and network reconnect
 * - Sequential setTimeout chain (zero overlapping requests)
 * - Adaptive interval backoff on idle (5s -> 15s -> 25s) and reset on activity
 * - Stops automatically when isTerminal === true or enabled === false
 * - AbortController cancellation on unmount or dependency change
 * - Exponential jitter backoff on transient errors + Retry-After header support
 */
export function useSmartPolling(
  fetcher,
  {
    enabled = true,
    isTerminal = false,
    baseIntervalMs = 5000,
    maxIntervalMs = 25000,
    deps = [],
  } = {}
) {
  const [isPolling, setIsPolling] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [error, setError] = useState(null);

  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const idleCountRef = useRef(0);
  const errorCountRef = useRef(0);
  const fetcherRef = useRef(fetcher);

  fetcherRef.current = fetcher;

  const clearScheduled = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const computeNextDelay = useCallback(
    (retryAfterSec = null) => {
      if (retryAfterSec && retryAfterSec > 0) {
        return Math.min(60000, retryAfterSec * 1000);
      }
      if (errorCountRef.current > 0) {
        const exp = Math.min(45000, baseIntervalMs * 2 ** errorCountRef.current);
        const jitter = Math.floor(Math.random() * 800);
        return exp + jitter;
      }
      if (idleCountRef.current >= 4) {
        return maxIntervalMs;
      }
      if (idleCountRef.current >= 2) {
        return Math.min(maxIntervalMs, baseIntervalMs * 3);
      }
      return baseIntervalMs;
    },
    [baseIntervalMs, maxIntervalMs]
  );

  const runPoll = useCallback(
    async ({ resetBackoff = false } = {}) => {
      if (!mountedRef.current || !enabled || isTerminal) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (inFlightRef.current) return;

      if (resetBackoff) {
        idleCountRef.current = 0;
        errorCountRef.current = 0;
      }

      clearScheduled();
      const controller = new AbortController();
      abortRef.current = controller;
      inFlightRef.current = true;
      setIsPolling(true);

      let nextDelay = baseIntervalMs;

      try {
        const result = await fetcherRef.current(controller.signal);
        if (!mountedRef.current || controller.signal.aborted) return;

        errorCountRef.current = 0;
        setError(null);
        setLastSyncedAt(new Date());

        if (result && result.hasChanges) {
          idleCountRef.current = 0;
        } else {
          idleCountRef.current += 1;
        }

        if (result && result.isTerminal) {
          return;
        }
        nextDelay = computeNextDelay();
      } catch (err) {
        if (err?.name === 'AbortError' || !mountedRef.current) return;
        errorCountRef.current += 1;
        setError(err?.message || 'Sync interrupted');
        // Pause if authentication became invalid
        if (err?.status === 401 || err?.status === 403) {
          return;
        }
        nextDelay = computeNextDelay(err?.retryAfterSec || null);
      } finally {
        inFlightRef.current = false;
        if (mountedRef.current) {
          setIsPolling(false);
        }
      }

      if (mountedRef.current && enabled && !isTerminal) {
        timerRef.current = setTimeout(() => {
          runPoll();
        }, nextDelay);
      }
    },
    [baseIntervalMs, clearScheduled, computeNextDelay, enabled, isTerminal]
  );

  const triggerNow = useCallback(() => {
    runPoll({ resetBackoff: true });
  }, [runPoll]);

  useEffect(() => {
    mountedRef.current = true;

    if (!enabled || isTerminal) {
      clearScheduled();
      return () => {
        mountedRef.current = false;
        clearScheduled();
      };
    }

    runPoll({ resetBackoff: true });

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runPoll({ resetBackoff: true });
      } else {
        clearScheduled();
      }
    };

    const onOnline = () => {
      runPoll({ resetBackoff: true });
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('online', onOnline);

    return () => {
      mountedRef.current = false;
      clearScheduled();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('online', onOnline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isTerminal, ...deps]);

  return {
    isPolling,
    lastSyncedAt,
    error,
    triggerNow,
  };
}
