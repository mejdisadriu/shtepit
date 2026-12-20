import type { Metadata } from "next";
import Link from "next/link";

import { GuestListPropertyForm } from "@/components/marketplace/guest-list-property-form";
import { ShtepitWordmark } from "@/components/marketplace/shtepit-wordmark";
import { isObjectStorageConfigured } from "@/lib/config/integrations";

export const metadata: Metadata = {
  title: "Posto pronën",
  description: "Listo pronën tënde në Shtepit.com pa llogari.",
};

export const dynamic = "force-dynamic";

export default function ListPropertyPage() {
  const storageReady = isObjectStorageConfigured();

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4">
        <Link href="/" className="inline-flex w-fit">
          <ShtepitWordmark variant="header" />
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Shto pronë pa hyrë në llogari</h1>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Publiko listimin në Shtepit.com menjëherë. Nëse jep email-in, regjistrohu më vonë me të njëjtin
          adresë dhe pronat e tua shfaqen në llogarinë tënde.
        </p>
      </div>
      <GuestListPropertyForm storageReady={storageReady} />
    </div>
  );
}
