/**
 * Enterprise Input Sanitization Module
 * 
 * Comprehensive input sanitization for:
 * - XSS prevention
 * - SQL injection prevention
 * - Path traversal prevention
 * - Content validation
 */

import DOMPurify from 'dompurify';

// ============================================================================
// TYPES
// ============================================================================

export interface SanitizationOptions {
  allowHTML?: boolean;
  allowedTags?: string[];
  allowedAttributes?: Record<string, string[]>;
  maxLength?: number;
  trimWhitespace?: boolean;
  normalizeWhitespace?: boolean;
  removeControlChars?: boolean;
}

export interface SanitizationResult<T> {
  value: T;
  wasModified: boolean;
  warnings: string[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_ALLOWED_TAGS = ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li'];
const DEFAULT_ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  a: ['href', 'title', 'target'],
};

// Characters that could be used in SQL injection
const SQL_INJECTION_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|EXEC|UNION|DECLARE)\b)/gi,
  /(--)|(\/\*)|(\*\/)/g,
  /(;|\||&)/g,
  /(\bOR\b|\bAND\b).*?=/gi,
];

// Characters that could be used in path traversal
const PATH_TRAVERSAL_PATTERNS = [
  /\.\.\//g,
  /\.\.\\/, 
  /%2e%2e%2f/gi,
  /%2e%2e\//gi,
  /\.%2e\//gi,
  /%2e\.\//gi,
];

// Control characters (except newline, tab)
const CONTROL_CHAR_PATTERN = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

// ============================================================================
// SANITIZATION FUNCTIONS
// ============================================================================

/**
 * Sanitize a string input
 */
export function sanitizeString(
  input: string,
  options: SanitizationOptions = {}
): SanitizationResult<string> {
  const warnings: string[] = [];
  let value = input;
  let wasModified = false;

  // Handle null/undefined
  if (value == null) {
    return { value: '', wasModified: true, warnings: ['Input was null/undefined'] };
  }

  // Convert to string if needed
  if (typeof value !== 'string') {
    value = String(value);
    wasModified = true;
    warnings.push('Input was converted to string');
  }

  // Trim whitespace
  if (options.trimWhitespace !== false) {
    const trimmed = value.trim();
    if (trimmed !== value) {
      value = trimmed;
      wasModified = true;
    }
  }

  // Normalize whitespace
  if (options.normalizeWhitespace) {
    const normalized = value.replace(/\s+/g, ' ');
    if (normalized !== value) {
      value = normalized;
      wasModified = true;
    }
  }

  // Remove control characters
  if (options.removeControlChars !== false) {
    const cleaned = value.replace(CONTROL_CHAR_PATTERN, '');
    if (cleaned !== value) {
      value = cleaned;
      wasModified = true;
      warnings.push('Control characters were removed');
    }
  }

  // Check for SQL injection patterns
  for (const pattern of SQL_INJECTION_PATTERNS) {
    if (pattern.test(value)) {
      warnings.push('Potential SQL injection pattern detected');
      // Don't modify, just warn - actual SQL should use parameterized queries
      break;
    }
  }

  // Sanitize HTML
  if (options.allowHTML) {
    const purifyConfig = {
      ALLOWED_TAGS: options.allowedTags || DEFAULT_ALLOWED_TAGS,
      ALLOWED_ATTR: Object.entries(options.allowedAttributes || DEFAULT_ALLOWED_ATTRIBUTES)
        .flatMap(([tag, attrs]) => attrs.map(attr => `${tag}:${attr}`)),
    };
    const sanitized = DOMPurify.sanitize(value, purifyConfig);
    if (sanitized !== value) {
      value = sanitized;
      wasModified = true;
      warnings.push('HTML was sanitized');
    }
  } else {
    // Escape HTML entities
    const escaped = escapeHTML(value);
    if (escaped !== value) {
      value = escaped;
      wasModified = true;
    }
  }

  // Enforce max length
  if (options.maxLength && value.length > options.maxLength) {
    value = value.slice(0, options.maxLength);
    wasModified = true;
    warnings.push(`Input truncated to ${options.maxLength} characters`);
  }

  return { value, wasModified, warnings };
}

/**
 * Sanitize an email address
 */
