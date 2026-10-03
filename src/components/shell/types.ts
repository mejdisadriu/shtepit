import type { Role } from "@/lib/authz/roles";

export type ShellUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

export type ShellOrganization = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
};

export type ShellOrganizationOption = ShellOrganization & { role: Role };

export type ShellContext = {
  user: ShellUser;
  organization: ShellOrganization;
  organizations: ShellOrganizationOption[];
  role: Role;
  initialUnreadCount?: number;
  showShtepitListingsLink?: boolean;
};
