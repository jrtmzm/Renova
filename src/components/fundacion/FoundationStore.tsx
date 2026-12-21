"use client";

import { createContext, useContext, useState } from "react";
import {
  APPROVED_ORGANIZATIONS,
  INITIAL_CAMPAIGNS,
  INITIAL_DONATIONS,
  INITIAL_EVIDENCES,
  INITIAL_ORGANIZATIONS,
  type ApprovedOrganization,
  type CampaignMilestone,
  type CampaignProposal,
  type DonationRecord,
  type EvidenceSubmission,
  type OrganizationEvaluation,
} from "@/data/fundacionMock";

interface AddDonationInput {
  donorLabel: string;
  channel: string;
  campaignTitle: string;
  amountCop: number;
}

export interface RevokedOrganizationRecord extends ApprovedOrganization {
  revokedAt: string;
  revokeReason: string;
}

interface FoundationStoreContextValue {
  organizations: OrganizationEvaluation[];
  approvedOrganizations: ApprovedOrganization[];
  revokedOrganizations: RevokedOrganizationRecord[];
  campaigns: CampaignProposal[];
  donations: DonationRecord[];
  evidences: EvidenceSubmission[];
  decideOrganization: (
    id: string,
    nextStatus: "aprobada" | "refuerzo",
  ) => OrganizationEvaluation | null;
  revokeOrganizationSeal: (
    id: string,
    reason: string,
  ) => RevokedOrganizationRecord | null;
  saveCampaignMilestones: (
    campaignId: string,
    milestones: CampaignMilestone[],
    publish: boolean,
  ) => void;
  issueDonationCertificate: (id: string) => void;
  fundDonationEscrow: (id: string) => void;
  addDonation: (input: AddDonationInput) => DonationRecord;
  decideEvidence: (id: string, nextStatus: "aprobada" | "correccion") => void;
}

const FoundationStoreContext =
  createContext<FoundationStoreContextValue | null>(null);

function formatTodayShort(): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date())
    .replace(".", "");
}

