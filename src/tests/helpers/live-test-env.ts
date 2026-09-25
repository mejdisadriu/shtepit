import { vi } from "vitest";

import { resetEnvCache } from "@/lib/config/env";

/** Live workflow tests record WhatsApp/email to dev outbox only in development. */
export function useLiveDevOutboxEnv(): void {
  vi.stubEnv("NODE_ENV", "development");
  resetEnvCache();
}
