/**
 * Enterprise Design Patterns
 * 
 * Reusable design patterns for:
 * - Singleton
 * - Factory
 * - Builder
 * - Observer
 * - Command
 * - Strategy
 * - Repository
 */

// ============================================================================
// SINGLETON PATTERN
// ============================================================================

export function createSingleton<T>(factory: () => T): () => T {
  let instance: T | null = null;

  return () => {
    if (instance === null) {
      instance = factory();
    }
    return instance;
  };
}

export class Singleton<T> {
  private instance: T | null = null;
  private factory: () => T;

  constructor(factory: () => T) {
    this.factory = factory;
  }

  getInstance(): T {
    if (this.instance === null) {
      this.instance = this.factory();
    }
    return this.instance;
  }

  reset(): void {
    this.instance = null;
  }
}

// ============================================================================
// FACTORY PATTERN
// ============================================================================

export interface Factory<T, C = void> {
  create(config?: C): T;
}

export class SimpleFactory<T, C = void> implements Factory<T, C> {
  private creator: (config?: C) => T;

  constructor(creator: (config?: C) => T) {
    this.creator = creator;
  }

  create(config?: C): T {
    return this.creator(config);
  }
}

export class RegistryFactory<T, K extends string = string> {
  private registry: Map<K, () => T> = new Map();

  register(key: K, creator: () => T): void {
    this.registry.set(key, creator);
  }

  create(key: K): T {
    const creator = this.registry.get(key);
    if (!creator) {
      throw new Error(`No creator registered for key: ${key}`);
    }
    return creator();
  }

  has(key: K): boolean {
    return this.registry.has(key);
  }

  keys(): K[] {
    return Array.from(this.registry.keys());
  }
}

// ============================================================================
// BUILDER PATTERN
// ============================================================================

export interface Builder<T> {
  build(): T;
  reset(): this;
}

export class FluentBuilder<T extends Record<string, unknown>> implements Builder<T> {
  protected data: Partial<T> = {};

  set<K extends keyof T>(key: K, value: T[K]): this {
    this.data[key] = value;
    return this;
  }

  with(partial: Partial<T>): this {
    Object.assign(this.data, partial);
    return this;
  }

  build(): T {
    return this.data as T;
  }

  reset(): this {
    this.data = {};
    return this;
  }
}

export class ValidatedBuilder<T extends Record<string, unknown>> extends FluentBuilder<T> {
  private validators: Map<keyof T, (value: unknown) => boolean> = new Map();
  private requiredFields: Set<keyof T> = new Set();

  require(...fields: Array<keyof T>): this {
    fields.forEach(f => this.requiredFields.add(f));
    return this;
  }

  validate<K extends keyof T>(field: K, validator: (value: T[K]) => boolean): this {
    this.validators.set(field, validator as (value: unknown) => boolean);
    return this;
  }

  build(): T {
    // Check required fields
    for (const field of this.requiredFields) {
      if (this.data[field] === undefined) {
        throw new Error(`Required field missing: ${String(field)}`);
      }
    }

    // Run validators
    for (const [field, validator] of this.validators) {
      const value = this.data[field];
      if (value !== undefined && !validator(value)) {
        throw new Error(`Validation failed for field: ${String(field)}`);
      }
    }

    return this.data as T;
  }
}

// ============================================================================
// OBSERVER PATTERN
// ============================================================================

export type Observer<T> = (data: T) => void;

export interface Subject<T> {
  subscribe(observer: Observer<T>): () => void;
  notify(data: T): void;
}

export class EventEmitter<T> implements Subject<T> {
  private observers: Set<Observer<T>> = new Set();

  subscribe(observer: Observer<T>): () => void {
    this.observers.add(observer);
    return () => this.observers.delete(observer);
  }

  notify(data: T): void {
    this.observers.forEach(observer => {
      try {
        observer(data);
      } catch (error) {
        console.error('Observer error:', error);
      }
    });
  }

  clear(): void {
    this.observers.clear();
  }

  get subscriberCount(): number {
    return this.observers.size;
  }
}

export class TypedEventEmitter<Events extends Record<string, unknown>> {
  private emitters: Map<keyof Events, EventEmitter<unknown>> = new Map();

  on<K extends keyof Events>(event: K, handler: Observer<Events[K]>): () => void {
    if (!this.emitters.has(event)) {
      this.emitters.set(event, new EventEmitter());
    }
    return this.emitters.get(event)!.subscribe(handler as Observer<unknown>);
  }

  emit<K extends keyof Events>(event: K, data: Events[K]): void {
    this.emitters.get(event)?.notify(data);
  }

