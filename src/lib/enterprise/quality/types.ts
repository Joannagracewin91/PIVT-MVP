/**
 * Enterprise Type Utilities
 * 
 * Advanced TypeScript utilities for:
 * - Type manipulation
 * - Branded types
 * - Utility types
 * - Type-safe operations
 */

// ============================================================================
// BRANDED TYPES
// ============================================================================

declare const __brand: unique symbol;
type Brand<T, B> = T & { [__brand]: B };

export type DealId = Brand<string, 'DealId'>;
export type StakeholderId = Brand<string, 'StakeholderId'>;
export type WaterfallId = Brand<string, 'WaterfallId'>;
export type DocumentId = Brand<string, 'DocumentId'>;
export type PaymentId = Brand<string, 'PaymentId'>;
export type UserId = Brand<string, 'UserId'>;
export type OrganizationId = Brand<string, 'OrganizationId'>;

export type Money = Brand<number, 'Money'>;
export type Percentage = Brand<number, 'Percentage'>;
export type Shares = Brand<number, 'Shares'>;

export type Email = Brand<string, 'Email'>;
export type TaxId = Brand<string, 'TaxId'>;
export type PhoneNumber = Brand<string, 'PhoneNumber'>;

export type ISODateString = Brand<string, 'ISODateString'>;
export type UUID = Brand<string, 'UUID'>;

// Brand constructors
export function asDealId(id: string): DealId {
  return id as DealId;
}

export function asStakeholderId(id: string): StakeholderId {
  return id as StakeholderId;
}

export function asWaterfallId(id: string): WaterfallId {
  return id as WaterfallId;
}

export function asMoney(amount: number): Money {
  return amount as Money;
}

export function asPercentage(value: number): Percentage {
  if (value < 0 || value > 100) {
    throw new Error(`Percentage must be between 0 and 100, got ${value}`);
  }
  return value as Percentage;
}

export function asEmail(email: string): Email {
  if (!email.includes('@')) {
    throw new Error(`Invalid email: ${email}`);
  }
  return email as Email;
}

export function asISODate(date: string | Date): ISODateString {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString() as ISODateString;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P];
};

export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object ? DeepReadonly<T[P]> : T[P];
};

export type Mutable<T> = {
  -readonly [P in keyof T]: T[P];
};

export type DeepMutable<T> = {
  -readonly [P in keyof T]: T[P] extends object ? DeepMutable<T[P]> : T[P];
};

export type Nullable<T> = T | null;

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredKeys<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

export type NonNullableKeys<T, K extends keyof T> = Omit<T, K> & {
  [P in K]: NonNullable<T[P]>;
};

export type PickByType<T, U> = {
  [P in keyof T as T[P] extends U ? P : never]: T[P];
};

export type OmitByType<T, U> = {
  [P in keyof T as T[P] extends U ? never : P]: T[P];
};

export type ValueOf<T> = T[keyof T];

export type KeysOfType<T, U> = {
  [K in keyof T]: T[K] extends U ? K : never;
}[keyof T];

export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

// ============================================================================
// FUNCTION TYPES
// ============================================================================

export type AsyncFunction<T extends unknown[], R> = (...args: T) => Promise<R>;

export type SyncFunction<T extends unknown[], R> = (...args: T) => R;

export type AnyFunction = (...args: unknown[]) => unknown;

export type Parameters<T extends AnyFunction> = T extends (...args: infer P) => unknown ? P : never;

export type ReturnType<T extends AnyFunction> = T extends (...args: unknown[]) => infer R ? R : never;

export type Awaited<T> = T extends Promise<infer U> ? U : T;

export type PromiseOrValue<T> = T | Promise<T>;

// ============================================================================
// OBJECT TYPES
// ============================================================================

export type Entries<T> = {
  [K in keyof T]: [K, T[K]];
}[keyof T][];

export type FromEntries<T extends [string, unknown][]> = {
  [K in T[number][0]]: Extract<T[number], [K, unknown]>[1];
};

export type Merge<T, U> = Omit<T, keyof U> & U;

export type Override<T, U extends Partial<T>> = Omit<T, keyof U> & U;

export type UnionToIntersection<U> = (
  U extends unknown ? (k: U) => void : never
) extends (k: infer I) => void
  ? I
  : never;

// ============================================================================
// ARRAY TYPES
// ============================================================================

export type ArrayElement<T> = T extends readonly (infer E)[] ? E : never;

export type Tuple<T, N extends number> = N extends N
  ? number extends N
    ? T[]
    : _TupleOf<T, N, []>
  : never;

type _TupleOf<T, N extends number, R extends unknown[]> = R['length'] extends N
  ? R
  : _TupleOf<T, N, [T, ...R]>;