export function sanitizeEmail(input: string): SanitizationResult<string> {
  const warnings: string[] = [];
  let value = input.toLowerCase().trim();
  let wasModified = value !== input;

  // Remove any HTML
  const escaped = escapeHTML(value);
  if (escaped !== value) {
    value = escaped;
    wasModified = true;
    warnings.push('HTML entities were escaped');
  }

  // Basic email validation pattern
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(value)) {
    warnings.push('Email format may be invalid');
  }

  return { value, wasModified, warnings };
}

/**
 * Sanitize a phone number
 */
export function sanitizePhone(input: string): SanitizationResult<string> {
  const warnings: string[] = [];
  
  // Remove all non-numeric characters except + at the start
  let value = input.replace(/[^\d+]/g, '');
  if (value.includes('+') && !value.startsWith('+')) {
    value = value.replace(/\+/g, '');
  }
  
  const wasModified = value !== input;
  
  // Validate length
  const digitsOnly = value.replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    warnings.push('Phone number length may be invalid');
  }

  return { value, wasModified, warnings };
}

/**
 * Sanitize a file path
 */
export function sanitizePath(input: string): SanitizationResult<string> {
  const warnings: string[] = [];
  let value = input;
  let wasModified = false;

  // Check for path traversal attempts
  for (const pattern of PATH_TRAVERSAL_PATTERNS) {
    if (pattern.test(value)) {
      value = value.replace(pattern, '');
      wasModified = true;
      warnings.push('Path traversal attempt detected and removed');
    }
  }

  // Remove null bytes
  if (value.includes('\0')) {
    value = value.replace(/\0/g, '');
    wasModified = true;
    warnings.push('Null bytes removed');
  }

  // Normalize path separators
  value = value.replace(/\\/g, '/');
  if (value !== input.replace(/\\/g, '/')) {
    wasModified = true;
  }

  return { value, wasModified, warnings };
}

/**
 * Sanitize a URL
 */
export function sanitizeURL(input: string): SanitizationResult<string> {
  const warnings: string[] = [];
  let value = input.trim();
  let wasModified = value !== input;

  try {
    const url = new URL(value);
    
    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(url.protocol)) {
      warnings.push(`Protocol ${url.protocol} is not allowed`);
      value = '';
      wasModified = true;
    }

    // Check for javascript: in any part
    if (value.toLowerCase().includes('javascript:')) {
      warnings.push('JavaScript protocol detected');
      value = '';
      wasModified = true;
    }

    // Check for data: URLs
    if (value.toLowerCase().startsWith('data:')) {
      warnings.push('Data URLs are not allowed');
      value = '';
      wasModified = true;
    }
  } catch {
    // Not a valid URL
    warnings.push('Invalid URL format');
  }

  return { value, wasModified, warnings };
}

/**
 * Sanitize a numeric input
 */
export function sanitizeNumber(
  input: unknown,
  options?: {
    min?: number;
    max?: number;
    decimals?: number;
    allowNegative?: boolean;
  }
): SanitizationResult<number> {
  const warnings: string[] = [];
  let value: number;
  let wasModified = false;

  // Convert to number
  if (typeof input === 'string') {
    // Remove non-numeric characters except . and -
    const cleaned = input.replace(/[^\d.-]/g, '');
    value = parseFloat(cleaned);
    wasModified = cleaned !== input;
  } else if (typeof input === 'number') {
    value = input;
  } else {
    value = 0;
    wasModified = true;
    warnings.push('Input was not a valid number');
  }

  // Handle NaN
  if (isNaN(value)) {
    value = 0;
    wasModified = true;
    warnings.push('Input resulted in NaN');
  }

  // Handle negative numbers
  if (options?.allowNegative === false && value < 0) {
    value = Math.abs(value);
    wasModified = true;
    warnings.push('Negative value converted to positive');
  }

  // Apply min/max bounds
  if (options?.min !== undefined && value < options.min) {
    value = options.min;
    wasModified = true;
    warnings.push(`Value clamped to minimum ${options.min}`);
  }
  if (options?.max !== undefined && value > options.max) {
    value = options.max;
    wasModified = true;
    warnings.push(`Value clamped to maximum ${options.max}`);
  }

  // Apply decimal precision
  if (options?.decimals !== undefined) {
    const rounded = Number(value.toFixed(options.decimals));
    if (rounded !== value) {
      value = rounded;
      wasModified = true;
    }
  }

  return { value, wasModified, warnings };
}

