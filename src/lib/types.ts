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
  /** Public Stellar receiving address (G...) for the micro-foundation. Never store S... keys. */
  receivingWalletAddress?: string;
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
  receiptId?: string;
  createdAt: string;
}

export type EscrowReceiptAction =
  | "verify"
  | "deploy"
  | "fund"
  | "evidence"
  | "approve"
  | "release";

export interface EscrowReceipt {
  id: string;
  action: EscrowReceiptAction;
  campaignId: string;
  projectCode: string;
  projectTitle: string;
  recipientOrgCode: string;
  recipientOrgName: string;
  contractId: string;
  txHash?: string;
  milestoneIndex?: number;
  milestoneTitle?: string;
  amountUsdc: number;
  amountCop: number;
  signerAddress?: string;
  receiverAddress?: string;
  evidenceHash?: string;
  milestonesSummary?: Array<{
    order: number;
    title: string;
    amountUsdc: number;
    amountCop: number;
  }>;
  network: "TESTNET" | "MAINNET";
  status: "CONFIRMED" | "PENDING";
  authorizedByPassword: boolean;
  createdAt: string;
}

/** Strictly off-chain private 1-to-1 messages between Fundación and a single Micro-Foundation. */
export interface PrivateMessage {
  id: string;
  recipientOrgCode: string;
  recipientOrgName: string;
  projectCode: string;
  projectTitle: string;
  senderRole: "FUNDACION" | "MICROFUNDACION";
  senderName: string;
  subject: string;
  body: string;
  relatedReceiptId?: string;
  readAt?: string;
  createdAt: string;
}

export interface AppDatabase {
  foundationPublicKey: string;
  organizations: Organization[];
  campaigns: Campaign[];
  ledger: LedgerMovement[];
  receipts: EscrowReceipt[];
  messages: PrivateMessage[];
}
