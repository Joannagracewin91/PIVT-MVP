/**
 * Enterprise Error Boundaries
 * 
 * React error boundaries for graceful error handling in the UI.
 */

import React, { Component, ReactNode, ErrorInfo } from 'react';
import { PIVTError, isPIVTError, isOperationalError } from './types';
import { handleError, UserFriendlyError } from './handlers';

// ============================================================================
// TYPES
// ============================================================================

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((error: UserFriendlyError, reset: () => void) => ReactNode);
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  onReset?: () => void;
  context?: string;
  showDetails?: boolean;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  userError: UserFriendlyError | null;
}

// ============================================================================
// MAIN ERROR BOUNDARY
// ============================================================================

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      userError: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const userError = handleError(error, {
      component: this.props.context || 'ErrorBoundary',
      metadata: {
        componentStack: errorInfo.componentStack,
      },
    });

    this.setState({ userError });

    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      userError: null,
    });

    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.userError) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(this.state.userError, this.handleReset);
      }

      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <DefaultErrorFallback
          error={this.state.userError}
          onReset={this.handleReset}
          showDetails={this.props.showDetails}
          originalError={this.state.error}
        />
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// SPECIALIZED ERROR BOUNDARIES
// ============================================================================

/**
 * Error boundary for page-level errors
 */
export class PageErrorBoundary extends Component<
  Omit<ErrorBoundaryProps, 'fallback'>,
  ErrorBoundaryState
> {
  constructor(props: Omit<ErrorBoundaryProps, 'fallback'>) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      userError: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const userError = handleError(error, {
      component: this.props.context || 'Page',
      metadata: { componentStack: errorInfo.componentStack },
    });
    this.setState({ userError });
    this.props.onError?.(error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, userError: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.userError) {
      return (
        <PageErrorFallback
          error={this.state.userError}
          onReset={this.handleReset}
        />
      );
    }
    return this.props.children;
  }
}

/**
 * Error boundary for component-level errors (non-blocking)
 */
export class ComponentErrorBoundary extends Component<
  Omit<ErrorBoundaryProps, 'fallback'> & { componentName?: string },
  ErrorBoundaryState
> {
  constructor(props: Omit<ErrorBoundaryProps, 'fallback'> & { componentName?: string }) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      userError: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const userError = handleError(error, {
      component: this.props.componentName || this.props.context || 'Component',
      metadata: { componentStack: errorInfo.componentStack },
    });
    this.setState({ userError });
    this.props.onError?.(error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, userError: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.userError) {
      return (
        <ComponentErrorFallback
          error={this.state.userError}
          onReset={this.handleReset}
          componentName={this.props.componentName}
        />
      );
    }
    return this.props.children;
  }
}

/**
 * Error boundary for async operations
 */
export class AsyncErrorBoundary extends Component<
  ErrorBoundaryProps & { loadingFallback?: ReactNode },
  ErrorBoundaryState & { isLoading: boolean }
> {
  constructor(props: ErrorBoundaryProps & { loadingFallback?: ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      userError: null,
      isLoading: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const userError = handleError(error, {
      component: this.props.context || 'AsyncBoundary',
      metadata: { componentStack: errorInfo.componentStack },
    });
    this.setState({ userError });
    this.props.onError?.(error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, userError: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.userError) {
      if (typeof this.props.fallback === 'function') {
        return this.props.fallback(this.state.userError, this.handleReset);
      }
      return (
        <DefaultErrorFallback
          error={this.state.userError}
          onReset={this.handleReset}
        />
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// FALLBACK COMPONENTS
// ============================================================================

interface ErrorFallbackProps {
  error: UserFriendlyError;
  onReset: () => void;
  showDetails?: boolean;
  originalError?: Error | null;
}

function DefaultErrorFallback({
  error,
  onReset,
  showDetails,
  originalError,
}: ErrorFallbackProps): JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-red-50 border border-red-200 rounded-lg">
      <div className="text-red-600 mb-4">
        <svg
          className="w-12 h-12"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h2 className="text-xl font-semibold text-gray-900 mb-2">{error.title}</h2>
      <p className="text-gray-600 text-center mb-4">{error.message}</p>
      
      {error.supportCode && (
        <p className="text-sm text-gray-500 mb-4">
          Support Code: <code className="bg-gray-100 px-2 py-1 rounded">{error.supportCode}</code>
        </p>
      )}

      <div className="flex gap-2">
        {error.actions?.map((action, index) => (
          <button
            key={index}
            onClick={() => {
              if (action.action === 'retry' || action.action === 'refresh') {
                onReset();
              } else if (action.action === 'dismiss') {
                onReset();
              }
              // Handle other actions as needed
            }}
            className={`px-4 py-2 rounded-md ${
              action.action === 'retry'
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {action.label}
          </button>
        ))}
      </div>

      {showDetails && originalError && (
        <details className="mt-4 w-full">
          <summary className="cursor-pointer text-sm text-gray-500">
            Technical Details
          </summary>
          <pre className="mt-2 p-4 bg-gray-100 rounded text-xs overflow-auto">
            {originalError.stack}
          </pre>
        </details>
      )}
    </div>
  );
}

function PageErrorFallback({ error, onReset }: ErrorFallbackProps): JSX.Element {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full p-8 bg-white rounded-lg shadow-lg">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg
              className="w-16 h-16 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{error.title}</h1>
          <p className="text-gray-600 mb-6">{error.message}</p>
          
          {error.supportCode && (
            <p className="text-sm text-gray-500 mb-6">
              Reference: <code className="bg-gray-100 px-2 py-1 rounded">{error.supportCode}</code>
            </p>
          )}

          <div className="space-y-3">
            <button
              onClick={onReset}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.href = '/'}
              className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
            >
              Go to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ComponentErrorFallback({
  error,
  onReset,
  componentName,
}: ErrorFallbackProps & { componentName?: string }): JSX.Element {
  return (
    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg
            className="h-5 w-5 text-yellow-400"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-medium text-yellow-800">
            {componentName ? `Error in ${componentName}` : 'Component Error'}
          </h3>
          <p className="mt-1 text-sm text-yellow-700">{error.message}</p>
          <button
            onClick={onReset}
            className="mt-2 text-sm text-yellow-800 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// HOC FOR ERROR BOUNDARIES
// ============================================================================

export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  options?: Omit<ErrorBoundaryProps, 'children'>
): React.FC<P> {
  const displayName = WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const WithErrorBoundary: React.FC<P> = (props) => (
    <ErrorBoundary {...options} context={options?.context || displayName}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  WithErrorBoundary.displayName = `withErrorBoundary(${displayName})`;

  return WithErrorBoundary;
}

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to manually trigger error boundary
 */
export function useErrorBoundary(): {
  showBoundary: (error: Error) => void;
} {
  const [, setError] = React.useState<Error | null>(null);

  const showBoundary = React.useCallback((error: Error) => {
    setError(() => {
      throw error;
    });
  }, []);

  return { showBoundary };
}
