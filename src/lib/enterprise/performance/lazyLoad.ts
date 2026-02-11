/**
 * Enterprise Lazy Loading Utilities
 * 
 * Advanced lazy loading with:
 * - Component lazy loading
 * - Route-based code splitting
 * - Image lazy loading
 * - Data lazy loading
 */

import React, { lazy, Suspense, ComponentType, ReactNode, useState, useEffect, useRef } from 'react';
import { logger } from '../monitoring/logger';
import { metrics } from '../monitoring/metrics';

// ============================================================================
// TYPES
// ============================================================================

export interface LazyLoadOptions {
  fallback?: ReactNode;
  errorFallback?: ReactNode;
  preload?: boolean;
  retryCount?: number;
  retryDelay?: number;
  onLoad?: () => void;
  onError?: (error: Error) => void;
}

export interface LazyImageOptions {
  placeholder?: string;
  threshold?: number;
  rootMargin?: string;
  onLoad?: () => void;
  onError?: () => void;
}

export interface LazyDataOptions<T> {
  initialData?: T;
  threshold?: number;
  rootMargin?: string;
  enabled?: boolean;
}

// ============================================================================
// COMPONENT LAZY LOADING
// ============================================================================

const componentCache = new Map<string, ComponentType<unknown>>();
const preloadPromises = new Map<string, Promise<{ default: ComponentType<unknown> }>>();

export function lazyComponent<T extends ComponentType<unknown>>(
  importFn: () => Promise<{ default: T }>,
  options: LazyLoadOptions = {}
): React.LazyExoticComponent<T> {
  const {
    retryCount = 3,
    retryDelay = 1000,
    onLoad,
    onError,
  } = options;

  const componentId = importFn.toString();

  const loadWithRetry = async (attempt = 1): Promise<{ default: T }> => {
    try {
      const startTime = performance.now();
      const module = await importFn();
      const loadTime = performance.now() - startTime;

      metrics.recordHistogram('lazy_component_load_ms', loadTime);
      logger.debug('Lazy component loaded', { componentId, loadTime, attempt });

      if (onLoad) onLoad();
      return module;
    } catch (error) {
      if (attempt < retryCount) {
        logger.warn('Lazy component load failed, retrying', { componentId, attempt });
        await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
        return loadWithRetry(attempt + 1);
      }

      logger.error('Lazy component load failed', error);
      if (onError && error instanceof Error) onError(error);
      throw error;
    }
  };

  return lazy(() => loadWithRetry());
}

export function preloadComponent(
  importFn: () => Promise<{ default: ComponentType<unknown> }>
): void {
  const componentId = importFn.toString();
  
  if (!preloadPromises.has(componentId)) {
    const promise = importFn();
    preloadPromises.set(componentId, promise);
    
    promise.then(module => {
      componentCache.set(componentId, module.default);
      logger.debug('Component preloaded', { componentId });
    }).catch(error => {
      logger.warn('Component preload failed', { componentId, error });
      preloadPromises.delete(componentId);
    });
  }
}

// ============================================================================
// LAZY LOADING WRAPPER COMPONENT
// ============================================================================

interface LazyWrapperProps {
  children: ReactNode;
  fallback?: ReactNode;
  errorFallback?: ReactNode;
}

class LazyErrorBoundary extends React.Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallback?: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('Lazy component error', error);
    metrics.increment('lazy_component_errors_total');
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="p-4 text-center text-red-500">
          Failed to load component. Please refresh the page.
        </div>
      );
    }
    return this.props.children;
  }
}

export function LazyWrapper({ children, fallback, errorFallback }: LazyWrapperProps): JSX.Element {
  const defaultFallback = (
    <div className="flex items-center justify-center p-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
    </div>
  );

  return (
    <LazyErrorBoundary fallback={errorFallback}>
      <Suspense fallback={fallback || defaultFallback}>
        {children}
      </Suspense>
    </LazyErrorBoundary>
  );
}

// ============================================================================
// IMAGE LAZY LOADING
// ============================================================================

export function useLazyImage(
  src: string,
  options: LazyImageOptions = {}
): {
  ref: React.RefObject<HTMLElement>;
  isLoaded: boolean;
  isInView: boolean;
  currentSrc: string;
} {
  const {
    placeholder = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2VlZSIvPjwvc3ZnPg==',
    threshold = 0.1,
    rootMargin = '50px',
    onLoad,
    onError,
  } = options;

  const ref = useRef<HTMLElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(placeholder);

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(ref.current);

    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  useEffect(() => {
    if (!isInView) return;

    const img = new Image();
    
    img.onload = () => {
      setCurrentSrc(src);
      setIsLoaded(true);
      if (onLoad) onLoad();
      metrics.increment('lazy_images_loaded_total');
    };

    img.onerror = () => {
      if (onError) onError();
      metrics.increment('lazy_images_failed_total');
    };

    img.src = src;
  }, [isInView, src, onLoad, onError]);

  return { ref, isLoaded, isInView, currentSrc };
}