  off<K extends keyof Events>(event: K): void {
    this.emitters.get(event)?.clear();
    this.emitters.delete(event);
  }

  clear(): void {
    this.emitters.forEach(emitter => emitter.clear());
    this.emitters.clear();
  }
}

// ============================================================================
// COMMAND PATTERN
// ============================================================================

export interface Command<T = void> {
  execute(): T | Promise<T>;
  undo?(): void | Promise<void>;
}

export class CommandQueue {
  private commands: Command[] = [];
  private history: Command[] = [];
  private maxHistory: number;

  constructor(maxHistory: number = 100) {
    this.maxHistory = maxHistory;
  }

  add(command: Command): void {
    this.commands.push(command);
  }

  async execute(): Promise<void> {
    while (this.commands.length > 0) {
      const command = this.commands.shift()!;
      await command.execute();
      
      if (command.undo) {
        this.history.push(command);
        if (this.history.length > this.maxHistory) {
          this.history.shift();
        }
      }
    }
  }

  async undo(): Promise<void> {
    const command = this.history.pop();
    if (command?.undo) {
      await command.undo();
    }
  }

  async undoAll(): Promise<void> {
    while (this.history.length > 0) {
      await this.undo();
    }
  }

  clear(): void {
    this.commands = [];
  }

  clearHistory(): void {
    this.history = [];
  }

  get pendingCount(): number {
    return this.commands.length;
  }

  get historyCount(): number {
    return this.history.length;
  }
}

// ============================================================================
// STRATEGY PATTERN
// ============================================================================

export interface Strategy<TInput, TOutput> {
  execute(input: TInput): TOutput;
}

export class StrategyContext<TInput, TOutput> {
  private strategy: Strategy<TInput, TOutput>;

  constructor(strategy: Strategy<TInput, TOutput>) {
    this.strategy = strategy;
  }

  setStrategy(strategy: Strategy<TInput, TOutput>): void {
    this.strategy = strategy;
  }

  execute(input: TInput): TOutput {
    return this.strategy.execute(input);
  }
}

export class StrategyRegistry<TInput, TOutput, K extends string = string> {
  private strategies: Map<K, Strategy<TInput, TOutput>> = new Map();
  private defaultKey?: K;

  register(key: K, strategy: Strategy<TInput, TOutput>): void {
    this.strategies.set(key, strategy);
  }

  setDefault(key: K): void {
    if (!this.strategies.has(key)) {
      throw new Error(`Strategy not found: ${key}`);
    }
    this.defaultKey = key;
  }

  execute(input: TInput, key?: K): TOutput {
    const strategyKey = key ?? this.defaultKey;
    if (!strategyKey) {
      throw new Error('No strategy specified and no default set');
    }

    const strategy = this.strategies.get(strategyKey);
    if (!strategy) {
      throw new Error(`Strategy not found: ${strategyKey}`);
    }

    return strategy.execute(input);
  }

  has(key: K): boolean {
    return this.strategies.has(key);
  }

  keys(): K[] {
    return Array.from(this.strategies.keys());
  }
}

// ============================================================================
// REPOSITORY PATTERN
// ============================================================================

export interface Repository<T, ID = string> {
  findById(id: ID): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(entity: Omit<T, 'id'>): Promise<T>;
  update(id: ID, entity: Partial<T>): Promise<T>;
  delete(id: ID): Promise<void>;
}

export interface QueryableRepository<T, ID = string> extends Repository<T, ID> {
  findBy(criteria: Partial<T>): Promise<T[]>;
  findOne(criteria: Partial<T>): Promise<T | null>;
  count(criteria?: Partial<T>): Promise<number>;
  exists(id: ID): Promise<boolean>;
}

export class InMemoryRepository<T extends { id: string }> implements QueryableRepository<T> {
  protected items: Map<string, T> = new Map();

  async findById(id: string): Promise<T | null> {
    return this.items.get(id) ?? null;
  }

  async findAll(): Promise<T[]> {
    return Array.from(this.items.values());
  }

  async findBy(criteria: Partial<T>): Promise<T[]> {
    return Array.from(this.items.values()).filter(item =>
      Object.entries(criteria).every(([key, value]) =>
        item[key as keyof T] === value
      )
    );
  }

  async findOne(criteria: Partial<T>): Promise<T | null> {
    const results = await this.findBy(criteria);
    return results[0] ?? null;
  }

  async create(entity: Omit<T, 'id'>): Promise<T> {
    const id = crypto.randomUUID();
    const item = { ...entity, id } as T;
    this.items.set(id, item);
    return item;
  }

