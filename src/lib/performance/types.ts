export type AgentPerformanceMetrics = {
  userId: string;
  propertiesRegistered: number;
  propertiesByStatus: Record<string, number>;
  clientsAdded: number;
  clientsCurrentlyAssigned: number;
  dealsClosed: number;
  commissionTotal: string;
  currencyNote: string;
};

export type TeamPerformanceRow = AgentPerformanceMetrics & {
  membershipId: string;
  name: string;
  email: string;
  role: string;
};
