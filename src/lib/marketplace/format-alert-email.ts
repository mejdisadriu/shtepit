import type { MatchExplanation } from "@/lib/matching/engine";

export function formatMatchExplanationPlain(explanation: MatchExplanation): string {
  const lines: string[] = [`Match score: ${explanation.score}%`];

  if (explanation.strengths.length > 0) {
    lines.push("", "Strengths:");
    for (const line of explanation.strengths) {
      lines.push(`  • ${line}`);
    }
  }

  if (explanation.mismatches.length > 0) {
    lines.push("", "Potential mismatch:");
    for (const line of explanation.mismatches) {
      lines.push(`  • ${line}`);
    }
  }

  if (explanation.unknowns.length > 0) {
    lines.push("", "Unknown:");
    for (const line of explanation.unknowns.slice(0, 6)) {
      lines.push(`  • ${line}`);
    }
  }

  return lines.join("\n");
}

export function formatMatchExplanationHtml(explanation: MatchExplanation): string {
  const sections: string[] = [`<p><strong>Match score:</strong> ${explanation.score}%</p>`];

  if (explanation.strengths.length > 0) {
    sections.push(
      "<p><strong>Strengths</strong></p><ul>" +
        explanation.strengths.map((l) => `<li>${escapeHtml(l)}</li>`).join("") +
        "</ul>",
    );
  }

  if (explanation.mismatches.length > 0) {
    sections.push(
      "<p><strong>Potential mismatch</strong></p><ul>" +
        explanation.mismatches.map((l) => `<li>${escapeHtml(l)}</li>`).join("") +
        "</ul>",
    );
  }

  if (explanation.unknowns.length > 0) {
    sections.push(
      "<p><strong>Unknown</strong></p><ul>" +
        explanation.unknowns
          .slice(0, 6)
          .map((l) => `<li>${escapeHtml(l)}</li>`)
          .join("") +
        "</ul>",
    );
  }

  return sections.join("");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
