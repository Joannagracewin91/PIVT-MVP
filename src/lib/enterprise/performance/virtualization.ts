/**
 * Enterprise Virtualization Utilities
 * 
 * High-performance rendering for:
 * - Large lists (10,000+ items)
 * - Large tables
 * - Infinite scrolling
 * - Grid layouts
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { metrics } from '../monitoring/metrics';

// ============================================================================
// TYPES
// ============================================================================

export interface VirtualListConfig {
  itemHeight: number | ((index: number) => number);
  overscan: number;
  estimatedItemHeight?: number;
  scrollThreshold?: number;
}

export interface VirtualListState {
  startIndex: number;
  endIndex: number;
  offsetTop: number;
  totalHeight: number;
  visibleItems: number;
}

export interface VirtualTableConfig {
  rowHeight: number;
  headerHeight: number;
  overscan: number;
  columnWidths?: number[];
}

export interface VirtualGridConfig {
  itemWidth: number;
  itemHeight: number;
  gap: number;
  overscan: number;
}

export interface InfiniteScrollConfig {
  pageSize: number;
  threshold: number;
  initialPage?: number;
}

// ============================================================================
// VIRTUAL LIST HOOK
// ============================================================================

export function useVirtualList<T>(
  items: T[],
  containerHeight: number,
  config: VirtualListConfig
): {
  virtualItems: Array<{ item: T; index: number; style: React.CSSProperties }>;
  totalHeight: number;
  containerProps: {
    style: React.CSSProperties;
    onScroll: (e: React.UIEvent<HTMLElement>) => void;
    ref: React.RefObject<HTMLDivElement>;
  };
  scrollToIndex: (index: number) => void;
} {
  const {
    itemHeight,
    overscan = 3,
    estimatedItemHeight = 50,
  } = config;

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const getItemHeight = useCallback(
    (index: number): number => {
      if (typeof itemHeight === 'function') {
        return itemHeight(index);
      }
      return itemHeight;
    },
    [itemHeight]
  );

  const { totalHeight, itemOffsets } = useMemo(() => {
    const offsets: number[] = [];
    let total = 0;

    for (let i = 0; i < items.length; i++) {
      offsets.push(total);
      total += getItemHeight(i);
    }

    return { totalHeight: total, itemOffsets: offsets };
  }, [items.length, getItemHeight]);

  const { startIndex, endIndex } = useMemo(() => {
    let start = 0;
    let end = 0;

    for (let i = 0; i < items.length; i++) {
      if (itemOffsets[i] + getItemHeight(i) >= scrollTop) {
        start = Math.max(0, i - overscan);
        break;
      }
    }

    for (let i = start; i < items.length; i++) {
      if (itemOffsets[i] >= scrollTop + containerHeight) {
        end = Math.min(items.length - 1, i + overscan);
        break;
      }
      end = i;
    }

    return { startIndex: start, endIndex: Math.min(end + overscan, items.length - 1) };
  }, [scrollTop, containerHeight, items.length, itemOffsets, getItemHeight, overscan]);

  const virtualItems = useMemo(() => {
    const result: Array<{ item: T; index: number; style: React.CSSProperties }> = [];

    for (let i = startIndex; i <= endIndex; i++) {
      result.push({
        item: items[i],
        index: i,
        style: {
          position: 'absolute',
          top: itemOffsets[i],
          left: 0,
          right: 0,
          height: getItemHeight(i),
        },
      });
    }

    return result;
  }, [startIndex, endIndex, items, itemOffsets, getItemHeight]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const scrollToIndex = useCallback((index: number) => {
    if (containerRef.current && itemOffsets[index] !== undefined) {
      containerRef.current.scrollTop = itemOffsets[index];
    }
  }, [itemOffsets]);

  useEffect(() => {
    metrics.setGauge('virtual_list_visible_items', endIndex - startIndex + 1);
    metrics.setGauge('virtual_list_total_items', items.length);
  }, [startIndex, endIndex, items.length]);

  return {
    virtualItems,
    totalHeight,
    containerProps: {
      ref: containerRef,
      style: {
        overflow: 'auto',
        height: containerHeight,
        position: 'relative',
      },
      onScroll: handleScroll,
    },
    scrollToIndex,
  };
}

// ============================================================================
// VIRTUAL TABLE HOOK
// ============================================================================

export function useVirtualTable<T>(
  rows: T[],
  containerHeight: number,
  config: VirtualTableConfig
): {
  virtualRows: Array<{ row: T; index: number; style: React.CSSProperties }>;
  totalHeight: number;
  headerStyle: React.CSSProperties;
  bodyStyle: React.CSSProperties;
  containerProps: {
    style: React.CSSProperties;
    onScroll: (e: React.UIEvent<HTMLElement>) => void;
    ref: React.RefObject<HTMLDivElement>;
  };
} {
  const { rowHeight, headerHeight, overscan = 5 } = config;

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const bodyHeight = containerHeight - headerHeight;
  const totalHeight = rows.length * rowHeight;

  const { startIndex, endIndex } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const visibleCount = Math.ceil(bodyHeight / rowHeight);
    const end = Math.min(rows.length - 1, start + visibleCount + overscan * 2);
    return { startIndex: start, endIndex: end };
  }, [scrollTop, rowHeight, bodyHeight, rows.length, overscan]);

  const virtualRows = useMemo(() => {
    const result: Array<{ row: T; index: number; style: React.CSSProperties }> = [];

    for (let i = startIndex; i <= endIndex; i++) {
      result.push({
        row: rows[i],
        index: i,
        style: {
          position: 'absolute',
          top: i * rowHeight,
          left: 0,
          right: 0,
          height: rowHeight,
        },
      });
    }

    return result;
  }, [startIndex, endIndex, rows, rowHeight]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    virtualRows,
    totalHeight,
    headerStyle: {
      position: 'sticky',
      top: 0,
      height: headerHeight,
      zIndex: 1,
    },
    bodyStyle: {
      position: 'relative',
      height: totalHeight,
    },
    containerProps: {
      ref: containerRef,
      style: {
        overflow: 'auto',
        height: containerHeight,
      },
      onScroll: handleScroll,
    },
  };
}

// ============================================================================
// VIRTUAL GRID HOOK
// ============================================================================

export function useVirtualGrid<T>(
  items: T[],
  containerWidth: number,
  containerHeight: number,
  config: VirtualGridConfig
): {
  virtualItems: Array<{ item: T; index: number; style: React.CSSProperties }>;
  totalHeight: number;
  containerProps: {
    style: React.CSSProperties;
    onScroll: (e: React.UIEvent<HTMLElement>) => void;
    ref: React.RefObject<HTMLDivElement>;
  };
} {
  const { itemWidth, itemHeight, gap, overscan = 2 } = config;

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const columns = Math.max(1, Math.floor((containerWidth + gap) / (itemWidth + gap)));
  const rows = Math.ceil(items.length / columns);
  const totalHeight = rows * (itemHeight + gap) - gap;

  const { startRow, endRow } = useMemo(() => {
    const start = Math.max(0, Math.floor(scrollTop / (itemHeight + gap)) - overscan);
    const visibleRows = Math.ceil(containerHeight / (itemHeight + gap));
    const end = Math.min(rows - 1, start + visibleRows + overscan * 2);
    return { startRow: start, endRow: end };
  }, [scrollTop, itemHeight, gap, containerHeight, rows, overscan]);

  const virtualItems = useMemo(() => {
    const result: Array<{ item: T; index: number; style: React.CSSProperties }> = [];

    for (let row = startRow; row <= endRow; row++) {
      for (let col = 0; col < columns; col++) {
        const index = row * columns + col;
        if (index >= items.length) break;

        result.push({
          item: items[index],
          index,
          style: {
            position: 'absolute',
            top: row * (itemHeight + gap),
            left: col * (itemWidth + gap),
            width: itemWidth,
            height: itemHeight,
          },
        });
      }
    }

    return result;
  }, [startRow, endRow, columns, items, itemWidth, itemHeight, gap]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    virtualItems,
    totalHeight,
    containerProps: {
      ref: containerRef,
      style: {
        overflow: 'auto',
        height: containerHeight,
        position: 'relative',
      },
      onScroll: handleScroll,
    },
  };
}

// ============================================================================
// INFINITE SCROLL HOOK
// ============================================================================

export function useInfiniteScroll<T>(
  fetchPage: (page: number) => Promise<T[]>,
  config: InfiniteScrollConfig
): {
  items: T[];
  isLoading: boolean;
  hasMore: boolean;
  error: Error | null;
  loadMore: () => void;
  reset: () => void;
  sentinelRef: React.RefObject<HTMLDivElement>;
} {
  const { pageSize, threshold = 200, initialPage = 0 } = config;

  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(initialPage);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    setError(null);

    try {
      const newItems = await fetchPage(page);
      
      if (newItems.length < pageSize) {
        setHasMore(false);
      }

      setItems(prev => [...prev, ...newItems]);
      setPage(prev => prev + 1);
      
      metrics.increment('infinite_scroll_pages_loaded');
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load'));
      metrics.increment('infinite_scroll_errors');
    } finally {
      setIsLoading(false);
    }
  }, [page, isLoading, hasMore, fetchPage, pageSize]);

  const reset = useCallback(() => {
    setItems([]);
    setPage(initialPage);
    setHasMore(true);
    setError(null);
  }, [initialPage]);

  useEffect(() => {
    if (!sentinelRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          loadMore();
        }
      },
      { rootMargin: `${threshold}px` }
    );

    observer.observe(sentinelRef.current);

    return () => observer.disconnect();
  }, [loadMore, hasMore, isLoading, threshold]);

  useEffect(() => {
    loadMore();
  }, []);

  return {
    items,
    isLoading,
    hasMore,
    error,
    loadMore,
    reset,
    sentinelRef,
  };
}

// ============================================================================
// WINDOWED RENDERING HOOK
// ============================================================================

export function useWindowedRendering<T>(
  items: T[],
  windowSize: number = 100
): {
  windowedItems: T[];
  currentWindow: number;
  totalWindows: number;
  nextWindow: () => void;
  prevWindow: () => void;
  goToWindow: (window: number) => void;
} {
  const [currentWindow, setCurrentWindow] = useState(0);
  const totalWindows = Math.ceil(items.length / windowSize);

  const windowedItems = useMemo(() => {
    const start = currentWindow * windowSize;
    const end = Math.min(start + windowSize, items.length);
    return items.slice(start, end);
  }, [items, currentWindow, windowSize]);

  const nextWindow = useCallback(() => {
    setCurrentWindow(prev => Math.min(prev + 1, totalWindows - 1));
  }, [totalWindows]);

  const prevWindow = useCallback(() => {
    setCurrentWindow(prev => Math.max(prev - 1, 0));
  }, []);

  const goToWindow = useCallback((window: number) => {
    setCurrentWindow(Math.max(0, Math.min(window, totalWindows - 1)));
  }, [totalWindows]);

  return {
    windowedItems,
    currentWindow,
    totalWindows,
    nextWindow,
    prevWindow,
    goToWindow,
  };
}

// ============================================================================
// BATCH RENDERING HOOK
// ============================================================================

export function useBatchRendering<T>(
  items: T[],
  batchSize: number = 50,
  delay: number = 16
): {
  renderedItems: T[];
  isComplete: boolean;
  progress: number;
} {
  const [renderedCount, setRenderedCount] = useState(batchSize);

  useEffect(() => {
    if (renderedCount >= items.length) return;

    const timer = setTimeout(() => {
      setRenderedCount(prev => Math.min(prev + batchSize, items.length));
    }, delay);

    return () => clearTimeout(timer);
  }, [renderedCount, items.length, batchSize, delay]);

  useEffect(() => {
    setRenderedCount(batchSize);
  }, [items, batchSize]);

  return {
    renderedItems: items.slice(0, renderedCount),
    isComplete: renderedCount >= items.length,
    progress: items.length > 0 ? renderedCount / items.length : 1,
  };
}
