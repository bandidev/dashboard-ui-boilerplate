import { z } from 'zod';

/**
 * Ported verbatim from `metronic-950/vite/src/auth/forms/signin-schema.ts`.
 */
export const getSigninSchema = () => {
  return z.object({
    email: z
      .string()
      .email({ message: 'Please enter a valid email address.' })
      .min(1, { message: 'Email is required.' }),
    password: z.string().min(1, { message: 'Password is required.' }),
    rememberMe: z.boolean().optional(),
  });
};
