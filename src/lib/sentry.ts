import * as Sentry from '@sentry/react';

// Initialize Sentry error monitoring
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  const environment = import.meta.env.VITE_APP_ENV || 'development';

  // Only initialize if DSN is provided
  if (!dsn) {
    console.info('Sentry DSN not configured. Error monitoring disabled.');
    return;
  }

  Sentry.init({
    dsn,
    environment,
    
    // Performance Monitoring
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        // Mask all text content for privacy
        maskAllText: true,
        // Block all media for privacy
        blockAllMedia: true,
      }),
    ],

    // Set tracesSampleRate to 1.0 to capture 100% of transactions for performance monitoring
    // Reduce in production to 0.1 (10%) to save costs
    tracesSampleRate: environment === 'production' ? 0.1 : 1.0,

    // Session Replay
    // This sets the sample rate at 10% in production, 100% in development
    replaysSessionSampleRate: environment === 'production' ? 0.1 : 1.0,
    
    // If you're not already sampling the entire session, change the sample rate to 100% 
    // when sampling sessions where errors occur
    replaysOnErrorSampleRate: 1.0,

    // Filter out sensitive data
    beforeSend(event) {
      // Don't send events in demo mode
      if (import.meta.env.VITE_ENABLE_DEMO_MODE === 'true') {
        return null;
      }

      // Scrub sensitive data from events
      if (event.request?.data) {
        const sensitiveFields = ['password', 'token', 'secret', 'key', 'account_number', 'routing_number'];
        for (const field of sensitiveFields) {
          if (event.request.data[field]) {
            event.request.data[field] = '[REDACTED]';
          }
        }
      }

      return event;
    },

    // Filter out noisy errors
    ignoreErrors: [
      // Browser extensions
      'top.GLOBALS',
      'originalCreateNotification',
      'canvas.contentDocument',
      'MyApp_RemoveAllHighlights',
      'http://tt.telewebion.com',
      'jigsaw is not defined',
      'ComboSearch is not defined',
      'http://loading.retry.widdit.com/',
      'atomicFindClose',
      
      // Facebook borance
      'fb_xd_fragment',
      
      // Chrome extensions
      /extensions\//i,
      /^chrome:\/\//i,
      
      // Network errors
      'Network request failed',
      'Failed to fetch',
      'NetworkError',
      'Load failed',
      
      // User-caused errors
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
    ],

    // Don't send events from these URLs
    denyUrls: [
      // Chrome extensions
      /extensions\//i,
      /^chrome:\/\//i,
      /^chrome-extension:\/\//i,
      
      // Firefox extensions
      /^resource:\/\//i,
      
      // Safari extensions
      /^safari-extension:\/\//i,
    ],
  });

  console.info('Sentry initialized for environment:', environment);
}

// Custom error boundary component
export const SentryErrorBoundary = Sentry.ErrorBoundary;

// Capture custom errors
export function captureError(error: Error, context?: Record<string, any>) {
  Sentry.captureException(error, {
    extra: context,
  });
}

// Capture custom messages
export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info') {
  Sentry.captureMessage(message, level);
}

// Set user context for error tracking
export function setUser(user: { id: string; email?: string; username?: string } | null) {
  if (user) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
      username: user.username,
    });
  } else {
    Sentry.setUser(null);
  }
}

// Add breadcrumb for debugging
export function addBreadcrumb(
  category: string,
  message: string,
  data?: Record<string, any>,
  level: Sentry.SeverityLevel = 'info'
) {
  Sentry.addBreadcrumb({
    category,
    message,
    data,
    level,
  });
}

// Track performance of async operations
export async function trackPerformance<T>(
  name: string,
  operation: () => Promise<T>
): Promise<T> {
  const transaction = Sentry.startInactiveSpan({
    name,
    op: 'function',
  });

  try {
    const result = await operation();
    transaction?.end();
    return result;
  } catch (error) {
    transaction?.end();
    throw error;
  }
}

// Export Sentry for direct access if needed
export { Sentry };
