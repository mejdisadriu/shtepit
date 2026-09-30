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

export type GuestListingActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialGuestListingActionState: GuestListingActionState = { status: "idle" };

export type GuestListingManageActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

export const initialGuestListingManageActionState: GuestListingManageActionState = {
  status: "idle",
};
