/**
 * Enterprise Validation Hooks
 * 
 * React hooks for form validation and data integrity.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { ZodSchema, ZodError } from 'zod';
import { ValidationResult, ValidationErrors, validate } from './validators';
import { RuleEvaluationResult, rulesEngine, RuleCategory } from './rules';

// ============================================================================
// TYPES
// ============================================================================

export interface UseValidationOptions<T> {
  schema: ZodSchema<T>;
  validateOnChange?: boolean;
  validateOnBlur?: boolean;
  debounceMs?: number;
}

export interface UseValidationReturn<T> {
  data: Partial<T>;
  errors: ValidationErrors;
  isValid: boolean;
  isDirty: boolean;
  isTouched: Record<string, boolean>;
  setValue: (field: keyof T, value: unknown) => void;
  setValues: (values: Partial<T>) => void;
  setError: (field: string, message: string) => void;
  clearError: (field: string) => void;
  clearErrors: () => void;
  validate: () => ValidationResult<T>;
  validateField: (field: keyof T) => string[];
  reset: (values?: Partial<T>) => void;
  touch: (field: keyof T) => void;
  touchAll: () => void;
}

export interface UseBusinessRulesOptions {
  categories?: RuleCategory[];
  autoEvaluate?: boolean;
  debounceMs?: number;
}

export interface UseBusinessRulesReturn {
  result: RuleEvaluationResult | null;
  isEvaluating: boolean;
  evaluate: () => void;
  hasErrors: boolean;
  hasWarnings: boolean;
  errorCount: number;
  warningCount: number;
}

// ============================================================================
// USE VALIDATION HOOK
// ============================================================================

export function useValidation<T extends object>(
  options: UseValidationOptions<T>
): UseValidationReturn<T> {
  const { schema, validateOnChange = true, validateOnBlur = true, debounceMs = 300 } = options;

  const [data, setData] = useState<Partial<T>>({});
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isTouched, setIsTouched] = useState<Record<string, boolean>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);

  const isValid = useMemo(() => Object.keys(errors).length === 0, [errors]);

  const validateAll = useCallback((): ValidationResult<T> => {
    const result = validate(schema, data);
    setErrors(result.errors || {});
    return result;
  }, [schema, data]);

  const validateField = useCallback(
    (field: keyof T): string[] => {
      try {
        // Create a partial schema for just this field
        const fieldValue = data[field];
        const fieldSchema = (schema as any).shape?.[field];
        
        if (fieldSchema) {
          fieldSchema.parse(fieldValue);
          
          // Clear error for this field
          setErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[field as string];
            return newErrors;
          });
          
          return [];
        }
      } catch (error) {
        if (error instanceof ZodError) {
          const fieldErrors = error.errors.map(e => e.message);
          
          setErrors(prev => ({
            ...prev,
            [field as string]: fieldErrors,
          }));
          
          return fieldErrors;
        }
      }
      return [];
    },
    [schema, data]
  );

  const setValue = useCallback(
    (field: keyof T, value: unknown) => {
      setData(prev => ({ ...prev, [field]: value }));
      setIsDirty(true);

      if (validateOnChange) {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
        }
        
        const timer = setTimeout(() => {
          validateField(field);
        }, debounceMs);
        
        setDebounceTimer(timer);
      }
    },
    [validateOnChange, validateField, debounceMs, debounceTimer]
  );

  const setValues = useCallback((values: Partial<T>) => {
    setData(prev => ({ ...prev, ...values }));
    setIsDirty(true);
  }, []);

  const setError = useCallback((field: string, message: string) => {
    setErrors(prev => ({
      ...prev,
      [field]: [...(prev[field] || []), message],
    }));
  }, []);

  const clearError = useCallback((field: string) => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  }, []);

  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  const reset = useCallback((values?: Partial<T>) => {
    setData(values || {});
    setErrors({});
    setIsTouched({});
    setIsDirty(false);
  }, []);

  const touch = useCallback((field: keyof T) => {
    setIsTouched(prev => ({ ...prev, [field as string]: true }));
    
    if (validateOnBlur) {
      validateField(field);
    }
  }, [validateOnBlur, validateField]);

  const touchAll = useCallback(() => {
    const allTouched: Record<string, boolean> = {};
    Object.keys(data).forEach(key => {
      allTouched[key] = true;
    });
    setIsTouched(allTouched);
  }, [data]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [debounceTimer]);

  return {
    data,
    errors,
    isValid,
    isDirty,
    isTouched,
    setValue,
    setValues,
    setError,
    clearError,
    clearErrors,
    validate: validateAll,
    validateField,
    reset,
    touch,
    touchAll,
  };
}

// ============================================================================
// USE BUSINESS RULES HOOK
// ============================================================================

export function useBusinessRules<T>(
  data: T,
  options: UseBusinessRulesOptions = {}
): UseBusinessRulesReturn {
  const { categories, autoEvaluate = true, debounceMs = 500 } = options;

  const [result, setResult] = useState<RuleEvaluationResult | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);

  const evaluate = useCallback(() => {
    setIsEvaluating(true);
    const evaluationResult = rulesEngine.evaluate(data, undefined, categories);
    setResult(evaluationResult);
    setIsEvaluating(false);
  }, [data, categories]);

  // Auto-evaluate with debounce
  useEffect(() => {
    if (!autoEvaluate) return;

    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(() => {
      evaluate();
    }, debounceMs);

    setDebounceTimer(timer);

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [data, autoEvaluate, debounceMs]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasErrors = result ? result.violations.length > 0 : false;
  const hasWarnings = result ? result.warnings.length > 0 : false;
  const errorCount = result ? result.violations.length : 0;
  const warningCount = result ? result.warnings.length : 0;

  return {
    result,
    isEvaluating,
    evaluate,
    hasErrors,
    hasWarnings,
    errorCount,
    warningCount,
  };
}

// ============================================================================
// USE FORM HOOK (COMBINED)
// ============================================================================

export interface UseFormOptions<T> extends UseValidationOptions<T> {
  initialValues?: Partial<T>;
  onSubmit?: (data: T) => void | Promise<void>;
  businessRules?: UseBusinessRulesOptions;
}

export interface UseFormReturn<T> extends UseValidationReturn<T> {
  handleSubmit: (e?: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
  submitError: string | null;
  businessRules: UseBusinessRulesReturn;
}

export function useForm<T extends object>(
  options: UseFormOptions<T>
): UseFormReturn<T> {
  const { initialValues, onSubmit, businessRules: businessRulesOptions, ...validationOptions } = options;

  const validation = useValidation<T>(validationOptions);
  const businessRules = useBusinessRules(validation.data, businessRulesOptions);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Initialize with initial values
  useEffect(() => {
    if (initialValues) {
      validation.setValues(initialValues);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      if (e) {
        e.preventDefault();
      }

      setSubmitError(null);
      validation.touchAll();

      const result = validation.validate();
      if (!result.success) {
        return;
      }

      // Check business rules
      if (businessRules.hasErrors) {
        setSubmitError('Please fix all validation errors before submitting');
        return;
      }

      if (onSubmit) {
        setIsSubmitting(true);
        try {
          await onSubmit(result.data!);
        } catch (error) {
          setSubmitError(error instanceof Error ? error.message : 'Submission failed');
        } finally {
          setIsSubmitting(false);
        }
      }
    },
    [validation, businessRules.hasErrors, onSubmit]
  );

  return {
    ...validation,
    handleSubmit,
    isSubmitting,
    submitError,
    businessRules,
  };
}

// ============================================================================
// USE FIELD HOOK
// ============================================================================

export interface UseFieldOptions {
  name: string;
  validate?: (value: unknown) => string | undefined;
}

export interface UseFieldReturn {
  value: unknown;
  error: string | undefined;
  touched: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  reset: () => void;
}

export function useField<T extends object>(
  form: UseValidationReturn<T>,
  options: UseFieldOptions
): UseFieldReturn {
  const { name, validate: customValidate } = options;

  const value = (form.data as Record<string, unknown>)[name];
  const errors = form.errors[name];
  const error = errors?.[0];
  const touched = form.isTouched[name] || false;

  const onChange = useCallback(
    (newValue: unknown) => {
      form.setValue(name as keyof T, newValue);
      
      if (customValidate) {
        const customError = customValidate(newValue);
        if (customError) {
          form.setError(name, customError);
        } else {
          form.clearError(name);
        }
      }
    },
    [form, name, customValidate]
  );

  const onBlur = useCallback(() => {
    form.touch(name as keyof T);
  }, [form, name]);

  const reset = useCallback(() => {
    form.setValue(name as keyof T, undefined);
    form.clearError(name);
  }, [form, name]);

  return {
    value,
    error,
    touched,
    onChange,
    onBlur,
    reset,
  };
}

// ============================================================================
// USE ASYNC VALIDATION HOOK
// ============================================================================

export interface UseAsyncValidationOptions {
  validator: (value: unknown) => Promise<string | undefined>;
  debounceMs?: number;
}

export function useAsyncValidation(
  value: unknown,
  options: UseAsyncValidationOptions
): {
  isValidating: boolean;
  error: string | undefined;
} {
  const { validator, debounceMs = 500 } = options;

  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(async () => {
      setIsValidating(true);
      try {
        const validationError = await validator(value);
        setError(validationError);
      } catch (err) {
        setError('Validation failed');
      } finally {
        setIsValidating(false);
      }
    }, debounceMs);

    setDebounceTimer(timer);

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [value, validator, debounceMs]);

  return { isValidating, error };
}
