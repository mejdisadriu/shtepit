export type SettingsActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  devOtp?: string;
};

export const initialSettingsActionState: SettingsActionState = { status: "idle" };