export type NonEmptyArray<T> = [T, ...T[]];

export type Head<T extends unknown[]> = T extends [infer H, ...unknown[]] ? H : never;

export type Tail<T extends unknown[]> = T extends [unknown, ...infer R] ? R : never;

export type Last<T extends unknown[]> = T extends [...unknown[], infer L] ? L : never;

// ============================================================================
// STRING TYPES
// ============================================================================

export type CamelCase<S extends string> = S extends `${infer P1}_${infer P2}${infer P3}`
  ? `${Lowercase<P1>}${Uppercase<P2>}${CamelCase<P3>}`
  : Lowercase<S>;

export type PascalCase<S extends string> = S extends `${infer P1}_${infer P2}${infer P3}`
  ? `${Capitalize<Lowercase<P1>>}${Uppercase<P2>}${PascalCase<P3>}`
  : Capitalize<Lowercase<S>>;

export type SnakeCase<S extends string> = S extends `${infer T}${infer U}`
  ? `${T extends Capitalize<T> ? '_' : ''}${Lowercase<T>}${SnakeCase<U>}`
  : S;

export type KebabCase<S extends string> = S extends `${infer T}${infer U}`
  ? `${T extends Capitalize<T> ? '-' : ''}${Lowercase<T>}${KebabCase<U>}`
  : S;

// ============================================================================
// RESULT TYPES
// ============================================================================

export type Result<T, E = Error> = Success<T> | Failure<E>;

export interface Success<T> {
  readonly success: true;
  readonly value: T;
}

export interface Failure<E> {
  readonly success: false;
  readonly error: E;
}

export function success<T>(value: T): Success<T> {
  return { success: true, value };
}

export function failure<E>(error: E): Failure<E> {
  return { success: false, error };
}

export function isSuccess<T, E>(result: Result<T, E>): result is Success<T> {
  return result.success;
}

export function isFailure<T, E>(result: Result<T, E>): result is Failure<E> {
  return !result.success;
}

export function unwrap<T, E>(result: Result<T, E>): T {
  if (isSuccess(result)) {
    return result.value;
  }
  throw result.error;
}

export function unwrapOr<T, E>(result: Result<T, E>, defaultValue: T): T {
  return isSuccess(result) ? result.value : defaultValue;
}

// ============================================================================
// OPTION TYPES
// ============================================================================

export type Option<T> = Some<T> | None;

export interface Some<T> {
  readonly isSome: true;
  readonly value: T;
}

export interface None {
  readonly isSome: false;
}

export function some<T>(value: T): Some<T> {
  return { isSome: true, value };
}

export function none(): None {
  return { isSome: false };
}

export function isSome<T>(option: Option<T>): option is Some<T> {
  return option.isSome;
}

export function isNone<T>(option: Option<T>): option is None {
  return !option.isSome;
}

export function fromNullable<T>(value: T | null | undefined): Option<T> {
  return value != null ? some(value) : none();
}

export function toNullable<T>(option: Option<T>): T | null {
  return isSome(option) ? option.value : null;
}

// ============================================================================
// DOMAIN TYPES
// ============================================================================

export type DealStatus = 'draft' | 'active' | 'closing' | 'closed' | 'archived';
export type DealType = 'acquisition' | 'merger' | 'recapitalization' | 'exit';

export type StakeholderType = 'individual' | 'entity' | 'trust' | 'fund';
export type KYCStatus = 'pending' | 'in_progress' | 'verified' | 'failed';
export type VestingStatus = 'fully_vested' | 'partially_vested' | 'unvested';
export type BankAccountStatus = 'not_added' | 'pending' | 'verified';

export type WaterfallStatus = 'draft' | 'active' | 'archived';
export type WaterfallTierType = 'liquidation_preference' | 'participation' | 'common' | 'carve_out';

export type DocumentType = 'cap_table' | 'agreement' | 'amendment' | 'certificate' | 'other';
export type DocumentStatus = 'uploading' | 'processing' | 'processed' | 'failed';

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type PaymentMethod = 'wire' | 'ach' | 'check';

export type UserRole = 'admin' | 'manager' | 'analyst' | 'viewer';
export type UserStatus = 'active' | 'inactive' | 'pending';

// ============================================================================
// API TYPES
// ============================================================================

export interface ApiResponse<T> {
  data: T;
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  [key: string]: string | undefined;
}

// ============================================================================
// EVENT TYPES
// ============================================================================

export type EventHandler<T = void> = (event: T) => void;

export type AsyncEventHandler<T = void> = (event: T) => Promise<void>;

export interface Subscription {
  unsubscribe: () => void;
}

export interface Observable<T> {
  subscribe: (handler: EventHandler<T>) => Subscription;
}
