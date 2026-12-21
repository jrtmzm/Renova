export type OrganizationModuleStatus = "pendiente" | "aprobada" | "refuerzo";

export interface OrganizationEvaluation {
  id: string;
  name: string;
  territory: string;
  axis: string;
  testDate: string;
  marketingProgress: number;
  projectsProgress: number;
  accountingProgress: number;
  status: OrganizationModuleStatus;
  selloHash?: string;
}

export interface ApprovedOrganization {
  id: string;
  name: string;
  territory: string;
  axis: string;
  selloHash: string;
  membersCount: number;
  completedProjectsCount: number;
  activeProjectsCount: number;
  approvedAt: string;
}

export interface CampaignMilestone {
  id: string;
  title: string;
  proportionPct: number;
  amountCop: number;
  deadline: string;
  deliverable: string;
  advancePayment?: boolean;
  guaranteeContractSent?: boolean;
  guaranteeContractSentAt?: string;
}

export type ProjectAccessType = "publico" | "privado";

export interface CampaignProposal {
  id: string;
  /** Unique organization seal code for private 1-to-1 messaging & receipts */
  orgCode?: string;
  organization: string;
  title: string;
  territory: string;
  totalGoalCop: number;
  status: "por_verificar" | "publicada" | "finalizada";
  summary: string;
  /** Indicates whether anyone can attend/join or if it is an institutional/private session */
  accessType?: ProjectAccessType;
  participationInfo?: string;
  imageUrl?: string;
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

export interface MonthlyDonationPoint {
  month: string;
  shortLabel: string;
  amountCop: number;
  contributionsCount: number;
}

export type DonationTimeRange =
  | "all"
  | "5y"
  | "2y"
  | "1y"
  | "6m"
  | "1m"
  | "1w"
  | "1d";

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
    testDate: "19 dic 2026",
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
    testDate: "18 dic 2026",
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
    testDate: "15 dic 2026",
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
    testDate: "17 dic 2026",
    marketingProgress: 100,
    projectsProgress: 100,
    accountingProgress: 90,
    status: "pendiente",
  },
];

export const APPROVED_ORGANIZATIONS: ApprovedOrganization[] = [
  {
    id: "app-1",
    name: "Asociación Mujeres del Río",
    territory: "Puerto Colombia · Atlántico",
    axis: "Ecoturismo comunitario",
    selloHash: "GD4R...9K2P",
    membersCount: 28,
    completedProjectsCount: 4,
    activeProjectsCount: 1,
    approvedAt: "18 dic 2026",
  },
  {
    id: "app-2",
    name: "Guardianes de la Ciénaga de Mallorquín",
    territory: "Barranquilla · Las Flores",
    axis: "Conservación de manglares",
    selloHash: "G7MK...3Q8L",
    membersCount: 42,
    completedProjectsCount: 6,
    activeProjectsCount: 2,
    approvedAt: "14 dic 2026",
  },
  {
    id: "app-3",
    name: "Cooperativa Recicladores del Sur",
    territory: "Soledad · Atlántico",
    axis: "Reciclaje inclusivo",
    selloHash: "G2RS...8V4T",
    membersCount: 35,
    completedProjectsCount: 5,
    activeProjectsCount: 1,
    approvedAt: "10 dic 2026",
  },
  {
    id: "app-4",
    name: "Colectivo Raíces del Caribe",
    territory: "Puerto Colombia · Salgar",
    axis: "Educación ambiental",
    selloHash: "G9RC...5N1W",
    membersCount: 19,
    completedProjectsCount: 3,
    activeProjectsCount: 1,
    approvedAt: "06 dic 2026",
  },
  {
    id: "app-5",
    name: "Artesanos de Usiacurí Circular",
    territory: "Usiacurí · Atlántico",
    axis: "Artesanías con fibra recuperada",
    selloHash: "G5UC...2P7M",
    membersCount: 24,
    completedProjectsCount: 4,
    activeProjectsCount: 0,
    approvedAt: "01 dic 2026",
  },
  {
    id: "app-6",
    name: "Red Juvenil Playa Limpia",
    territory: "Tubará · Caño Dulce",
    axis: "Limpieza costera y cultura",
    selloHash: "G3PL...6J9D",
    membersCount: 31,
    completedProjectsCount: 3,
    activeProjectsCount: 2,
    approvedAt: "25 nov 2026",
  },
  {
    id: "app-7",
    name: "Huertas Urbanas del Norte",
    territory: "Barranquilla · Riomar",
    axis: "Compostaje y agricultura urbana",
    selloHash: "G8HU...4F2X",
    membersCount: 16,
    completedProjectsCount: 2,
    activeProjectsCount: 1,
    approvedAt: "19 nov 2026",
  },
  {
    id: "app-8",
    name: "Asociación Pescadores del Embalse",
    territory: "Sabanalarga · El Guájaro",
    axis: "Restauración hídrica",
    selloHash: "G1PE...7B5C",
    membersCount: 47,
    completedProjectsCount: 5,
    activeProjectsCount: 1,
    approvedAt: "12 nov 2026",
  },
  {
    id: "app-9",
    name: "EcoEscuela Galapa Verde",
    territory: "Galapa · Atlántico",
    axis: "Educación ambiental escolar",
    selloHash: "G6EG...9H3Z",
    membersCount: 22,
    completedProjectsCount: 2,
    activeProjectsCount: 1,
    approvedAt: "04 nov 2026",
  },
  {
    id: "app-10",
    name: "Taller Textil Segunda Vida",
    territory: "Malambo · Atlántico",
    axis: "Economía circular textil",
    selloHash: "G4TS...1K8R",
    membersCount: 18,
    completedProjectsCount: 3,
    activeProjectsCount: 0,
    approvedAt: "28 oct 2026",
  },
  {
    id: "app-11",
    name: "Sembradores del Luruaco",
    territory: "Luruaco · Atlántico",
    axis: "Reforestación nativa",
    selloHash: "G0SL...6M4Q",
    membersCount: 33,
    completedProjectsCount: 4,
    activeProjectsCount: 1,
    approvedAt: "20 oct 2026",
  },
  {
    id: "app-12",
    name: "Brigada Ambiental Baranoa",
    territory: "Baranoa · Atlántico",
    axis: "Gestión de residuos sólidos",
    selloHash: "G8BA...2W7P",
    membersCount: 26,
    completedProjectsCount: 2,
    activeProjectsCount: 1,
    approvedAt: "14 oct 2026",
  },
];

