import { describe, expect, it } from "vitest";

import {
  isExistingAccountSignUpError,
  signUpFailureMessage,
} from "@/lib/auth/sign-up-error-message";

describe("signUpFailureMessage", () => {
  it("detects USER_ALREADY_EXISTS", () => {
    const error = { status: 422, message: "USER_ALREADY_EXISTS" };
    expect(isExistingAccountSignUpError(error)).toBe(true);
    expect(signUpFailureMessage(error)).toMatch(/already has an account/i);
  });
});
