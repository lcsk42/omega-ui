import type {
  FieldErrors,
  FieldValues,
  Resolver,
  SubmitHandler,
  UseFormProps,
} from 'react-hook-form';
import type { z } from 'zod';

/**
 * Minimal zod resolver for react-hook-form (avoids adding @hookform/resolvers).
 */
export function zodResolver<TSchema extends z.ZodType<FieldValues>>(
  schema: TSchema,
): Resolver<z.infer<TSchema>> {
  return async values => {
    const result = schema.safeParse(values);
    if (result.success) {
      return { values: result.data, errors: {} };
    }
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.');
      if (!errors[path]) {
        errors[path] = { type: issue.code, message: issue.message };
      }
    }
    return {
      values: {},
      errors: errors as unknown as FieldErrors<z.infer<TSchema>>,
    };
  };
}

export type FormOptions<T extends FieldValues> = UseFormProps<T> & {
  schema: z.ZodType<T>;
};

export type FormSubmitHandler<T extends FieldValues> = SubmitHandler<T>;
