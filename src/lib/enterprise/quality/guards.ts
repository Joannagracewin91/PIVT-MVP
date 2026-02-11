/**
 * Enterprise Type Guards
 * 
 * Runtime type checking utilities for:
 * - Primitive types
 * - Domain types
 * - Complex structures
 * - Validation
 */

// ============================================================================
// PRIMITIVE TYPE GUARDS
// ============================================================================

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && !Number.isNaN(value);
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

export function isNull(value: unknown): value is null {
  return value === null;
}

export function isUndefined(value: unknown): value is undefined {
  return value === undefined;
}

export function isNullish(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}

export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

export function isFunction(value: unknown): value is (...args: unknown[]) => unknown {
  return typeof value === 'function';
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function isDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

export function isError(value: unknown): value is Error {
  return value instanceof Error;
}

export function isPromise<T = unknown>(value: unknown): value is Promise<T> {
  return value instanceof Promise || (
    isObject(value) &&
    isFunction((value as Record<string, unknown>).then) &&
    isFunction((value as Record<string, unknown>).catch)
  );
}

// ============================================================================
// STRING TYPE GUARDS
// ============================================================================

export function isNonEmptyString(value: unknown): value is string {
  return isString(value) && value.trim().length > 0;
}

export function isEmail(value: unknown): value is string {
  if (!isString(value)) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(value);
}

export function isUUID(value: unknown): value is string {
  if (!isString(value)) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

export function isISODateString(value: unknown): value is string {
  if (!isString(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && value === date.toISOString();
}

export function isURL(value: unknown): value is string {
  if (!isString(value)) return false;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function isPhoneNumber(value: unknown): value is string {
  if (!isString(value)) return false;
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(value.replace(/[\s\-\(\)]/g, ''));
}

export function isJSON(value: unknown): value is string {
  if (!isString(value)) return false;
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// NUMBER TYPE GUARDS
// ============================================================================

export function isInteger(value: unknown): value is number {
  return isNumber(value) && Number.isInteger(value);
}

export function isPositiveNumber(value: unknown): value is number {
  return isNumber(value) && value > 0;
}

export function isNonNegativeNumber(value: unknown): value is number {
  return isNumber(value) && value >= 0;
}

export function isPercentage(value: unknown): value is number {
  return isNumber(value) && value >= 0 && value <= 100;
}

export function isInRange(value: unknown, min: number, max: number): value is number {
  return isNumber(value) && value >= min && value <= max;
}

export function isFiniteNumber(value: unknown): value is number {
  return isNumber(value) && Number.isFinite(value);
}

// ============================================================================
// ARRAY TYPE GUARDS
// ============================================================================

export function isNonEmptyArray<T>(value: unknown): value is [T, ...T[]] {
  return isArray(value) && value.length > 0;
}

export function isArrayOf<T>(
  value: unknown,
  guard: (item: unknown) => item is T
): value is T[] {
  return isArray(value) && value.every(guard);
}

export function isStringArray(value: unknown): value is string[] {
  return isArrayOf(value, isString);
}

export function isNumberArray(value: unknown): value is number[] {
  return isArrayOf(value, isNumber);
}

// ============================================================================
// OBJECT TYPE GUARDS
// ============================================================================

export function hasProperty<K extends string>(
  value: unknown,
  key: K
): value is Record<K, unknown> {
  return isObject(value) && key in value;
}

export function hasProperties<K extends string>(
  value: unknown,
  keys: K[]
): value is Record<K, unknown> {
  return isObject(value) && keys.every(key => key in value);
}

export function hasTypedProperty<K extends string, T>(
  value: unknown,
  key: K,
  guard: (v: unknown) => v is T
): value is Record<K, T> {
  return hasProperty(value, key) && guard(value[key]);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return isObject(value);
}

export function isRecordOf<T>(
  value: unknown,
  guard: (item: unknown) => item is T
): value is Record<string, T> {
  return isObject(value) && Object.values(value).every(guard);
}

// ============================================================================
// DOMAIN TYPE GUARDS
// ============================================================================

const DEAL_STATUSES = ['draft', 'active', 'closing', 'closed', 'archived'] as const;
const DEAL_TYPES = ['acquisition', 'merger', 'recapitalization', 'exit'] as const;
const STAKEHOLDER_TYPES = ['individual', 'entity', 'trust', 'fund'] as const;
const KYC_STATUSES = ['pending', 'in_progress', 'verified', 'failed'] as const;
const PAYMENT_STATUSES = ['pending', 'processing', 'completed', 'failed', 'cancelled'] as const;
const PAYMENT_METHODS = ['wire', 'ach', 'check'] as const;
const USER_ROLES = ['admin', 'manager', 'analyst', 'viewer'] as const;

export function isDealStatus(value: unknown): value is typeof DEAL_STATUSES[number] {
  return isString(value) && DEAL_STATUSES.includes(value as typeof DEAL_STATUSES[number]);
}

export function isDealType(value: unknown): value is typeof DEAL_TYPES[number] {
  return isString(value) && DEAL_TYPES.includes(value as typeof DEAL_TYPES[number]);
}

export function isStakeholderType(value: unknown): value is typeof STAKEHOLDER_TYPES[number] {
  return isString(value) && STAKEHOLDER_TYPES.includes(value as typeof STAKEHOLDER_TYPES[number]);
}

export function isKYCStatus(value: unknown): value is typeof KYC_STATUSES[number] {
  return isString(value) && KYC_STATUSES.includes(value as typeof KYC_STATUSES[number]);
}

export function isPaymentStatus(value: unknown): value is typeof PAYMENT_STATUSES[number] {
  return isString(value) && PAYMENT_STATUSES.includes(value as typeof PAYMENT_STATUSES[number]);
}

export function isPaymentMethod(value: unknown): value is typeof PAYMENT_METHODS[number] {
  return isString(value) && PAYMENT_METHODS.includes(value as typeof PAYMENT_METHODS[number]);
}

export function isUserRole(value: unknown): value is typeof USER_ROLES[number] {
  return isString(value) && USER_ROLES.includes(value as typeof USER_ROLES[number]);
}

// ============================================================================
// ENTITY TYPE GUARDS
// ============================================================================

export interface Deal {
  id: string;
  name: string;
  status: typeof DEAL_STATUSES[number];
  type: typeof DEAL_TYPES[number];
  totalConsideration: number;
  currency: string;
  closingDate: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  organizationId: string;
}

export function isDeal(value: unknown): value is Deal {
  return (
    isObject(value) &&
    hasTypedProperty(value, 'id', isString) &&
    hasTypedProperty(value, 'name', isNonEmptyString) &&
    hasTypedProperty(value, 'status', isDealStatus) &&
    hasTypedProperty(value, 'type', isDealType) &&
    hasTypedProperty(value, 'totalConsideration', isPositiveNumber) &&
    hasTypedProperty(value, 'currency', isString) &&
    hasProperty(value, 'closingDate') &&
    hasTypedProperty(value, 'createdAt', isString) &&
    hasTypedProperty(value, 'updatedAt', isString) &&
    hasTypedProperty(value, 'createdBy', isString) &&
    hasTypedProperty(value, 'organizationId', isString)
  );
}

export interface Stakeholder {
  id: string;
  dealId: string;
  name: string;
  type: typeof STAKEHOLDER_TYPES[number];
  email: string;
  ownershipPercentage: number;
  shareClass: string;
  sharesOwned: number;
  kycStatus: typeof KYC_STATUSES[number];
}

export function isStakeholder(value: unknown): value is Stakeholder {
  return (
    isObject(value) &&
    hasTypedProperty(value, 'id', isString) &&
    hasTypedProperty(value, 'dealId', isString) &&
    hasTypedProperty(value, 'name', isNonEmptyString) &&
    hasTypedProperty(value, 'type', isStakeholderType) &&
    hasTypedProperty(value, 'email', isEmail) &&
    hasTypedProperty(value, 'ownershipPercentage', isPercentage) &&
    hasTypedProperty(value, 'shareClass', isString) &&
    hasTypedProperty(value, 'sharesOwned', isNonNegativeNumber) &&
    hasTypedProperty(value, 'kycStatus', isKYCStatus)
  );
}

export interface Payment {
  id: string;
  dealId: string;
  stakeholderId: string;
  amount: number;
  currency: string;
  status: typeof PAYMENT_STATUSES[number];
  method: typeof PAYMENT_METHODS[number];
}

export function isPayment(value: unknown): value is Payment {
  return (
    isObject(value) &&
    hasTypedProperty(value, 'id', isString) &&
    hasTypedProperty(value, 'dealId', isString) &&
    hasTypedProperty(value, 'stakeholderId', isString) &&
    hasTypedProperty(value, 'amount', isPositiveNumber) &&
    hasTypedProperty(value, 'currency', isString) &&
    hasTypedProperty(value, 'status', isPaymentStatus) &&
    hasTypedProperty(value, 'method', isPaymentMethod)
  );
}

// ============================================================================
// ASSERTION FUNCTIONS
// ============================================================================

export function assertString(value: unknown, name?: string): asserts value is string {
  if (!isString(value)) {
    throw new TypeError(`${name || 'Value'} must be a string, got ${typeof value}`);
  }
}

export function assertNumber(value: unknown, name?: string): asserts value is number {
  if (!isNumber(value)) {
    throw new TypeError(`${name || 'Value'} must be a number, got ${typeof value}`);
  }
}

export function assertDefined<T>(value: T | null | undefined, name?: string): asserts value is T {
  if (!isDefined(value)) {
    throw new TypeError(`${name || 'Value'} must be defined`);
  }
}

export function assertNonEmptyString(value: unknown, name?: string): asserts value is string {
  if (!isNonEmptyString(value)) {
    throw new TypeError(`${name || 'Value'} must be a non-empty string`);
  }
}

export function assertPositiveNumber(value: unknown, name?: string): asserts value is number {
  if (!isPositiveNumber(value)) {
    throw new TypeError(`${name || 'Value'} must be a positive number`);
  }
}

export function assertArray<T>(
  value: unknown,
  guard: (item: unknown) => item is T,
  name?: string
): asserts value is T[] {
  if (!isArrayOf(value, guard)) {
    throw new TypeError(`${name || 'Value'} must be an array of the expected type`);
  }
}

export function assertDeal(value: unknown): asserts value is Deal {
  if (!isDeal(value)) {
    throw new TypeError('Value must be a valid Deal');
  }
}

export function assertStakeholder(value: unknown): asserts value is Stakeholder {
  if (!isStakeholder(value)) {
    throw new TypeError('Value must be a valid Stakeholder');
  }
}

export function assertPayment(value: unknown): asserts value is Payment {
  if (!isPayment(value)) {
    throw new TypeError('Value must be a valid Payment');
  }
}

// ============================================================================
// NARROWING UTILITIES
// ============================================================================

export function narrow<T, U extends T>(
  value: T,
  guard: (v: T) => v is U
): U | undefined {
  return guard(value) ? value : undefined;
}

export function narrowOrThrow<T, U extends T>(
  value: T,
  guard: (v: T) => v is U,
  errorMessage?: string
): U {
  if (guard(value)) {
    return value;
  }
  throw new TypeError(errorMessage || 'Value does not match expected type');
}

export function filterByType<T, U extends T>(
  array: T[],
  guard: (v: T) => v is U
): U[] {
  return array.filter(guard);
}

export function partitionByType<T, U extends T>(
  array: T[],
  guard: (v: T) => v is U
): [U[], Exclude<T, U>[]] {
  const matches: U[] = [];
  const nonMatches: Exclude<T, U>[] = [];

  for (const item of array) {
    if (guard(item)) {
      matches.push(item);
    } else {
      nonMatches.push(item as Exclude<T, U>);
    }
  }

  return [matches, nonMatches];
}
