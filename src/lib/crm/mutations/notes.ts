import "server-only";

import { eq } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import { canUpdateClient } from "@/lib/crm/authorization";
import type { OrgContext } from "@/lib/authz/guards";
import { clients, notes } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

async function clientForNote(organizationId: string, clientId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        id: clients.id,
        assignedAgentId: clients.assignedAgentId,
      })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);
    return row ?? null;
  });
}

export async function addNote(
  context: OrgContext,
  clientId: string,
  body: string,
): Promise<{ id: string }> {
  const client = await clientForNote(context.organization.id, clientId);
  if (!client) throw new NotFoundError("Client not found.");
  if (!canUpdateClient(context.role, context.user.id, client)) {
    throw new ForbiddenError("You cannot add notes to this client.");
  }

  return withOrgContext(context.organization.id, async (tx) => {
    const [row] = await tx
      .insert(notes)
      .values({
        organizationId: context.organization.id,
        clientId,
        body,
        authorUserId: context.user.id,
      })
      .returning({ id: notes.id });

    await logClientActivity(tx, {
      organizationId: context.organization.id,
      clientId,
      type: "note_added",
      summary: "Note added",
      actorUserId: context.user.id,
    });

    return { id: row!.id };
  });
}

export async function updateNote(
  context: OrgContext,
  noteId: string,
  body: string,
  pinned?: boolean,
): Promise<void> {
  await withOrgContext(context.organization.id, async (tx) => {
    const [note] = await tx.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!note) throw new NotFoundError("Note not found.");

    const [client] = await tx
      .select({ assignedAgentId: clients.assignedAgentId })
      .from(clients)
      .where(eq(clients.id, note.clientId))
      .limit(1);

    if (!client || !canUpdateClient(context.role, context.user.id, client)) {
      throw new ForbiddenError("You cannot edit this note.");
    }

    await tx
      .update(notes)
      .set({
        body,
        ...(pinned !== undefined ? { pinned } : {}),
      })
      .where(eq(notes.id, noteId));
  });
}

export async function deleteNote(context: OrgContext, noteId: string): Promise<void> {
  await withOrgContext(context.organization.id, async (tx) => {
    const [note] = await tx.select().from(notes).where(eq(notes.id, noteId)).limit(1);
    if (!note) throw new NotFoundError("Note not found.");

    const [client] = await tx
      .select({ assignedAgentId: clients.assignedAgentId })
      .from(clients)
      .where(eq(clients.id, note.clientId))
      .limit(1);

    if (!client || !canUpdateClient(context.role, context.user.id, client)) {
      throw new ForbiddenError("You cannot delete this note.");
    }

    await tx.delete(notes).where(eq(notes.id, noteId));
  });
}
