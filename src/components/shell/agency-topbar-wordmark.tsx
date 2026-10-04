import Link from "next/link";

export function AgencyTopbarWordmark() {
  return (
    <Link href="/" className="agency-topbar-wordmark">
      <span className="agency-topbar-wordmark__text">shtepit</span>
      <span className="agency-topbar-wordmark__tld">.com</span>
    </Link>
  );
}
