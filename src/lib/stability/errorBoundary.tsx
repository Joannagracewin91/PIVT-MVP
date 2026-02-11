/**
 * Error Boundary & Recovery System
 * Handles errors gracefully and ensures platform stability
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
  errorCount: number;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      errorCount: 0
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorCount: 1 };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState(prev => ({
      errorInfo,
      errorCount: prev.errorCount + 1
    }));

    // Call optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Log to error tracking service
    console.error('Error caught by boundary:', error);
    console.error('Component stack:', errorInfo.componentStack);
  }

  resetError = () => {
    this.setState({
      hasError: false,
      error: undefined,
      errorInfo: undefined
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="min-h-screen bg-gradient-to-br from-red-950 to-slate-900 flex items-center justify-center p-4">
            <div className="bg-slate-800 border border-red-500 rounded-lg p-6 max-w-lg space-y-4">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-red-500" />
                <h1 className="text-xl font-bold text-white">Something went wrong</h1>
              </div>

              <div className="space-y-2">
                <p className="text-slate-300 text-sm">
                  We encountered an unexpected error. Please try recovering or contact support if the problem persists.
                </p>
                {process.env.NODE_ENV === 'development' && (
                  <div className="bg-slate-900 border border-slate-700 rounded p-3 space-y-2">
                    <p className="text-xs font-mono text-red-400">{this.state.error?.message}</p>
                    <details className="text-xs text-slate-400">
                      <summary className="cursor-pointer hover:text-slate-300">Stack trace</summary>
                      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words">
                        {this.state.errorInfo?.componentStack}
                      </pre>
                    </details>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={this.resetError}
                  className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  Try again
                </button>
                <button
                  onClick={() => window.location.href = '/'}
                  className="flex-1 px-4 py-2 border border-slate-600 text-slate-300 rounded hover:bg-slate-700 transition"
                >
                  Go home
                </button>
              </div>

              {this.state.errorCount > 2 && (
                <div className="bg-amber-900/20 border border-amber-700 rounded p-3">
                  <p className="text-xs text-amber-300">
                    Multiple errors detected ({this.state.errorCount}). Please refresh the page.
                  </p>
                </div>
              )}
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
