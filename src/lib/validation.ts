import { z } from "zod";

/**
 * Translator signature matching `useLanguage().t` from `@/i18n/LanguageContext`.
 * Allows localized validation messages without coupling schemas to React hooks.
 */
export type ValidationTranslator = (keyPath: string, defaultText?: string) => string;

const defaultTranslator: ValidationTranslator = (_keyPath, defaultText) => defaultText ?? "";

export const DEFAULT_MAX_TEXT_LENGTH = 255;
export const DEFAULT_MAX_NAME_LENGTH = 120;
export const DEFAULT_MAX_PHONE_LENGTH = 20;

const PERSON_NAME_REGEX = /^[\p{L}\p{M}\s'.-]+$/u;
const PHONE_CHAR_REGEX = /^\+?[\d\s().-]+$/;
const NORMALIZED_PHONE_REGEX = /^(?:\+?[1-9]\d{7,14}|0\d{8,10})$/;

export interface TextFieldOptions {
  min?: number;
  max?: number;
  requiredMessage?: string;
  minMessage?: string;
  maxMessage?: string;
}

export interface OptionalTextFieldOptions {
  max?: number;
  maxMessage?: string;
}

export interface NumberFieldOptions {
  max?: number;
  invalidMessage?: string;
  minMessage?: string;
  maxMessage?: string;
}

export interface IntegerCountOptions extends NumberFieldOptions {
  min?: number;
  integerMessage?: string;
}

export interface PersonNameOptions {
  min?: number;
  max?: number;
  requiredMessage?: string;
  invalidMessage?: string;
  maxMessage?: string;
}

export interface EmailFieldOptions {
  required?: boolean;
  max?: number;
  requiredMessage?: string;
  invalidMessage?: string;
  maxMessage?: string;
}

export interface PhoneFieldOptions {
  required?: boolean;
  requiredMessage?: string;
  invalidMessage?: string;
}

/**
 * Required text field: trims surrounding whitespace, enforces non-empty and `.max(255)` by default.
 */
export function requiredText(
  t: ValidationTranslator = defaultTranslator,
  options: TextFieldOptions = {}
) {
  const {
    min = 1,
    max = DEFAULT_MAX_TEXT_LENGTH,
    requiredMessage = t("validation.required", "Trường này là bắt buộc"),
    minMessage = t("validation.minLength", `Tối thiểu ${min} ký tự`),
    maxMessage = t("validation.maxLength", `Không được vượt quá ${max} ký tự`),
  } = options;

  let schema = z.string({ error: requiredMessage }).trim().min(1, requiredMessage);

  if (min > 1) {
    schema = schema.min(min, minMessage);
  }

  return schema.max(max, maxMessage);
}

/**
 * Optional text field: trims surrounding whitespace, accepts empty string or undefined,
 * and enforces `.max(255)` by default.
 */
export function optionalText(
  t: ValidationTranslator = defaultTranslator,
  options: OptionalTextFieldOptions = {}
) {
  const {
    max = DEFAULT_MAX_TEXT_LENGTH,
    maxMessage = t("validation.maxLength", `Không được vượt quá ${max} ký tự`),
  } = options;

  return z.string().trim().max(max, maxMessage).optional().or(z.literal(""));
}

/**
 * Strictly positive finite decimal number (> 0), e.g., rent price, invoice amount, area.
 * Use with `register("field", { valueAsNumber: true })` or numeric controlled inputs.
 */
export function positiveDecimal(
  t: ValidationTranslator = defaultTranslator,
  options: NumberFieldOptions = {}
) {
  const {
    max,
    invalidMessage = t("validation.invalidNumber", "Vui lòng nhập số hợp lệ"),
    minMessage = t("validation.positiveNumber", "Giá trị phải lớn hơn 0"),
    maxMessage = max !== undefined
      ? t("validation.maxNumber", `Giá trị không được vượt quá ${max}`)
      : undefined,
  } = options;

  let schema = z
    .number({ error: invalidMessage })
    .finite(invalidMessage)
    .gt(0, minMessage);

  if (max !== undefined) {
    schema = schema.max(max, maxMessage);
  }

  return schema;
}

/**
 * Non-negative finite decimal number (>= 0), e.g., discount, utility meter reading, penalty fee.
 */
export function nonNegativeDecimal(
  t: ValidationTranslator = defaultTranslator,
  options: NumberFieldOptions = {}
) {
  const {
    max,
    invalidMessage = t("validation.invalidNumber", "Vui lòng nhập số hợp lệ"),
    minMessage = t("validation.nonNegativeNumber", "Giá trị phải lớn hơn hoặc bằng 0"),
    maxMessage = max !== undefined
      ? t("validation.maxNumber", `Giá trị không được vượt quá ${max}`)
      : undefined,
  } = options;

  let schema = z
    .number({ error: invalidMessage })
    .finite(invalidMessage)
    .gte(0, minMessage);

  if (max !== undefined) {
    schema = schema.max(max, maxMessage);
  }

  return schema;
}

/**
 * Integer count field (default >= 0), e.g., room capacity, floor count, bed quantity.
 */
export function integerCount(
  t: ValidationTranslator = defaultTranslator,
  options: IntegerCountOptions = {}
) {
  const {
    min = 0,
    max,
    invalidMessage = t("validation.invalidNumber", "Vui lòng nhập số hợp lệ"),
    integerMessage = t("validation.integerOnly", "Giá trị phải là số nguyên"),
    minMessage = t("validation.minNumber", `Giá trị tối thiểu là ${min}`),
    maxMessage = max !== undefined
      ? t("validation.maxNumber", `Giá trị không được vượt quá ${max}`)
      : undefined,
  } = options;

  let schema = z
    .number({ error: invalidMessage })
    .finite(invalidMessage)
    .int(integerMessage)
    .min(min, minMessage);

  if (max !== undefined) {
    schema = schema.max(max, maxMessage);
  }

  return schema;
}

/**
 * Person full name field: supports Unicode letters (Vietnamese diacritics), spaces,
 * hyphens, apostrophes, and dots; disallows numbers and special symbols.
 */
export function personName(
  t: ValidationTranslator = defaultTranslator,
  options: PersonNameOptions = {}
) {
  const {
    min = 2,
    max = DEFAULT_MAX_NAME_LENGTH,
    requiredMessage = t("validation.required", "Trường này là bắt buộc"),
    invalidMessage = t("validation.invalidName", "Họ và tên chứa ký tự không hợp lệ"),
    maxMessage = t("validation.maxLength", `Không được vượt quá ${max} ký tự`),
  } = options;

  return z
    .string({ error: requiredMessage })
    .trim()
    .min(1, requiredMessage)
    .min(min, t("validation.minLength", `Tối thiểu ${min} ký tự`))
    .max(max, maxMessage)
    .regex(PERSON_NAME_REGEX, invalidMessage);
}

/**
 * Email address field: trims whitespace, enforces `.max(255)` by default, and validates RFC format.
 */
export function email(
  t?: ValidationTranslator,
  options?: Omit<EmailFieldOptions, "required"> & { required?: true }
): z.ZodType<string, string>;
export function email(
  t: ValidationTranslator | undefined,
  options: Omit<EmailFieldOptions, "required"> & { required: false }
): z.ZodType<string | undefined, string | undefined>;
export function email(
  t: ValidationTranslator = defaultTranslator,
  options: EmailFieldOptions = {}
): z.ZodType<string, string> | z.ZodType<string | undefined, string | undefined> {
  const {
    required = true,
    max = DEFAULT_MAX_TEXT_LENGTH,
    requiredMessage = t("validation.required", "Trường này là bắt buộc"),
    invalidMessage = t("validation.invalidEmail", "Địa chỉ email không hợp lệ"),
    maxMessage = t("validation.maxLength", `Không được vượt quá ${max} ký tự`),
  } = options;

  if (!required) {
    return z
      .string()
      .trim()
      .max(max, maxMessage)
      .refine((val) => val === "" || z.email().safeParse(val).success, {
        message: invalidMessage,
      })
      .optional()
      .or(z.literal(""));
  }

  return z
    .string({ error: requiredMessage })
    .trim()
    .min(1, requiredMessage)
    .max(max, maxMessage)
    .pipe(z.email({ error: invalidMessage }));
}

/**
 * Phone number field: validates Vietnamese mobile/landline (0xxxxxxxxx / +84xxxxxxxxx)
 * and standard international E.164 numbers after ignoring formatting separators.
 */
export function phone(
  t?: ValidationTranslator,
  options?: Omit<PhoneFieldOptions, "required"> & { required?: true }
): z.ZodType<string, string>;
export function phone(
  t: ValidationTranslator | undefined,
  options: Omit<PhoneFieldOptions, "required"> & { required: false }
): z.ZodType<string | undefined, string | undefined>;
export function phone(
  t: ValidationTranslator = defaultTranslator,
  options: PhoneFieldOptions = {}
): z.ZodType<string, string> | z.ZodType<string | undefined, string | undefined> {
  const {
    required = true,
    requiredMessage = t("validation.required", "Trường này là bắt buộc"),
    invalidMessage = t("validation.invalidPhone", "Số điện thoại không hợp lệ"),
  } = options;

  const isValidPhone = (value: string): boolean => {
    if (!PHONE_CHAR_REGEX.test(value)) {
      return false;
    }
    const normalized = value.replace(/[\s().-]/g, "");
    return NORMALIZED_PHONE_REGEX.test(normalized);
  };

  if (!required) {
    return z
      .string()
      .trim()
      .max(DEFAULT_MAX_PHONE_LENGTH, invalidMessage)
      .refine((val) => val === "" || isValidPhone(val), {
        message: invalidMessage,
      })
      .optional()
      .or(z.literal(""));
  }

  return z
    .string({ error: requiredMessage })
    .trim()
    .min(1, requiredMessage)
    .max(DEFAULT_MAX_PHONE_LENGTH, invalidMessage)
    .refine(isValidPhone, { message: invalidMessage });
}