export function FoundationStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [organizations, setOrganizations] = useState<OrganizationEvaluation[]>(
    INITIAL_ORGANIZATIONS,
  );
  const [approvedOrganizations, setApprovedOrganizations] = useState<
    ApprovedOrganization[]
  >(APPROVED_ORGANIZATIONS);
  const [revokedOrganizations, setRevokedOrganizations] = useState<
    RevokedOrganizationRecord[]
  >([]);
  const [campaigns, setCampaigns] =
    useState<CampaignProposal[]>(INITIAL_CAMPAIGNS);
  const [donations, setDonations] =
    useState<DonationRecord[]>(INITIAL_DONATIONS);
  const [evidences, setEvidences] =
    useState<EvidenceSubmission[]>(INITIAL_EVIDENCES);

  const decideOrganization = (
    id: string,
    nextStatus: "aprobada" | "refuerzo",
  ): OrganizationEvaluation | null => {
    const targetOrg = organizations.find((o) => o.id === id);
    if (!targetOrg) return null;

    if (
      nextStatus === "aprobada" &&
      (targetOrg.marketingProgress < 100 ||
        targetOrg.projectsProgress < 100 ||
        targetOrg.accountingProgress < 100)
    ) {
      return null;
    }

    const selloHash = targetOrg.selloHash ?? `G9RN...${id.slice(-3).toUpperCase()}A`;

    setOrganizations((prev) =>
      prev.map((org) =>
        org.id === id
          ? {
              ...org,
              status: nextStatus,
              selloHash: nextStatus === "aprobada" ? selloHash : undefined,
            }
          : org,
      ),
    );

    if (nextStatus === "aprobada") {
      setApprovedOrganizations((prev) => {
        if (prev.some((a) => a.name === targetOrg.name)) return prev;
        const newEntry: ApprovedOrganization = {
          id: `app-${Date.now()}`,
          name: targetOrg.name,
          territory: targetOrg.territory,
          axis: targetOrg.axis,
          selloHash,
          membersCount: 18,
          completedProjectsCount: 0,
          activeProjectsCount: 1,
          approvedAt: formatTodayShort(),
        };
        return [newEntry, ...prev];
      });
    }

    return targetOrg;
  };

  const revokeOrganizationSeal = (
    id: string,
    reason: string,
  ): RevokedOrganizationRecord | null => {
    const target = approvedOrganizations.find((a) => a.id === id);
    if (!target) return null;

    const revokedEntry: RevokedOrganizationRecord = {
      ...target,
      revokedAt: formatTodayShort(),
      revokeReason: reason.trim(),
    };

    setApprovedOrganizations((prev) => prev.filter((a) => a.id !== id));
    setRevokedOrganizations((prev) => [revokedEntry, ...prev]);

    // Actualizar también el listado de evaluación para que refleje el estado de refuerzo sin sello activo
    setOrganizations((prev) => {
      const exists = prev.some((o) => o.name === target.name);
      if (exists) {
        return prev.map((o) =>
          o.name === target.name
            ? { ...o, status: "refuerzo", selloHash: undefined }
            : o,
        );
      }
      return [
        {
          id: `org-rev-${Date.now()}`,
          name: target.name,
          territory: target.territory,
          axis: target.axis,
          marketingProgress: 100,
          projectsProgress: 100,
          accountingProgress: 100,
          testDate: formatTodayShort(),
          status: "refuerzo",
        },
        ...prev,
      ];
    });

    return revokedEntry;
  };

  const saveCampaignMilestones = (
    campaignId: string,
    milestones: CampaignMilestone[],
    publish: boolean,
  ) => {
    setCampaigns((prev) =>
      prev.map((camp) => {
        if (camp.id !== campaignId) return camp;
        if (camp.status === "publicada" || camp.status === "finalizada") {
          return camp;
        }
        return {
          ...camp,
          milestones,
          status: publish ? "publicada" : camp.status,
        };
      }),
    );
  };

  const issueDonationCertificate = (id: string) => {
    setDonations((prev) =>
      prev.map((d) => (d.id === id ? { ...d, certificateIssued: true } : d)),
    );
  };

  const fundDonationEscrow = (id: string) => {
    setDonations((prev) =>
      prev.map((d) => (d.id === id ? { ...d, escrowFunded: true } : d)),
    );
  };

  const addDonation = (input: AddDonationInput): DonationRecord => {
    const codeSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const newDonation: DonationRecord = {
      id: `don-${Date.now()}`,
      donorLabel: input.donorLabel.trim(),
      channel: input.channel.trim(),
      campaignTitle: input.campaignTitle,
      amountCop: input.amountCop,
      amlVerified: true,
      certificateIssued: false,
      escrowFunded: false,
      stellarTxHash: `RNV${codeSuffix.slice(0, 2)}...${codeSuffix.slice(2)}M`,
      date: formatTodayShort(),
    };
    setDonations((prev) => [newDonation, ...prev]);
    return newDonation;
  };

  const decideEvidence = (
    id: string,
    nextStatus: "aprobada" | "correccion",
  ) => {
    setEvidences((prev) =>
      prev.map((ev) => {
        if (ev.id !== id || ev.status === "aprobada") return ev;
        return {
          ...ev,
          status: nextStatus,
          remainingMilestones:
            nextStatus === "aprobada"
              ? Math.max(0, ev.remainingMilestones - 1)
              : ev.remainingMilestones,
        };
      }),
    );
  };

  return (
    <FoundationStoreContext.Provider
      value={{
        organizations,
        approvedOrganizations,
        revokedOrganizations,
        campaigns,
        donations,
        evidences,
        decideOrganization,
        revokeOrganizationSeal,
        saveCampaignMilestones,
        issueDonationCertificate,
        fundDonationEscrow,
        addDonation,
        decideEvidence,
      }}
    >
      {children}
    </FoundationStoreContext.Provider>
  );
}

export function useFoundationStore(): FoundationStoreContextValue {
  const ctx = useContext(FoundationStoreContext);
  if (!ctx) {
    throw new Error(
      "useFoundationStore debe usarse dentro de FoundationStoreProvider.",
    );
  }
  return ctx;
}
