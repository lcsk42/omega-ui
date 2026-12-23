import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;

export type SearchParamValue = string | number | boolean | undefined | null;

interface UpdateOptions {
  /** Reset to page 1 when updating params (default: true). */
  resetPage?: boolean;
  /** Replace the current history entry instead of pushing a new one. */
  replace?: boolean;
}

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Sync list pagination and filters with URL search params so that page state
 * survives refresh, deep links and browser back/forward navigation.
 */
export function useListSearchParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const current = parsePositiveInt(searchParams.get('current'), DEFAULT_PAGE);
  const size = parsePositiveInt(
    searchParams.get('size'),
    DEFAULT_PAGE_SIZE,
  );

  const updateSearchParams = useCallback(
    (
      updates: Record<string, SearchParamValue>,
      options: UpdateOptions = {},
    ) => {
      setSearchParams(
        prev => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (value === undefined || value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          }
          if (options.resetPage ?? true) {
            next.delete('current');
          } else if (next.get('current') === String(DEFAULT_PAGE)) {
            next.delete('current');
          }
          if (next.get('size') === String(DEFAULT_PAGE_SIZE)) {
            next.delete('size');
          }
          return next;
        },
        { replace: options.replace ?? false },
      );
    },
    [setSearchParams],
  );

  return { searchParams, current, size, updateSearchParams };
}