export const INITIAL_CAMPAIGNS: CampaignProposal[] = [
  {
    id: "camp-ecomanglar",
    orgCode: "RNV-2026-084",
    organization: "Colectivo EcoManglar",
    title: "Vivero comunitario de mangle rojo en Puerto Colombia",
    territory: "Puerto Colombia · Atlántico",
    totalGoalCop: 1000000,
    status: "publicada",
    summary:
      "Producción y siembra comunitaria de 500 plántulas de mangle rojo liderada por 18 familias pescadoras en Puerto Colombia.",
    accessType: "publico",
    participationInfo:
      "Actividad abierta al público: voluntarios y ciudadanos pueden sumarse a las jornadas comunitarias de siembra los sábados de 7:30 a.m. a 11:30 a.m. en el sector La Playa, Puerto Colombia.",
    imageUrl: "/images/projects/vivero-mangle.jpg",
    milestones: [
      {
        id: "m-eco-1",
        title: "Hito 1 · Compra de insumos y adecuación del vivero",
        proportionPct: 50,
        amountCop: 500000,
        deadline: "2027-01-15",
        deliverable: "Facturas de insumos y fotos del vivero",
      },
      {
        id: "m-eco-2",
        title: "Hito 2 · Jornada de siembra de 500 plántulas",
        proportionPct: 25,
        amountCop: 250000,
        deadline: "2027-01-28",
        deliverable: "Listado de asistencia y fotos de campo",
      },
      {
        id: "m-eco-3",
        title: "Hito 3 · Monitoreo e informe final",
        proportionPct: 25,
        amountCop: 250000,
        deadline: "2027-03-15",
        deliverable: "Acta de cierre y reporte de supervivencia",
      },
    ],
  },
  {
    id: "camp-1",
    orgCode: "RNV-2026-014",
    organization: "Grupo Juvenil EcoRitmo",
    title: "Tambores y equipo de sonido comunitario",
    territory: "Soledad · Atlántico",
    totalGoalCop: 1000000,
    status: "por_verificar",
    summary:
      "Dotación musical y sistema de audio portátil para brigadas juveniles de danza y recolección de residuos en espacios públicos.",
    accessType: "publico",
    participationInfo:
      "Jornadas comunitarias abiertas al público: vecinos y familias pueden acercarse libremente al parque central durante las jornadas de limpieza y cultura ambiental.",
    imageUrl: "/images/projects/tambores-sonido.jpg",
    milestones: [
      {
        id: "m-1",
        title: "Hito 1 · Compra de tambores artesanales",
        proportionPct: 50,
        amountCop: 500000,
        deadline: "2027-01-15",
        deliverable: "Cotización formal, contrato de garantías y reserva con proveedor",
        advancePayment: true,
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
    accessType: "privado",
    participationInfo:
      "Capacitación cerrada para el grupo de 20 mujeres artesanas inscritas en Tubará. Se comparte información pública del proyecto, avances y evidencias aprobadas.",
    imageUrl: "/images/projects/cesteria-fibras.jpg",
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
    accessType: "publico",
    participationInfo:
      "Punto limpio de acceso público permanente: cualquier residente o visitante puede llevar residuos aprovechables separados y participar en los talleres abiertos del barrio.",
    imageUrl: "/images/projects/estacion-acopio.jpg",
    milestones: [
      {
        id: "m-4",
        title: "Hito 1 · Materiales e infraestructura",
        proportionPct: 60,
        amountCop: 900000,
        deadline: "2027-01-10",
        deliverable: "Cotizaciones aprobadas, contrato de garantías y factura",
        advancePayment: true,
        guaranteeContractSent: true,
        guaranteeContractSentAt: "18/12/2026",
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
  {
    id: "camp-4",
    organization: "Guardianes de la Ciénaga de Mallorquín",
    title: "Vivero comunitario de mangle rojo",
    territory: "Barranquilla · Las Flores",
    totalGoalCop: 1800000,
    status: "finalizada",
    summary:
      "Construcción de vivero comunitario y siembra de 400 plántulas de mangle con participación de familias pescadoras.",
    accessType: "publico",
    participationInfo:
      "Proyecto comunitario de acceso abierto realizado junto a familias pescadoras en la Ciénaga de Mallorquín.",
    imageUrl: "/images/projects/vivero-mangle.jpg",
    milestones: [
      {
        id: "m-8",
        title: "Hito 1 · Adecuación de vivero",
        proportionPct: 50,
        amountCop: 900000,
        deadline: "2026-10-15",
        deliverable: "Facturas de materiales y registro fotográfico",
      },
      {
        id: "m-9",
        title: "Hito 2 · Siembra y monitoreo",
        proportionPct: 50,
        amountCop: 900000,
        deadline: "2026-11-30",
        deliverable: "Acta comunitaria y conteo de plántulas",
      },
    ],
  },
  {
    id: "camp-5",
    organization: "Cooperativa Recicladores del Sur",
    title: "Ruta escolar de separación en la fuente",
    territory: "Soledad · Atlántico",
    totalGoalCop: 1200000,
    status: "finalizada",
    summary:
      "Instalación de puntos de separación en 3 colegios y capacitación a estudiantes en reciclaje inclusivo.",
    accessType: "privado",
    participationInfo:
      "Programa privado / institucional desarrollado exclusivamente dentro de 3 colegios públicos de Soledad con estudiantes y docentes. Aquí se muestran únicamente los resultados y evidencias verificadas.",
    imageUrl: "/images/projects/ruta-escolar-reciclaje.jpg",
    milestones: [
      {
        id: "m-10",
        title: "Hito 1 · Dotación de puntos ecológicos",
        proportionPct: 60,
        amountCop: 720000,
        deadline: "2026-10-20",
        deliverable: "Factura y foto de entrega en colegios",
      },
      {
        id: "m-11",
        title: "Hito 2 · Talleres y cierre",
        proportionPct: 40,
        amountCop: 480000,
        deadline: "2026-11-25",
        deliverable: "Listados de asistencia y acta final",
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
  {
    id: "ev-3",
    organization: "Taller Artesanal Manglar Vivo",
    campaignTitle: "Taller de cestería con fibras recicladas",
    milestoneLabel: "Hito 1 · Compra de herramientas y telares (Pago por adelantado)",
    remainingMilestones: 2,
    totalMilestones: 2,
    amountToReleaseCop: 480000,
    attachments: [
      "cotizacion-telares-herramientas-01.pdf",
      "cotizacion-proveedor-alterno-02.pdf",
      "contrato-garantias-firmado.pdf",
      "rut-proveedor-artesanal.pdf",
    ],
    submittedAt: "Hace 35 min",
    status: "pendiente",
  },
];

export const MONTHLY_DONATIONS: MonthlyDonationPoint[] = [
  { month: "Julio 2026", shortLabel: "Jul", amountCop: 850000, contributionsCount: 2 },
  { month: "Agosto 2026", shortLabel: "Ago", amountCop: 1200000, contributionsCount: 2 },
  { month: "Septiembre 2026", shortLabel: "Sep", amountCop: 1450000, contributionsCount: 3 },
  { month: "Octubre 2026", shortLabel: "Oct", amountCop: 1900000, contributionsCount: 3 },
  { month: "Noviembre 2026", shortLabel: "Nov", amountCop: 2350000, contributionsCount: 4 },
  { month: "Diciembre 2026", shortLabel: "Dic", amountCop: 3000000, contributionsCount: 3 },
];

export const DONATION_SERIES_BY_RANGE: Record<
  DonationTimeRange,
  MonthlyDonationPoint[]
> = {
  all: [
    { month: "Año 2021", shortLabel: "2021", amountCop: 3200000, contributionsCount: 6 },
    { month: "Año 2022", shortLabel: "2022", amountCop: 5800000, contributionsCount: 11 },
    { month: "Año 2023", shortLabel: "2023", amountCop: 8900000, contributionsCount: 16 },
    { month: "Año 2024", shortLabel: "2024", amountCop: 12400000, contributionsCount: 22 },
    { month: "Año 2025", shortLabel: "2025", amountCop: 15100000, contributionsCount: 27 },
    { month: "Año 2026", shortLabel: "2026", amountCop: 16450000, contributionsCount: 29 },
  ],
  "5y": [
    { month: "Año 2022", shortLabel: "2022", amountCop: 5800000, contributionsCount: 11 },
    { month: "Año 2023", shortLabel: "2023", amountCop: 8900000, contributionsCount: 16 },
    { month: "Año 2024", shortLabel: "2024", amountCop: 12400000, contributionsCount: 22 },
    { month: "Año 2025", shortLabel: "2025", amountCop: 15100000, contributionsCount: 27 },
    { month: "Año 2026", shortLabel: "2026", amountCop: 16450000, contributionsCount: 29 },
  ],
  "2y": [
    { month: "T1 2025", shortLabel: "T1 25", amountCop: 2900000, contributionsCount: 5 },
    { month: "T2 2025", shortLabel: "T2 25", amountCop: 3400000, contributionsCount: 6 },
    { month: "T3 2025", shortLabel: "T3 25", amountCop: 4100000, contributionsCount: 7 },
    { month: "T4 2025", shortLabel: "T4 25", amountCop: 4700000, contributionsCount: 9 },
    { month: "T1 2026", shortLabel: "T1 26", amountCop: 2600000, contributionsCount: 6 },
    { month: "T2 2026", shortLabel: "T2 26", amountCop: 3100000, contributionsCount: 6 },
    { month: "T3 2026", shortLabel: "T3 26", amountCop: 3500000, contributionsCount: 7 },
    { month: "T4 2026", shortLabel: "T4 26", amountCop: 7250000, contributionsCount: 10 },
  ],
  "1y": [
    { month: "Enero 2026", shortLabel: "Ene", amountCop: 750000, contributionsCount: 2 },
    { month: "Febrero 2026", shortLabel: "Feb", amountCop: 900000, contributionsCount: 2 },
    { month: "Marzo 2026", shortLabel: "Mar", amountCop: 950000, contributionsCount: 2 },
    { month: "Abril 2026", shortLabel: "Abr", amountCop: 1050000, contributionsCount: 2 },
    { month: "Mayo 2026", shortLabel: "May", amountCop: 980000, contributionsCount: 2 },
    { month: "Junio 2026", shortLabel: "Jun", amountCop: 1070000, contributionsCount: 2 },
    ...MONTHLY_DONATIONS,
  ],
  "6m": MONTHLY_DONATIONS,
  "1m": [
    { month: "Semana 1 · Dic", shortLabel: "Sem 1", amountCop: 450000, contributionsCount: 1 },
    { month: "Semana 2 · Dic", shortLabel: "Sem 2", amountCop: 650000, contributionsCount: 1 },
    { month: "Semana 3 · Dic", shortLabel: "Sem 3", amountCop: 900000, contributionsCount: 1 },
    { month: "Semana 4 · Dic", shortLabel: "Sem 4", amountCop: 1000000, contributionsCount: 1 },
  ],
  "1w": [
    { month: "Lunes", shortLabel: "Lun", amountCop: 180000, contributionsCount: 1 },
    { month: "Martes", shortLabel: "Mar", amountCop: 250000, contributionsCount: 1 },
    { month: "Miércoles", shortLabel: "Mié", amountCop: 150000, contributionsCount: 1 },
    { month: "Jueves", shortLabel: "Jue", amountCop: 420000, contributionsCount: 1 },
    { month: "Viernes", shortLabel: "Vie", amountCop: 500000, contributionsCount: 1 },
    { month: "Sábado", shortLabel: "Sáb", amountCop: 320000, contributionsCount: 1 },
    { month: "Domingo", shortLabel: "Dom", amountCop: 600000, contributionsCount: 2 },
  ],
  "1d": [
    { month: "Hoy · 08:00", shortLabel: "08h", amountCop: 120000, contributionsCount: 1 },
    { month: "Hoy · 10:00", shortLabel: "10h", amountCop: 200000, contributionsCount: 1 },
    { month: "Hoy · 12:00", shortLabel: "12h", amountCop: 180000, contributionsCount: 1 },
    { month: "Hoy · 14:00", shortLabel: "14h", amountCop: 350000, contributionsCount: 1 },
    { month: "Hoy · 16:00", shortLabel: "16h", amountCop: 450000, contributionsCount: 1 },
    { month: "Hoy · 18:00", shortLabel: "18h", amountCop: 500000, contributionsCount: 1 },
  ],
};

export function formatCop(amount: number): string {
  return "$" + new Intl.NumberFormat("es-CO").format(amount);
}
