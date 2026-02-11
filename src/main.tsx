/**
 * PIVT Application Entry Point
 * 
 * Enterprise-grade initialization with:
 * - Proper error boundaries
 * - Loading timeout detection
 * - Graceful degradation
 * - Performance monitoring
 */

import { createRoot } from "react-dom/client";
import React from "react";
import "./index.css";
import { initSentry } from "./lib/sentry";

// Initialize Sentry error monitoring (non-blocking)
try {
  initSentry();
} catch (e) {
  console.warn('[PIVT] Sentry initialization skipped:', e);
}

import { ProductModeProvider } from "./contexts/ProductModeContext";
import { AppModeProvider } from "./contexts/AppModeContext";

// Lazy load App with error handling
const App = React.lazy(() => 
  import("./App").catch((error) => {
    console.error('[PIVT] Failed to load App:', error);
    // Return a fallback module
    return { default: () => <AppLoadError error={error} /> };
  })
);

// App load error component
const AppLoadError: React.FC<{ error: Error }> = ({ error }) => (
  <div style={{ 
    padding: '40px', 
    fontFamily: 'system-ui, sans-serif',
    backgroundColor: '#0a0a0b',
    color: '#fff',
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  }}>
    <div style={{ maxWidth: '600px', textAlign: 'center' }}>
      <div style={{ 
        width: '64px', 
        height: '64px', 
        borderRadius: '16px',
        background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 24px',
        fontSize: '32px'
      }}>
        ⚠️
      </div>
      <h1 style={{ fontSize: '24px', marginBottom: '16px' }}>Failed to Load Application</h1>
      <p style={{ color: '#888', marginBottom: '24px' }}>
        The application failed to initialize. This may be due to a network issue or a temporary problem.
      </p>
      <pre style={{ 
        backgroundColor: '#1a1a1b', 
        padding: '16px', 
        borderRadius: '8px',
        overflow: 'auto',
        color: '#f97316',
        fontSize: '12px',
        textAlign: 'left',
        marginBottom: '24px'
      }}>
        {error.message}
      </pre>
      <button
        onClick={() => window.location.reload()}
        style={{
          padding: '12px 24px',
          backgroundColor: '#3b82f6',
          color: '#fff',
          border: 'none',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: '500',
          cursor: 'pointer'
        }}
      >
        Reload Application
      </button>
    </div>
  </div>
);

// Error boundary component with retry capability
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null; retryCount: number }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null, retryCount: 0 };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("[PIVT] Application error:", error);
    console.error("[PIVT] Component stack:", errorInfo.componentStack);
  }

  handleRetry = () => {
    this.setState(prev => ({ 
      hasError: false, 
      error: null, 
      retryCount: prev.retryCount + 1 
    }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ 
          padding: '40px', 
          fontFamily: 'system-ui, sans-serif',
          backgroundColor: '#0a0a0b',
          color: '#fff',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{ maxWidth: '600px', textAlign: 'center' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px',
              fontSize: '32px'
            }}>
              ⚠️
            </div>
            <h1 style={{ fontSize: '24px', marginBottom: '16px' }}>Something Went Wrong</h1>
            <p style={{ color: '#888', marginBottom: '24px' }}>
              We encountered an unexpected error. Our team has been notified.
            </p>
            <pre style={{ 
              backgroundColor: '#1a1a1b', 
              padding: '16px', 
              borderRadius: '8px',
              overflow: 'auto',
              color: '#f97316',
              fontSize: '12px',
              textAlign: 'left',
              marginBottom: '24px',
              maxHeight: '200px'
            }}>
              {this.state.error?.message}
              {'\n\n'}
              {this.state.error?.stack}
            </pre>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={this.handleRetry}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#3b82f6',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
              <button
                onClick={() => window.location.reload()}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#2a2a2b',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Loading component with timeout detection
const Loading: React.FC = () => {
  const [showTimeout, setShowTimeout] = React.useState(false);
  const [loadTime, setLoadTime] = React.useState(0);

  React.useEffect(() => {
    const startTime = Date.now();
    
    // Update load time every second
    const interval = setInterval(() => {
      setLoadTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    // Show timeout message after 10 seconds
    const timeout = setTimeout(() => {
      setShowTimeout(true);
    }, 10000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div style={{ 
      padding: '40px', 
      fontFamily: 'system-ui, sans-serif',
      backgroundColor: '#0a0a0b',
      color: '#fff',
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{ textAlign: 'center', maxWidth: '400px' }}>
        {/* Animated Logo */}
        <div style={{ 
          position: 'relative',
          width: '64px',
          height: '64px',
          margin: '0 auto 24px'
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
            animation: 'pulse 2s ease-in-out infinite'
          }} />
          <div style={{
            position: 'absolute',
            inset: '4px',
            borderRadius: '12px',
            backgroundColor: '#0a0a0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <span style={{ fontSize: '28px', fontWeight: 'bold' }}>P</span>
          </div>
        </div>

        {/* Loading Text */}
        <h1 style={{ fontSize: '24px', marginBottom: '8px' }}>Loading PIVT</h1>
        <p style={{ color: '#888', marginBottom: '24px' }}>
          {showTimeout 
            ? 'Taking longer than expected...' 
            : 'Initializing platform...'}
        </p>

        {/* Spinner */}
        <div style={{
          width: '32px',
          height: '32px',
          border: '3px solid #2a2a2b',
          borderTopColor: '#3b82f6',
          borderRadius: '50%',
          margin: '0 auto 16px',
          animation: 'spin 1s linear infinite'
        }} />

        {/* Load Time */}
        <p style={{ color: '#555', fontSize: '12px' }}>
          {loadTime > 0 && `${loadTime}s`}
        </p>

        {/* Timeout Actions */}
        {showTimeout && (
          <div style={{ marginTop: '24px' }}>
            <p style={{ color: '#f97316', fontSize: '14px', marginBottom: '16px' }}>
              The application is taking longer than usual to load.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 20px',
                backgroundColor: '#2a2a2b',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                cursor: 'pointer'
              }}
            >
              Reload Page
            </button>
          </div>
        )}
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </div>
  );
};

// Initialize the application
const rootElement = document.getElementById("root");

if (rootElement) {
  const root = createRoot(rootElement);
  
  // Log initialization
  console.log('[PIVT] Initializing application...');
  const startTime = performance.now();

  root.render(
    <ErrorBoundary>
      <AppModeProvider>
        <ProductModeProvider>
          <React.Suspense fallback={<Loading />}>
            <App />
          </React.Suspense>
        </ProductModeProvider>
      </AppModeProvider>
    </ErrorBoundary>
  );

  // Log when React has rendered
  requestAnimationFrame(() => {
    const loadTime = performance.now() - startTime;
    console.log(`[PIVT] Initial render complete in ${loadTime.toFixed(2)}ms`);
  });
} else {
  console.error('[PIVT] Root element not found');
}
