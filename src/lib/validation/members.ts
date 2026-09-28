import { z } from "zod";

import { ROLES } from "@/lib/authz/roles";
import { emailSchema } from "@/lib/validation/auth";

export const memberRoleSchema = z.enum(ROLES);

export const inviteMemberSchema = z.object({
  email: emailSchema,
  role: memberRoleSchema,
});
