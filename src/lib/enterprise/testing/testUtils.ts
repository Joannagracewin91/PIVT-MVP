/**
 * Enterprise Test Utilities
 * 
 * Comprehensive testing helpers for:
 * - React component testing
 * - Hook testing
 * - Async testing
 * - Timer mocking
 */

import React, { ReactElement, ReactNode } from 'react';
import { render, RenderOptions, RenderResult, waitFor, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ============================================================================
// TYPES
// ============================================================================

export interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string;
  initialState?: Record<string, unknown>;
  queryClient?: QueryClient;
}

export interface TestContext {
  user: ReturnType<typeof userEvent.setup>;
  queryClient: QueryClient;
}

// ============================================================================
// PROVIDERS
// ============================================================================

function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

interface AllProvidersProps {
  children: ReactNode;
  queryClient?: QueryClient;
}

function AllProviders({ children, queryClient }: AllProvidersProps): JSX.Element {
  const client = queryClient || createTestQueryClient();

  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
}

// ============================================================================
// CUSTOM RENDER
// ============================================================================

export function customRender(
  ui: ReactElement,
  options: CustomRenderOptions = {}
): RenderResult & TestContext {
  const { route = '/', queryClient = createTestQueryClient(), ...renderOptions } = options;

  // Set initial route
  window.history.pushState({}, 'Test page', route);

  const user = userEvent.setup();

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <AllProviders queryClient={queryClient}>{children}</AllProviders>
  );

  const result = render(ui, { wrapper: Wrapper, ...renderOptions });

  return {
    ...result,
    user,
    queryClient,
  };
}

// Re-export everything from testing-library
export * from '@testing-library/react';
export { customRender as render };

// ============================================================================
// ASYNC UTILITIES
// ============================================================================

export async function waitForLoadingToFinish(): Promise<void> {
  await waitFor(() => {
    const loaders = screen.queryAllByRole('progressbar');
    const spinners = screen.queryAllByTestId('loading-spinner');
    const skeletons = screen.queryAllByTestId('skeleton');
    
    expect([...loaders, ...spinners, ...skeletons]).toHaveLength(0);
  }, { timeout: 5000 });
}

export async function waitForElementToBeRemoved(
  callback: () => HTMLElement | null
): Promise<void> {
  await waitFor(() => {
    expect(callback()).not.toBeInTheDocument();
  });
}

export function waitForNextTick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export function waitForMs(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function waitForCondition(
  condition: () => boolean,
  options: { timeout?: number; interval?: number } = {}
): Promise<void> {
  const { timeout = 5000, interval = 50 } = options;
  const startTime = Date.now();

  while (!condition()) {
    if (Date.now() - startTime > timeout) {
      throw new Error('Condition not met within timeout');
    }
    await waitForMs(interval);
  }
}

// ============================================================================
// MOCK UTILITIES
// ============================================================================

export function mockFetch(responses: Record<string, unknown>): jest.SpyInstance {
  return jest.spyOn(global, 'fetch').mockImplementation((url) => {
    const urlString = url.toString();
    
    for (const [pattern, response] of Object.entries(responses)) {
      if (urlString.includes(pattern)) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(response),
          text: () => Promise.resolve(JSON.stringify(response)),
          status: 200,
          headers: new Headers(),
        } as Response);
      }
    }

    return Promise.resolve({
      ok: false,
      status: 404,
      json: () => Promise.resolve({ error: 'Not found' }),
    } as Response);
  });
}

export function mockLocalStorage(): {
  getItem: jest.Mock;
  setItem: jest.Mock;
  removeItem: jest.Mock;
  clear: jest.Mock;
} {
  const store: Record<string, string> = {};

  const mockStorage = {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      Object.keys(store).forEach(key => delete store[key]);
    }),
  };

  Object.defineProperty(window, 'localStorage', { value: mockStorage });

  return mockStorage;
}

export function mockSessionStorage(): {
  getItem: jest.Mock;
  setItem: jest.Mock;
  removeItem: jest.Mock;
  clear: jest.Mock;
} {
  const store: Record<string, string> = {};

  const mockStorage = {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      Object.keys(store).forEach(key => delete store[key]);
    }),
  };

  Object.defineProperty(window, 'sessionStorage', { value: mockStorage });

  return mockStorage;
}

export function mockMatchMedia(matches: boolean = false): jest.Mock {
  const mock = jest.fn().mockImplementation(query => ({
    matches,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));

  Object.defineProperty(window, 'matchMedia', { value: mock });

  return mock;
}

export function mockIntersectionObserver(): jest.Mock {
  const mock = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }));

  Object.defineProperty(window, 'IntersectionObserver', { value: mock });

  return mock;
}

