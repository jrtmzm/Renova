export type TrainingModuleKey =
  | "marketing_digital"
  | "formulacion_proyectos"
  | "contabilidad";

export interface TrainingModule {
  key: TrainingModuleKey;
  title: string;
  description: string;
  completed: boolean;
  completedAt?: string;
  feedbackNote?: string;
}

export type RenovaSealStatus = "PENDING" | "READY_FOR_SEAL" | "ISSUED";

export interface RenovaSeal {
  status: RenovaSealStatus;
  code: string;
  sealHash?: string;
  txHash?: string;
  issuerPublicKey?: string;
  issuedAt?: string;
}

export interface ProposedMilestone {
  order: number;
  title: string;
  description: string;
  deliverable: string;
  dependsOn: string;
  estimatedAmountCop: number;
}

export interface Organization {
  id: string;
  code: string;
  name: string;
  /** Strictly off-chain. Never return in public API responses or send to blockchain. */
  contactEmail: string;
  actionLine: string;
  estimatedGoalCop: number;
  initiativeSummary: string;
  municipality: string;
  stellarPublicKey: string;
  modules: TrainingModule[];
  renovaSeal: RenovaSeal;
  proposedMilestones?: ProposedMilestone[];
  createdAt: string;
}

export type PublicOrganization = Omit<Organization, "contactEmail">;

export type MilestoneStatus =
  | "PENDING"
  | "EVIDENCE_SUBMITTED"
  | "APPROVED"
  | "RELEASED"
  | "DISPUTED";

export interface Milestone {
  index: number;
  title: string;
  description: string;
  deliverable: string;
  amountCop: number;
  amountUsdc: number;
  status: MilestoneStatus;
  evidenceHash?: string;
  evidenceSummary?: string;
  evidenceFileUrl?: string;
  txHash?: string;
}

export type CampaignStatus =
  | "DRAFT"
  | "ESCROW_DEPLOYED"
  | "FUNDING"
  | "IN_EXECUTION"
  | "COMPLETED";

export interface Campaign {
  id: string;
  code: string;
  organizationId: string;
  sealCode: string;
  title: string;
  locationLabel: string;
  problemStatement: string;
  goalCop: number;
  goalUsdc: number;
  raisedCop: number;
  releasedCop: number;
  status: CampaignStatus;
  escrowContractId?: string;
  milestones: Milestone[];
  createdAt: string;
}

export type LedgerStatus = "En revisión" | "Liberado" | "En escrow";

export interface LedgerMovement {
  id: string;
  campaignId: string;
  dateLabel: string;
  movement: string;
  amountCop: number;
  status: LedgerStatus;
  hash: string;
  txHash?: string;
  createdAt: string;
}

export interface AppDatabase {
  foundationPublicKey: string;
  organizations: Organization[];
  campaigns: Campaign[];
  ledger: LedgerMovement[];
}
