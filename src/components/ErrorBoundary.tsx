/**
 * PIVT Error Boundary
 * Catches React errors and provides recovery UI
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { logError } from '@/lib/reliability';
import * as Sentry from '@sentry/react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    
    // Log the error
    logError(error, {
      componentStack: errorInfo.componentStack,
      url: window.location.href,
    });
    
    // Report to Sentry
    Sentry.captureException(error, {
      extra: {
        componentStack: errorInfo.componentStack,
      },
    });
    
    // Call optional error handler
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleGoHome = (): void => {
    window.location.href = '/';
  };

  handleReportBug = (): void => {
    const { error, errorInfo } = this.state;
    const body = encodeURIComponent(
      `## Error Report\n\n` +
      `**Error:** ${error?.message}\n\n` +
      `**URL:** ${window.location.href}\n\n` +
      `**Stack:**\n\`\`\`\n${error?.stack}\n\`\`\`\n\n` +
      `**Component Stack:**\n\`\`\`\n${errorInfo?.componentStack}\n\`\`\``
    );
    window.open(`mailto:support@pivt.io?subject=Bug Report&body=${body}`);
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-zinc-900 rounded-2xl border border-zinc-800 p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            
            <h1 className="text-2xl font-bold text-zinc-100 mb-2">
              Something went wrong
            </h1>
            
            <p className="text-zinc-400 mb-6">
              We encountered an unexpected error. This has been logged and our team will look into it.
            </p>
            
            {this.state.error && (
              <div className="mb-6 p-4 rounded-lg bg-zinc-800 text-left">
                <div className="text-xs text-zinc-500 mb-1">Error Details</div>
                <div className="font-mono text-sm text-red-400 break-all">
                  {this.state.error.message}
                </div>
              </div>
            )}
            
            <div className="flex flex-col gap-3">
              <button
                onClick={this.handleRetry}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              
              <button
                onClick={this.handleGoHome}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                <Home className="w-4 h-4" />
                Go to Dashboard
              </button>
              
              <button
                onClick={this.handleReportBug}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <Bug className="w-4 h-4" />
                Report Bug
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// HOC for wrapping components with error boundary
export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  fallback?: ReactNode
): React.FC<P> {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary fallback={fallback}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
}

/**
 * Suspense Fallback Component
 * 
 * A proper loading state for lazy-loaded components
 */
export const SuspenseFallback: React.FC<{ message?: string }> = ({ 
  message = 'Loading...' 
}) => (
  <div className="min-h-screen bg-[#0a0a0b] flex items-center justify-center">
    <div className="text-center">
      {/* Animated Logo */}
      <div className="relative w-16 h-16 mx-auto mb-6">
        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 animate-pulse" />
        <div className="absolute inset-1 rounded-xl bg-[#0a0a0b] flex items-center justify-center">
          <span className="text-2xl font-bold text-white">P</span>
        </div>
      </div>
      
      {/* Loading Spinner */}
      <div className="flex items-center justify-center gap-3 mb-4">
        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-gray-400 text-sm">{message}</span>
      </div>
      
      {/* Progress Bar */}
      <div className="w-48 h-1 bg-[#2a2a2b] rounded-full overflow-hidden mx-auto">
        <div className="h-full bg-gradient-to-r from-blue-500 to-purple-600 w-1/3 animate-pulse" />
      </div>
    </div>
  </div>
);

/**
 * Section Error Fallback
 * 
 * A smaller error fallback for individual sections
 */
export const SectionErrorFallback: React.FC<{ 
  onRetry?: () => void;
  message?: string;
}> = ({ 
  onRetry,
  message = 'Failed to load this section' 
}) => (
  <div className="flex flex-col items-center justify-center p-8 text-center">
    <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-4">
      <AlertTriangle className="w-6 h-6 text-red-500" />
    </div>
    <p className="text-gray-400 mb-4">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#2a2a2b] hover:bg-[#3a3a3b] text-sm text-white transition-colors"
      >
        <RefreshCw className="w-3 h-3" />
        Retry
      </button>
    )}
  </div>
);

export default ErrorBoundary;