export function mockResizeObserver(): jest.Mock {
  const mock = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }));

  Object.defineProperty(window, 'ResizeObserver', { value: mock });

  return mock;
}

// ============================================================================
// TIMER UTILITIES
// ============================================================================

export function useFakeTimers(): void {
  jest.useFakeTimers();
}

export function useRealTimers(): void {
  jest.useRealTimers();
}

export function advanceTimersByTime(ms: number): void {
  jest.advanceTimersByTime(ms);
}

export function runAllTimers(): void {
  jest.runAllTimers();
}

export function runOnlyPendingTimers(): void {
  jest.runOnlyPendingTimers();
}

// ============================================================================
// SNAPSHOT UTILITIES
// ============================================================================

export function createSnapshot<T>(data: T): string {
  return JSON.stringify(data, null, 2);
}

export function compareSnapshots<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// ============================================================================
// ERROR UTILITIES
// ============================================================================

export function expectToThrow(fn: () => void, errorMessage?: string | RegExp): void {
  expect(fn).toThrow(errorMessage);
}

export async function expectToReject(
  promise: Promise<unknown>,
  errorMessage?: string | RegExp
): Promise<void> {
  await expect(promise).rejects.toThrow(errorMessage);
}

export function suppressConsoleError(): () => void {
  const originalError = console.error;
  console.error = jest.fn();
  
  return () => {
    console.error = originalError;
  };
}

export function suppressConsoleWarn(): () => void {
  const originalWarn = console.warn;
  console.warn = jest.fn();
  
  return () => {
    console.warn = originalWarn;
  };
}

// ============================================================================
// FORM UTILITIES
// ============================================================================

export async function fillForm(
  user: ReturnType<typeof userEvent.setup>,
  fields: Record<string, string>
): Promise<void> {
  for (const [label, value] of Object.entries(fields)) {
    const input = screen.getByLabelText(label);
    await user.clear(input);
    await user.type(input, value);
  }
}

export async function submitForm(
  user: ReturnType<typeof userEvent.setup>,
  buttonText: string = 'Submit'
): Promise<void> {
  const button = screen.getByRole('button', { name: buttonText });
  await user.click(button);
}

export async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
  optionText: string
): Promise<void> {
  const select = screen.getByLabelText(label);
  await user.selectOptions(select, optionText);
}

// ============================================================================
// ACCESSIBILITY UTILITIES
// ============================================================================

export function checkAccessibility(container: HTMLElement): void {
  // Check for basic accessibility issues
  const images = container.querySelectorAll('img');
  images.forEach(img => {
    expect(img).toHaveAttribute('alt');
  });

  const buttons = container.querySelectorAll('button');
  buttons.forEach(button => {
    const hasText = button.textContent?.trim();
    const hasAriaLabel = button.hasAttribute('aria-label');
    const hasAriaLabelledBy = button.hasAttribute('aria-labelledby');
    expect(hasText || hasAriaLabel || hasAriaLabelledBy).toBe(true);
  });

  const inputs = container.querySelectorAll('input');
  inputs.forEach(input => {
    const hasLabel = input.hasAttribute('aria-label') || 
                     input.hasAttribute('aria-labelledby') ||
                     container.querySelector(`label[for="${input.id}"]`);
    expect(hasLabel).toBeTruthy();
  });
}

// ============================================================================
// PERFORMANCE UTILITIES
// ============================================================================

export function measureRenderTime(
  renderFn: () => void
): { renderTime: number; reRenderTime: number } {
  const startRender = performance.now();
  renderFn();
  const renderTime = performance.now() - startRender;

  const startReRender = performance.now();
  renderFn();
  const reRenderTime = performance.now() - startReRender;

  return { renderTime, reRenderTime };
}

export function expectRenderTimeBelow(
  renderFn: () => void,
  maxMs: number
): void {
  const { renderTime } = measureRenderTime(renderFn);
  expect(renderTime).toBeLessThan(maxMs);
}

// ============================================================================
// DEBUG UTILITIES
// ============================================================================

export function debugElement(element: HTMLElement): void {
  console.log('Element:', element.tagName);
  console.log('Classes:', element.className);
  console.log('Attributes:', Array.from(element.attributes).map(a => `${a.name}="${a.value}"`).join(' '));
  console.log('Text:', element.textContent);
  console.log('HTML:', element.outerHTML);
}

export function debugScreen(): void {
  screen.debug();
}

export function logTestingPlaygroundURL(element?: HTMLElement): void {
  screen.logTestingPlaygroundURL(element);
}
