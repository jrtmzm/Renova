import type {
  AppDatabase,
  TrainingModule,
  TrainingModuleKey,
} from "./types.ts";

const BASE_MODULES: Array<Omit<TrainingModule, "completed">> = [
  {
    key: "marketing_digital",
    title: "Marketing digital",
    description:
      "Narrativa de impacto, fotografía responsable (sin exponer menores) y comunicación clara para donantes.",
  },
  {
    key: "formulacion_proyectos",
    title: "Formulación técnica de proyectos",
    description:
      "Definición de problemática, presupuesto realista, entregables concretos y tramos de desembolso.",
  },
  {
    key: "contabilidad",
    title: "Contabilidad básica",
    description:
      "Soportes contables, facturas válidas, conciliación de donaciones y rendición transparente.",
  },
];

export function buildDefaultModules(
  completedKeys: TrainingModuleKey[],
): TrainingModule[] {
  const now = "2026-12-15T15:00:00.000Z";
  return BASE_MODULES.map((mod) => {
    const done = completedKeys.includes(mod.key);
    return {
      ...mod,
      completed: done,
      ...(done ? { completedAt: now } : {}),
    };
  });
}

export function createSeedDatabase(): AppDatabase {
  return {
    foundationPublicKey: process.env.NEXT_PUBLIC_FOUNDATION_PUBLIC_KEY || "",
    organizations: [
      {
        id: "org-ritmo-verde",
        code: "RNV-2026-014",
        name: "Brigada Infantil Ambiental — Ritmo Verde",
        contactEmail: "coordinacion@ritmoverde.example.org",
        actionLine: "Conservación y educación ambiental",
        estimatedGoalCop: 1000000,
        initiativeSummary:
          "Grupo comunitario que baila mientras recoge residuos y necesita tambores tradicionales y equipo de sonido portátil.",
        municipality: "Soledad, Atlántico",
        stellarPublicKey: "",
        modules: buildDefaultModules([
          "marketing_digital",
          "formulacion_proyectos",
          "contabilidad",
        ]),
        renovaSeal: {
          status: "ISSUED",
          code: "#RNV-2026-014",
          sealHash:
            "7a3f5c8e9d2b1a4068c7f1e2d3b4a596870123456789abcdef0123456789c41a",
          issuedAt: "2026-12-14T16:00:00.000Z",
        },
        createdAt: "2026-12-10T10:00:00.000Z",
      },
      {
        id: "org-manos-manglar",
        code: "RNV-2026-015",
        name: "Manos del Manglar",
        contactEmail: "contacto@manosdelmanglar.example.org",
        actionLine: "Desarrollo territorial y artesanías",
        estimatedGoalCop: 1200000,
        initiativeSummary:
          "Colectivo de mujeres artesanas y guías locales que transforman residuos costeros en productos sostenibles.",
        municipality: "Puerto Colombia, Atlántico",
        stellarPublicKey: "",
        modules: buildDefaultModules([
          "marketing_digital",
          "formulacion_proyectos",
        ]),
        renovaSeal: {
          status: "PENDING",
          code: "#RNV-2026-015",
        },
        createdAt: "2026-12-12T12:00:00.000Z",
      },
    ],
    campaigns: [
      {
        id: "camp-ritmo-verde",
        code: "CAMP-001",
        organizationId: "org-ritmo-verde",
        sealCode: "#RNV-2026-014",
        title: "Tambores y sonido para brigada infantil ambiental",
        locationLabel: "Caso real en curso · Atlántico",
        problemStatement:
          "Un grupo de niños del Atlántico que bailan mientras recogen residuos en su comunidad necesita tambores tradicionales y un equipo de sonido portátil para multiplicar sus jornadas educativas.",
        goalCop: 1000000,
        goalUsdc: 250,
        raisedCop: 750000,
        releasedCop: 500000,
        status: "IN_EXECUTION",
        milestones: [
          {
            index: 0,
            title: "Hito 1 · Tambores tradicionales",
            description:
              "Factura y foto de entrega aprobadas por Reciclando Sonrisas.",
            deliverable: "Factura sin datos personales + foto de instrumentos.",
            amountCop: 500000,
            amountUsdc: 125,
            status: "RELEASED",
            evidenceHash: "0x3d19...7b04",
          },
          {
            index: 1,
            title: "Hito 2 · Equipo de sonido portátil",
            description:
              "Cotización y video de prueba en revisión por la fundación.",
            deliverable: "Soporte de compra y video de prueba sin menores.",
            amountCop: 250000,
            amountUsdc: 62.5,
            status: "EVIDENCE_SUBMITTED",
            evidenceHash: "0x8a4f...92c1",
          },
          {
            index: 2,
            title: "Hito 3 · Jornada comunitaria de cierre",
            description:
              "Se habilita al completar la meta de $1.000.000 y validar acta.",
            deliverable: "Acta validada off-chain + pesaje de residuos.",
            amountCop: 250000,
            amountUsdc: 62.5,
            status: "PENDING",
          },
        ],
        createdAt: "2026-12-14T18:00:00.000Z",
      },
    ],
    ledger: [
      {
        id: "led-003",
        campaignId: "camp-ritmo-verde",
        dateLabel: "19 dic 2026",
        movement: "Evidencia cargada · Hito 2 (Sonido)",
        amountCop: 250000,
        status: "En revisión",
        hash: "0x8a4f...92c1",
        createdAt: "2026-12-19T09:00:00.000Z",
      },
      {
        id: "led-002",
        campaignId: "camp-ritmo-verde",
        dateLabel: "17 dic 2026",
        movement: "Liberación aprobada · Hito 1 (Tambores)",
        amountCop: 500000,
        status: "Liberado",
        hash: "0x3d19...7b04",
        createdAt: "2026-12-17T14:00:00.000Z",
      },
      {
        id: "led-001",
        campaignId: "camp-ritmo-verde",
        dateLabel: "15 dic 2026",
        movement: "Aporte inicial de donante externo",
        amountCop: 750000,
        status: "En escrow",
        hash: "0x5c82...1e40",
        createdAt: "2026-12-15T11:30:00.000Z",
      },
    ],
    receipts: [],
    messages: [],
  };
}
