"use server";

import { revalidatePath } from "next/cache";

import {
  cancelOrganizationInvitation,
  inviteOrganizationMember,
  removeOrganizationMember,
  updateOrganizationMemberRole,
} from "@/lib/organizations/members";
import { requireOrg } from "@/lib/authz/guards";
import { isAppError } from "@/lib/errors";
import { inviteMemberSchema, memberRoleSchema } from "@/lib/validation/members";

export type MemberActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export async function inviteMemberAction(formData: FormData): Promise<MemberActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(orgSlug, "member:invite");
    const parsed = inviteMemberSchema.safeParse({
      email: formData.get("email"),
      role: formData.get("role"),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]?.toString() ?? "form";
        fieldErrors[key] ??= issue.message;
      }
      return { status: "error", fieldErrors };
    }

    await inviteOrganizationMember(context, parsed.data);
    revalidatePath(`/${orgSlug}/settings/members`);
    revalidatePath(`/${orgSlug}`);
    return {
      status: "success",
      message: `Invitation sent to ${parsed.data.email}. They can join from the email link or after signing in.`,
    };
  } catch (error) {
    return {
      status: "error",
      message: isAppError(error) ? error.userMessage : "Could not send invitation.",
    };
  }
}

export async function cancelInvitationAction(formData: FormData): Promise<MemberActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const invitationId = String(formData.get("invitationId") ?? "");
  try {
    const context = await requireOrg(orgSlug, "invitation:revoke");
    await cancelOrganizationInvitation(context, invitationId);
    revalidatePath(`/${orgSlug}/settings/members`);
    return { status: "success", message: "Invitation cancelled." };
  } catch (error) {
    return {
      status: "error",
      message: isAppError(error) ? error.userMessage : "Could not cancel invitation.",
    };
  }
}

export async function updateMemberRoleAction(formData: FormData): Promise<MemberActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(orgSlug, "member:update_role");
    const memberId = String(formData.get("memberId") ?? "");
    const targetRole = memberRoleSchema.parse(formData.get("currentRole"));
    const nextRole = memberRoleSchema.parse(formData.get("role"));

    await updateOrganizationMemberRole(context, memberId, nextRole, targetRole);
    revalidatePath(`/${orgSlug}/settings/members`);
    return { status: "success", message: "Role updated." };
  } catch (error) {
    return {
      status: "error",
      message: isAppError(error) ? error.userMessage : "Could not update role.",
    };
  }
}

export async function removeMemberAction(formData: FormData): Promise<MemberActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(orgSlug, "member:remove");
    const memberId = String(formData.get("memberId") ?? "");
    const userId = String(formData.get("userId") ?? "");
    const targetRole = memberRoleSchema.parse(formData.get("role"));

    await removeOrganizationMember(context, memberId, userId, targetRole);
    revalidatePath(`/${orgSlug}/settings/members`);
    revalidatePath(`/${orgSlug}`);
    return { status: "success", message: "Member removed." };
  } catch (error) {
    return {
      status: "error",
      message: isAppError(error) ? error.userMessage : "Could not remove member.",
    };
  }
}
