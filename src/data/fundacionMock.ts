export type OrganizationModuleStatus = "pendiente" | "aprobada" | "refuerzo";

export interface OrganizationEvaluation {
  id: string;
  name: string;
  territory: string;
  axis: string;
  marketingProgress: number;
  projectsProgress: number;
  accountingProgress: number;
  status: OrganizationModuleStatus;
  selloHash?: string;
}

export interface CampaignMilestone {
  id: string;
  title: string;
  proportionPct: number;
  amountCop: number;
  deadline: string;
  deliverable: string;
}

export interface CampaignProposal {
  id: string;
  organization: string;
  title: string;
  territory: string;
  totalGoalCop: number;
  status: "por_verificar" | "publicada";
  summary: string;
  milestones: CampaignMilestone[];
}

export interface DonationRecord {
  id: string;
  donorLabel: string;
  channel: string;
  campaignTitle: string;
  amountCop: number;
  amlVerified: boolean;
  certificateIssued: boolean;
  escrowFunded: boolean;
  stellarTxHash: string;
  date: string;
}

export interface EvidenceSubmission {
  id: string;
  organization: string;
  campaignTitle: string;
  milestoneLabel: string;
  remainingMilestones: number;
  totalMilestones: number;
  amountToReleaseCop: number;
  attachments: string[];
  submittedAt: string;
  status: "pendiente" | "aprobada" | "correccion";
  note?: string;
}

export const INITIAL_ORGANIZATIONS: OrganizationEvaluation[] = [
  {
    id: "org-1",
    name: "Grupo Juvenil EcoRitmo",
    territory: "Soledad · Atlántico",
    axis: "Cultura y recolección",
    marketingProgress: 100,
    projectsProgress: 100,
    accountingProgress: 100,
    status: "pendiente",
  },
  {
    id: "org-2",
    name: "Asociación Mujeres del Río",
    territory: "Puerto Colombia · Atlántico",
    axis: "Ecoturismo comunitario",
    marketingProgress: 100,
    projectsProgress: 100,
    accountingProgress: 100,
    status: "aprobada",
    selloHash: "GD4R...9K2P",
  },
  {
    id: "org-3",
    name: "Colectivo Verde Atlántico",
    territory: "Barranquilla · Suroriente",
    axis: "Reciclaje inclusivo",
    marketingProgress: 100,
    projectsProgress: 80,
    accountingProgress: 65,
    status: "refuerzo",
  },
  {
    id: "org-4",
    name: "Taller Artesanal Manglar Vivo",
    territory: "Tubará · Atlántico",
    axis: "Artesanías circulares",
    marketingProgress: 100,
    projectsProgress: 100,
    accountingProgress: 90,
    status: "pendiente",
  },
];