  async update(id: string, entity: Partial<T>): Promise<T> {
    const existing = this.items.get(id);
    if (!existing) {
      throw new Error(`Entity not found: ${id}`);
    }
    const updated = { ...existing, ...entity };
    this.items.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }

  async count(criteria?: Partial<T>): Promise<number> {
    if (!criteria) {
      return this.items.size;
    }
    const results = await this.findBy(criteria);
    return results.length;
  }

  async exists(id: string): Promise<boolean> {
    return this.items.has(id);
  }

  clear(): void {
    this.items.clear();
  }
}

// ============================================================================
// STATE MACHINE PATTERN
// ============================================================================

export interface StateMachineConfig<S extends string, E extends string> {
  initial: S;
  states: {
    [state in S]: {
      on?: {
        [event in E]?: S;
      };
      onEnter?: () => void;
      onExit?: () => void;
    };
  };
}

export class StateMachine<S extends string, E extends string> {
  private currentState: S;
  private config: StateMachineConfig<S, E>;
  private listeners: Set<(state: S) => void> = new Set();

  constructor(config: StateMachineConfig<S, E>) {
    this.config = config;
    this.currentState = config.initial;
    this.config.states[this.currentState].onEnter?.();
  }

  get state(): S {
    return this.currentState;
  }

  can(event: E): boolean {
    const stateConfig = this.config.states[this.currentState];
    return stateConfig.on?.[event] !== undefined;
  }

  send(event: E): S {
    const stateConfig = this.config.states[this.currentState];
    const nextState = stateConfig.on?.[event];

    if (!nextState) {
      throw new Error(`Invalid transition: ${this.currentState} + ${event}`);
    }

    // Exit current state
    stateConfig.onExit?.();

    // Transition
    this.currentState = nextState;

    // Enter new state
    this.config.states[nextState].onEnter?.();

    // Notify listeners
    this.listeners.forEach(listener => listener(nextState));

    return nextState;
  }

  subscribe(listener: (state: S) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  reset(): void {
    this.config.states[this.currentState].onExit?.();
    this.currentState = this.config.initial;
    this.config.states[this.currentState].onEnter?.();
    this.listeners.forEach(listener => listener(this.currentState));
  }
}

// ============================================================================
// CHAIN OF RESPONSIBILITY PATTERN
// ============================================================================

export interface Handler<T> {
  setNext(handler: Handler<T>): Handler<T>;
  handle(request: T): T | null;
}

export abstract class AbstractHandler<T> implements Handler<T> {
  private nextHandler: Handler<T> | null = null;

  setNext(handler: Handler<T>): Handler<T> {
    this.nextHandler = handler;
    return handler;
  }

  handle(request: T): T | null {
    if (this.nextHandler) {
      return this.nextHandler.handle(request);
    }
    return null;
  }
}

export class HandlerChain<T> {
  private handlers: Handler<T>[] = [];

  add(handler: Handler<T>): this {
    if (this.handlers.length > 0) {
      this.handlers[this.handlers.length - 1].setNext(handler);
    }
    this.handlers.push(handler);
    return this;
  }

  handle(request: T): T | null {
    if (this.handlers.length === 0) {
      return null;
    }
    return this.handlers[0].handle(request);
  }

  clear(): void {
    this.handlers = [];
  }
}

// ============================================================================
// DECORATOR PATTERN
// ============================================================================

export type Decorator<T> = (target: T) => T;

export function compose<T>(...decorators: Decorator<T>[]): Decorator<T> {
  return (target: T) => decorators.reduceRight((acc, decorator) => decorator(acc), target);
}

export function withLogging<T extends (...args: unknown[]) => unknown>(
  fn: T,
  name?: string
): T {
  return ((...args: Parameters<T>) => {
    const fnName = name || fn.name || 'anonymous';
    console.log(`[${fnName}] Called with:`, args);
    const result = fn(...args);
    console.log(`[${fnName}] Returned:`, result);
    return result;
  }) as T;
}

export function withTiming<T extends (...args: unknown[]) => unknown>(
  fn: T,
  name?: string
): T {
  return ((...args: Parameters<T>) => {
    const fnName = name || fn.name || 'anonymous';
    const start = performance.now();
    const result = fn(...args);
    const duration = performance.now() - start;
    console.log(`[${fnName}] Duration: ${duration.toFixed(2)}ms`);
    return result;
  }) as T;
}

export function withRetry<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  maxRetries: number = 3,
  delay: number = 1000
): T {
  return (async (...args: Parameters<T>) => {
    let lastError: Error | undefined;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn(...args);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt)));
        }
      }
    }
    
    throw lastError;
  }) as T;
}
