export type CrmActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  clientId?: string;
};

export const initialCrmActionState: CrmActionState = { status: "idle" };
