import Link from "next/link";

const LINKS = [
  { href: "/market", label: "Market data" },
  { href: "/tools", label: "Financial tools" },
  { href: "/valuation", label: "Valuation" },
  { href: "/exclusive", label: "Exclusive" },
  { href: "/agencies", label: "Agencies" },
  { href: "/compare", label: "Compare" },
  { href: "/near", label: "Near places" },
  { href: "/guides", label: "Guides" },
  { href: "/developments", label: "New developments" },
] as const;

export function MarketplaceDiscoverNav() {
  return (
    <nav
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] font-medium text-muted-foreground"
      aria-label="Discover"
    >
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className="hover:text-brand hover:underline">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}