export const INITIAL_CAMPAIGNS: CampaignProposal[] = [
  {
    id: "camp-1",
    organization: "Grupo Juvenil EcoRitmo",
    title: "Tambores y equipo de sonido comunitario",
    territory: "Soledad · Atlántico",
    totalGoalCop: 1000000,
    status: "por_verificar",
    summary:
      "Dotación musical y sistema de audio portátil para brigadas juveniles de danza y recolección de residuos en espacios públicos.",
    milestones: [
      {
        id: "m-1",
        title: "Hito 1 · Compra de tambores artesanales",
        proportionPct: 50,
        amountCop: 500000,
        deadline: "2027-01-15",
        deliverable: "Factura de proveedor y registro fotográfico de entrega",
      },
      {
        id: "m-2",
        title: "Hito 2 · Equipo de sonido y micrófonos",
        proportionPct: 25,
        amountCop: 250000,
        deadline: "2027-01-30",
        deliverable: "Comprobante de compra y prueba técnica en campo",
      },
      {
        id: "m-3",
        title: "Hito 3 · Primera jornada ambiental barrial",
        proportionPct: 25,
        amountCop: 250000,
        deadline: "2027-02-15",
        deliverable: "Acta comunitaria y reporte de residuos recolectados",
      },
    ],
  },
  {
    id: "camp-3",
    organization: "Taller Artesanal Manglar Vivo",
    title: "Taller de cestería con fibras recicladas",
    territory: "Tubará · Atlántico",
    totalGoalCop: 800000,
    status: "por_verificar",
    summary:
      "Adquisición de insumos y herramientas para capacitar a 20 artesanas en transformación de residuos plásticos en piezas utilitarias.",
    milestones: [
      {
        id: "m-6",
        title: "Hito 1 · Compra de herramientas y telares",
        proportionPct: 60,
        amountCop: 480000,
        deadline: "2027-01-20",
        deliverable: "Facturas de herramientas y registro fotográfico",
      },
      {
        id: "m-7",
        title: "Hito 2 · Jornadas de formación y muestra",
        proportionPct: 40,
        amountCop: 320000,
        deadline: "2027-02-10",
        deliverable: "Lista de asistencia y acta de cierre",
      },
    ],
  },
  {
    id: "camp-2",
    organization: "Asociación Mujeres del Río",
    title: "Estación de acopio y señalética ecológica",
    territory: "Puerto Colombia · Atlántico",
    totalGoalCop: 1500000,
    status: "publicada",
    summary:
      "Instalación de punto limpio comunitario y capacitación en separación en la fuente para 40 familias.",
    milestones: [
      {
        id: "m-4",
        title: "Hito 1 · Materiales e infraestructura",
        proportionPct: 60,
        amountCop: 900000,
        deadline: "2027-01-10",
        deliverable: "Facturas y foto de instalación",
      },
      {
        id: "m-5",
        title: "Hito 2 · Talleres y puesta en marcha",
        proportionPct: 40,
        amountCop: 600000,
        deadline: "2027-01-25",
        deliverable: "Listado de asistencia y acta de cierre",
      },
    ],
  },
];

export const INITIAL_DONATIONS: DonationRecord[] = [
  {
    id: "don-1",
    donorLabel: "Aliado Corporativo Caribe S.A.",
    channel: "Aporte directo a Fundación (COP)",
    campaignTitle: "Tambores y equipo de sonido comunitario",
    amountCop: 1000000,
    amlVerified: true,
    certificateIssued: true,
    escrowFunded: false,
    stellarTxHash: "TWX9...4L8M",
    date: "19 dic 2026",
  },
  {
    id: "don-2",
    donorLabel: "Donante Internacional #042",
    channel: "USDC convertido a COP vía Fundación",
    campaignTitle: "Estación de acopio y señalética ecológica",
    amountCop: 1500000,
    amlVerified: true,
    certificateIssued: false,
    escrowFunded: true,
    stellarTxHash: "TW7K...2N9Q",
    date: "18 dic 2026",
  },
  {
    id: "don-3",
    donorLabel: "Fondo Propio Reciclando Sonrisas",
    channel: "Capital semilla fundación",
    campaignTitle: "Tambores y equipo de sonido comunitario",
    amountCop: 500000,
    amlVerified: true,
    certificateIssued: true,
    escrowFunded: true,
    stellarTxHash: "TW3P...8V1R",
    date: "17 dic 2026",
  },
];

export const INITIAL_EVIDENCES: EvidenceSubmission[] = [
  {
    id: "ev-1",
    organization: "Grupo Juvenil EcoRitmo",
    campaignTitle: "Tambores y equipo de sonido comunitario",
    milestoneLabel: "Hito 1 · Compra de tambores artesanales",
    remainingMilestones: 2,
    totalMilestones: 3,
    amountToReleaseCop: 500000,
    attachments: [
      "factura-tambores-014.pdf",
      "foto-entrega-instrumentos.jpg",
      "acta-recepcion-comunitaria.pdf",
    ],
    submittedAt: "Hace 2 horas",
    status: "pendiente",
  },
  {
    id: "ev-2",
    organization: "Asociación Mujeres del Río",
    campaignTitle: "Estación de acopio y señalética ecológica",
    milestoneLabel: "Hito 1 · Materiales e infraestructura",
    remainingMilestones: 1,
    totalMilestones: 2,
    amountToReleaseCop: 900000,
    attachments: [
      "factura-materiales-acopio.pdf",
      "foto-punto-limpio-instalado.jpg",
    ],
    submittedAt: "Ayer · 4:15 p.m.",
    status: "aprobada",
  },
];

export function formatCop(amount: number): string {
  return "$" + new Intl.NumberFormat("es-CO").format(amount);
}
