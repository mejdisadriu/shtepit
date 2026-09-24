"use client";

import { useState } from "react";

const COLLAPSE_LENGTH = 600;

export function ListingDescription({ description }: { description: string }) {
  const [expanded, setExpanded] = useState(false);
  const needsExpand = description.length > COLLAPSE_LENGTH;
  const visible =
    needsExpand && !expanded ? `${description.slice(0, COLLAPSE_LENGTH).trim()}…` : description;

  return (
    <section className="space-y-4">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
        Description
      </h2>
      <div className="max-w-prose space-y-4 text-[15px] leading-[1.7] text-foreground/90">
        {visible.split(/\n\n+/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      {needsExpand ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[14px] font-semibold text-brand hover:underline"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      ) : null}
    </section>
  );
}
