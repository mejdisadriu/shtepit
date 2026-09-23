export type PropertyActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  propertyId?: string;
};

export const initialPropertyActionState: PropertyActionState = { status: "idle" };
