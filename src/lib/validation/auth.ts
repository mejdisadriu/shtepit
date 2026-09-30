/**
 * Input schemas shared by client forms and server actions.
 *
 * The client copy exists to give fast feedback; the server copy is the one
 * that decides. Both come from here so they cannot disagree.
 */
import { z } from "zod";

import { ROLES } from "@/lib/authz/roles";

export const emailSchema = z
  .email("Enter a valid email address")
  .max(254)
  .transform((value) => value.trim().toLowerCase());

/**
 * Six characters minimum (product choice). Server Better Auth uses the same floor.
 */
export const passwordSchema = z
  .string()
  .min(6, "Use at least 6 characters")
  .max(128, "Use at most 128 characters");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(120),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const organizationNameSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters")
  .max(80, "Use at most 80 characters");

export const organizationSlugSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters")
  .max(48, "Use at most 48 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and single hyphens",
  )
  // Reserved because these are real top-level routes.
  .refine(
    (value) =>
      ![
        "api",
        "sign-in",
        "sign-up",
        "verify-email",
        "forgot-password",
        "reset-password",
        "organizations",
        "invitations",
      ].includes(value),
    "That name is reserved",
  );

export const createOrganizationSchema = z.object({
  name: organizationNameSchema,
  slug: organizationSlugSchema,
});

export const updateOrganizationSchema = z.object({
  name: organizationNameSchema,
});

export const roleSchema = z.enum(ROLES);

/** Flattens a Zod error into a field → first-message map for form display. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    result[key] ??= issue.message;
  }
  return result;
}

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;
