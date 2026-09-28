"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  cancelInvitationAction,
  inviteMemberAction,
  removeMemberAction,
  updateMemberRoleAction,
} from "@/app/(app)/[orgSlug]/settings/members/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  assignableRoles,
  outranks,
  ROLE_LABELS,
  type Role,
} from "@/lib/authz/roles";
import type { MemberRow } from "@/lib/organizations/queries";
import type { PendingInvitationRow } from "@/lib/organizations/members";
import { formatDate } from "@/lib/utils";

type MembersManagementProps = {
  orgSlug: string;
  currentUserId: string;
  currentRole: Role;
  members: MemberRow[];
  invitations: PendingInvitationRow[];
  canInvite: boolean;
  canUpdateRole: boolean;
  canRemove: boolean;
  canRevokeInvite: boolean;
};

export function MembersManagement(props: MembersManagementProps) {
  const {
    orgSlug,
    currentUserId,
    currentRole,
    members,
    invitations,
    canInvite,
    canUpdateRole,
    canRemove,
    canRevokeInvite,
  } = props;
  const router = useRouter();
  const assignable = assignableRoles(currentRole);

  return (
    <div className="space-y-6">
      {canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Add a team member</CardTitle>
          </CardHeader>
          <CardContent>
            <InviteForm orgSlug={orgSlug} assignableRoles={assignable} onDone={() => router.refresh()} />
          </CardContent>
        </Card>
      ) : null}

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Pending invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {invitations.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-[13px] font-medium">{inv.email}</p>
                    <p className="text-[12px] text-muted-foreground">
                      {ROLE_LABELS[inv.role]} · expires {formatDate(inv.expiresAt)}
                    </p>
                  </div>
                  {canRevokeInvite ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        const fd = new FormData();
                        fd.set("orgSlug", orgSlug);
                        fd.set("invitationId", inv.id);
                        const result = await cancelInvitationAction(fd);
                        if (result.status === "success") {
                          toast.success(result.message);
                          router.refresh();
                        } else toast.error(result.message);
                      }}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Manage roles & access</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {members.map((member) => {
            const isSelf = member.userId === currentUserId;
            const canEditRole =
              canUpdateRole && !isSelf && outranks(currentRole, member.role);
            const canRemoveMember =
              canRemove && !isSelf && outranks(currentRole, member.role);

            return (
              <div
                key={member.membershipId}
                className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[13px] font-medium">
                    {member.name || member.email}
                    {isSelf ? (
                      <span className="ml-1 text-[11px] text-muted-foreground">(you)</span>
                    ) : null}
                  </p>
                  <p className="text-[12px] text-muted-foreground">{member.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canEditRole ? (
                    <RoleSelect
                      memberId={member.membershipId}
                      currentRole={member.role}
                      assignable={assignable}
                      orgSlug={orgSlug}
                      onSaved={() => router.refresh()}
                    />
                  ) : (
                    <Badge tone={member.role === "owner" ? "brand" : "neutral"}>
                      {ROLE_LABELS[member.role]}
                    </Badge>
                  )}
                  {canRemoveMember ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        if (!confirm(`Remove ${member.name || member.email} from this agency?`)) {
                          return;
                        }
                        const fd = new FormData();
                        fd.set("orgSlug", orgSlug);
                        fd.set("memberId", member.membershipId);
                        fd.set("userId", member.userId);
                        fd.set("role", member.role);
                        const result = await removeMemberAction(fd);
                        if (result.status === "success") {
                          toast.success(result.message);
                          router.refresh();
                        } else toast.error(result.message);
                      }}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function InviteForm({
  orgSlug,
  assignableRoles: roles,
  onDone,
}: {
  orgSlug: string;
  assignableRoles: Role[];
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      action={async (formData) => {
        setBusy(true);
        setFieldErrors({});
        const result = await inviteMemberAction(formData);
        setBusy(false);
        if (result.status === "success") {
          toast.success(result.message);
          onDone();
        } else if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        } else toast.error(result.message);
      }}
    >
      <input type="hidden" name="orgSlug" value={orgSlug} />
      <Field label="Email" error={fieldErrors.email} className="flex-1">
        {({ id, describedBy }) => (
          <Input
            id={id}
            name="email"
            type="email"
            required
            placeholder="agent@agency.com"
            aria-describedby={describedBy}
          />
        )}
      </Field>
      <Field label="Role" error={fieldErrors.role}>
        {({ id }) => (
          <select
            id={id}
            name="role"
            defaultValue="agent"
            className="h-9 min-w-[9rem] rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Button type="submit" size="sm" disabled={busy}>
        Send invite
      </Button>
    </form>
  );
}

function RoleSelect({
  orgSlug,
  memberId,
  currentRole,
  assignable,
  onSaved,
}: {
  orgSlug: string;
  memberId: string;
  currentRole: Role;
  assignable: Role[];
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);

  return (
    <select
      disabled={busy}
      defaultValue={currentRole}
      className="h-9 rounded-[var(--radius-md)] border border-border bg-background px-2 text-[13px]"
      onChange={async (e) => {
        const role = e.target.value as Role;
        if (role === currentRole) return;
        setBusy(true);
        const fd = new FormData();
        fd.set("orgSlug", orgSlug);
        fd.set("memberId", memberId);
        fd.set("currentRole", currentRole);
        fd.set("role", role);
        const result = await updateMemberRoleAction(fd);
        setBusy(false);
        if (result.status === "success") {
          toast.success(result.message);
          onSaved();
        } else {
          toast.error(result.message);
          e.target.value = currentRole;
        }
      }}
    >
      {assignable.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}
