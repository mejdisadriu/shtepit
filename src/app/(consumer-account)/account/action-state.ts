import type { AccountPropertyFormValues } from "@/lib/validation/account-property";

export type AccountPropertyActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  propertyId?: string;
  /** Repopulate the form after a failed submit (text fields only). */
  values?: AccountPropertyFormValues;
};

export const initialAccountPropertyActionState: AccountPropertyActionState = { status: "idle" };
