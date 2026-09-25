import { AppError } from "@/lib/errors";
import type { ViewingConflict } from "@/lib/viewings/conflicts";

export class ViewingConflictConfirmationRequired extends AppError {
  readonly conflicts: ViewingConflict[];

  constructor(conflicts: ViewingConflict[]) {
    const message =
      conflicts.length === 1
        ? conflicts[0]!.label
        : `${conflicts.length} scheduling conflicts detected. Confirm to proceed anyway.`;
    super("conflict", message, {
      message: "Viewing scheduling conflict requires confirmation.",
    });
    this.name = "ViewingConflictConfirmationRequired";
    this.conflicts = conflicts;
  }
}

export function isViewingConflictConfirmationRequired(
  error: unknown,
): error is ViewingConflictConfirmationRequired {
  return error instanceof ViewingConflictConfirmationRequired;
}