/**
 * Sanitize an object recursively
 */
export function sanitizeObject<T extends Record<string, unknown>>(
  input: T,
  options?: {
    stringOptions?: SanitizationOptions;
    numberOptions?: Parameters<typeof sanitizeNumber>[1];
    maxDepth?: number;
  },
  depth: number = 0
): SanitizationResult<T> {
  const warnings: string[] = [];
  let wasModified = false;
  const maxDepth = options?.maxDepth ?? 10;

  if (depth > maxDepth) {
    warnings.push('Maximum depth exceeded');
    return { value: input, wasModified: false, warnings };
  }

  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    // Sanitize key
    const sanitizedKey = sanitizeString(key, { maxLength: 100 });
    if (sanitizedKey.wasModified) {
      wasModified = true;
      warnings.push(...sanitizedKey.warnings.map(w => `Key "${key}": ${w}`));
    }

    // Sanitize value based on type
    if (value === null || value === undefined) {
      result[sanitizedKey.value] = value;
    } else if (typeof value === 'string') {
      const sanitized = sanitizeString(value, options?.stringOptions);
      result[sanitizedKey.value] = sanitized.value;
      if (sanitized.wasModified) {
        wasModified = true;
        warnings.push(...sanitized.warnings.map(w => `${key}: ${w}`));
      }
    } else if (typeof value === 'number') {
      const sanitized = sanitizeNumber(value, options?.numberOptions);
      result[sanitizedKey.value] = sanitized.value;
      if (sanitized.wasModified) {
        wasModified = true;
        warnings.push(...sanitized.warnings.map(w => `${key}: ${w}`));
      }
    } else if (typeof value === 'boolean') {
      result[sanitizedKey.value] = value;
    } else if (Array.isArray(value)) {
      const sanitizedArray = value.map((item, index) => {
        if (typeof item === 'object' && item !== null) {
          const sanitized = sanitizeObject(item as Record<string, unknown>, options, depth + 1);
          if (sanitized.wasModified) {
            wasModified = true;
            warnings.push(...sanitized.warnings.map(w => `${key}[${index}]: ${w}`));
          }
          return sanitized.value;
        }
        return item;
      });
      result[sanitizedKey.value] = sanitizedArray;
    } else if (typeof value === 'object') {
      const sanitized = sanitizeObject(value as Record<string, unknown>, options, depth + 1);
      result[sanitizedKey.value] = sanitized.value;
      if (sanitized.wasModified) {
        wasModified = true;
        warnings.push(...sanitized.warnings.map(w => `${key}.${w}`));
      }
    } else {
      result[sanitizedKey.value] = value;
    }
  }

  return { value: result as T, wasModified, warnings };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Escape HTML entities
 */
export function escapeHTML(input: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
  };
  return input.replace(/[&<>"'`=/]/g, char => map[char]);
}

/**
 * Unescape HTML entities
 */
export function unescapeHTML(input: string): string {
  const map: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#x27;': "'",
    '&#x2F;': '/',
    '&#x60;': '`',
    '&#x3D;': '=',
  };
  return input.replace(/&(amp|lt|gt|quot|#x27|#x2F|#x60|#x3D);/g, match => map[match] || match);
}

/**
 * Strip all HTML tags
 */
export function stripHTML(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
}

/**
 * Check if a string contains potentially dangerous content
 */
export function containsDangerousContent(input: string): {
  dangerous: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

  // Check for SQL injection patterns
  for (const pattern of SQL_INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      reasons.push('Potential SQL injection');
      break;
    }
  }

  // Check for path traversal
  for (const pattern of PATH_TRAVERSAL_PATTERNS) {
    if (pattern.test(input)) {
      reasons.push('Potential path traversal');
      break;
    }
  }

  // Check for script tags
  if (/<script/i.test(input)) {
    reasons.push('Script tag detected');
  }

  // Check for event handlers
  if (/on\w+\s*=/i.test(input)) {
    reasons.push('Event handler detected');
  }

  // Check for javascript: protocol
  if (/javascript:/i.test(input)) {
    reasons.push('JavaScript protocol detected');
  }

  return {
    dangerous: reasons.length > 0,
    reasons,
  };
}
