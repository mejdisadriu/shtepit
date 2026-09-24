"use client";

import { useCallback, useState } from "react";
import { Link2, Share2 } from "lucide-react";

export function ListingShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const share = useCallback(async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* user cancelled or unsupported */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }, [title]);

  return (
    <button
      type="button"
      onClick={() => void share()}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-border-strong hover:text-foreground"
    >
      {copied ? (
        <>
          <Link2 className="size-4" aria-hidden />
          Link copied
        </>
      ) : (
        <>
          <Share2 className="size-4" aria-hidden />
          Share
        </>
      )}
    </button>
  );
}
