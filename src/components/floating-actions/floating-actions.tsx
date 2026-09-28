"use client";

import "./floating-actions.css";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

import { useFloatingActions } from "@/components/floating-actions/floating-actions-context";
import { MarketplaceAddPropertyButton } from "@/components/marketplace/marketplace-add-property-chip";
import { MarketplaceAiFinderDialog } from "@/components/marketplace/marketplace-ai-finder";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { cn } from "@/lib/utils";

function AskAIAction({ onClick }: { onClick: () => void }) {
  const { t } = useMarketplaceLocale();

  return (
    <button
      type="button"
      className="nexa-floating-actions__ask-cta"
      aria-label={t.askAi.aria}
      onClick={onClick}
    >
      <span className="nexa-floating-actions__ask-icon" aria-hidden>
        <MessageCircle className="size-[19px]" strokeWidth={2} />
      </span>
      <span className="nexa-floating-actions__ask-label">{t.askAi.label}</span>
    </button>
  );
}

export function FloatingActions() {
  const pathname = usePathname();
  const { aiConfigured, aiOpen, openAiFinder, setAiOpen } = useFloatingActions();

  const isMarketplace = pathname.startsWith("/marketplace");

  return (
    <>
      <div
        className={cn(
          "nexa-floating-actions",
          isMarketplace && "nexa-floating-actions--marketplace",
          aiOpen && "nexa-floating-actions--hidden",
        )}
        aria-hidden={aiOpen}
      >
        <MarketplaceAddPropertyButton variant="dock" className="nexa-floating-actions__add-slot" />
        <AskAIAction onClick={openAiFinder} />
      </div>

      <MarketplaceAiFinderDialog
        open={aiOpen}
        onOpenChange={setAiOpen}
        aiConfigured={aiConfigured}
      />
    </>
  );
}
