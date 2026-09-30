export type InquiryActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialInquiryActionState: InquiryActionState = { status: "idle" };

export type SavedSearchActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialSavedSearchActionState: SavedSearchActionState = { status: "idle" };