export function LazyImage({
  src,
  alt,
  className,
  placeholder,
  ...props
}: React.ImgHTMLAttributes<HTMLImageElement> & { placeholder?: string }): JSX.Element {
  const { ref, isLoaded, currentSrc } = useLazyImage(src || '', { placeholder });

  return (
    <img
      ref={ref as React.RefObject<HTMLImageElement>}
      src={currentSrc}
      alt={alt}
      className={`${className || ''} ${isLoaded ? '' : 'blur-sm'} transition-all duration-300`}
      {...props}
    />
  );
}

// ============================================================================
// DATA LAZY LOADING
// ============================================================================

export function useLazyData<T>(
  fetcher: () => Promise<T>,
  options: LazyDataOptions<T> = {}
): {
  ref: React.RefObject<HTMLElement>;
  data: T | undefined;
  isLoading: boolean;
  error: Error | null;
  isInView: boolean;
} {
  const {
    initialData,
    threshold = 0.1,
    rootMargin = '100px',
    enabled = true,
  } = options;

  const ref = useRef<HTMLElement>(null);
  const [data, setData] = useState<T | undefined>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isInView, setIsInView] = useState(false);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!ref.current || !enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setIsInView(true);
            observer.disconnect();
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(ref.current);

    return () => observer.disconnect();
  }, [threshold, rootMargin, enabled]);

  useEffect(() => {
    if (!isInView || fetchedRef.current || !enabled) return;

    fetchedRef.current = true;
    setIsLoading(true);

    fetcher()
      .then(result => {
        setData(result);
        setError(null);
      })
      .catch(err => {
        setError(err instanceof Error ? err : new Error('Failed to fetch'));
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isInView, fetcher, enabled]);

  return { ref, data, isLoading, error, isInView };
}

// ============================================================================
// INTERSECTION OBSERVER HOOK
// ============================================================================

export function useInView(
  options: {
    threshold?: number;
    rootMargin?: string;
    triggerOnce?: boolean;
  } = {}
): {
  ref: React.RefObject<HTMLElement>;
  isInView: boolean;
} {
  const { threshold = 0, rootMargin = '0px', triggerOnce = false } = options;
  const ref = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          const inView = entry.isIntersecting;
          setIsInView(inView);
          
          if (inView && triggerOnce) {
            observer.disconnect();
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(ref.current);

    return () => observer.disconnect();
  }, [threshold, rootMargin, triggerOnce]);

  return { ref, isInView };
}

// ============================================================================
// ROUTE PRELOADING
// ============================================================================

const routePreloadMap = new Map<string, () => Promise<unknown>>();

export function registerRoutePreload(
  path: string,
  importFn: () => Promise<unknown>
): void {
  routePreloadMap.set(path, importFn);
}

export function preloadRoute(path: string): void {
  const importFn = routePreloadMap.get(path);
  if (importFn) {
    importFn().catch(error => {
      logger.warn('Route preload failed', { path, error });
    });
  }
}

export function preloadAdjacentRoutes(currentPath: string): void {
  const paths = Array.from(routePreloadMap.keys());
  const currentIndex = paths.indexOf(currentPath);

  if (currentIndex > 0) {
    preloadRoute(paths[currentIndex - 1]);
  }
  if (currentIndex < paths.length - 1) {
    preloadRoute(paths[currentIndex + 1]);
  }
}

// ============================================================================
// LINK PRELOADING
// ============================================================================

export function useLinkPreload(): {
  onMouseEnter: (path: string) => void;
  onFocus: (path: string) => void;
} {
  const preloadedPaths = useRef(new Set<string>());

  const preload = (path: string) => {
    if (preloadedPaths.current.has(path)) return;
    preloadedPaths.current.add(path);
    preloadRoute(path);
  };

  return {
    onMouseEnter: preload,
    onFocus: preload,
  };
}

// ============================================================================
// CHUNK LOADING STATUS
// ============================================================================

export function useChunkLoadingStatus(): {
  isLoading: boolean;
  loadedChunks: number;
  failedChunks: number;
} {
  const [status, setStatus] = useState({
    isLoading: false,
    loadedChunks: 0,
    failedChunks: 0,
  });

  useEffect(() => {
    const handleChunkLoad = () => {
      setStatus(prev => ({
        ...prev,
        loadedChunks: prev.loadedChunks + 1,
        isLoading: false,
      }));
    };

    const handleChunkError = () => {
      setStatus(prev => ({
        ...prev,
        failedChunks: prev.failedChunks + 1,
        isLoading: false,
      }));
    };

    window.addEventListener('load', handleChunkLoad);
    window.addEventListener('error', handleChunkError);

    return () => {
      window.removeEventListener('load', handleChunkLoad);
      window.removeEventListener('error', handleChunkError);
    };
  }, []);

  return status;
}
