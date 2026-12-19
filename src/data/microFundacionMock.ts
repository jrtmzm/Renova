export type MicroPortalTab = "aprendizaje" | "propuesta" | "proyectos";

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
}

export interface MicroCourse {
  id: "marketing_digital" | "formulacion" | "contabilidad";
  title: string;
  shortTitle: string;
  description: string;
  lessons: CourseLesson[];
  grade?: number;
  certificateCode: string;
  issuedAt?: string;
}

export type ProjectMilestoneStatus =
  | "aprobado"
  | "pendiente_evidencia"
  | "en_revision"
  | "bloqueado";

export interface EvidenceFileItem {
  id: string;
  name: string;
  sizeLabel: string;
  category: string;
}

export interface MicroProjectMilestone {
  id: string;
  order: number;
  title: string;
  amountCop: number;
  status: ProjectMilestoneStatus;
  deliverables: string[];
  approvedFiles?: string[];
  stellarTxHash?: string;
  submittedFiles?: EvidenceFileItem[];
  submittedNote?: string;
  submittedAt?: string;
}

export interface MicroProject {
  id: string;
  code: string;
  title: string;
  organizationName: string;
  municipality: string;
  actionLine: string;
  statusLabel: string;
  escrowLabel: string;
  subtitle: string;
  goalCop: number;
  raisedCop: number;
  releasedCop: number;
  nextDeliverableLabel: string;
  nextDeliverableSubtext: string;
  milestones: MicroProjectMilestone[];
}

export const MICRO_ORGANIZATION_PROFILE = {
  name: "Colectivo EcoManglar",
  territory: "Atlántico",
  municipality: "Puerto Colombia, Atlántico",
  sealCode: "RNV-2026-084",
  stellarCredentialHash: "G9RN...7X3A",
};

export const INITIAL_MICRO_COURSES: MicroCourse[] = [
  {
    id: "marketing_digital",
    title: "Marketing digital",
    shortTitle: "Marketing digital",
    description:
      "Estrategia de difusión comunitaria, fotografía responsable sin menores y visibilidad de impacto ambiental.",
    grade: 95,
    certificateCode: "CERT-MKT-041",
    issuedAt: "12 Ene 2026",
    lessons: [
      {
        id: "mkt-1",
        title: "Narrativa de impacto territorial",
        duration: "15 min",
        completed: true,
      },
      {
        id: "mkt-2",
        title: "Registro fotográfico ético (sin exponer menores)",
        duration: "20 min",
        completed: true,
      },
      {
        id: "mkt-3",
        title: "Redes sociales para organizaciones de base",
        duration: "18 min",
        completed: true,
      },
      {
        id: "mkt-4",
        title: "Evaluación práctica de comunicación",
        duration: "12 min",
        completed: true,
      },
    ],
  },
  {
    id: "formulacion",
    title: "Formulación de proyectos",
    shortTitle: "Formulación",
    description:
      "Estructuración técnica de propuestas, presupuestos realistas y metas verificables por hitos de desembolso.",
    grade: 92,
    certificateCode: "CERT-FRM-041",
    issuedAt: "24 Ene 2026",
    lessons: [
      {
        id: "frm-1",
        title: "Diagnóstico ambiental participativo",
        duration: "20 min",
        completed: true,
      },
      {
        id: "frm-2",
        title: "Objetivos medibles e indicadores de impacto",
        duration: "22 min",
        completed: true,
      },
      {
        id: "frm-3",
        title: "División de presupuesto en hitos de escrow",
        duration: "25 min",
        completed: true,
      },
      {
        id: "frm-4",
        title: "Definición de entregables y evidencias",
        duration: "18 min",
        completed: true,
      },
      {
        id: "frm-5",
        title: "Taller de validación de propuesta",
        duration: "15 min",
        completed: true,
      },
    ],
  },
  {
    id: "contabilidad",
    title: "Contabilidad",
    shortTitle: "Contabilidad",
    description:
      "Contabilidad básica, soportes de gasto válidos, conciliación de aportes y rendición de cuentas transparente.",
    certificateCode: "CERT-CNT-041",
    lessons: [
      {
        id: "cnt-1",
        title: "Control básico de ingresos y egresos comunitarios",
        duration: "18 min",
        completed: true,
      },
      {
        id: "cnt-2",
        title: "Facturas válidas y cuentas de cobro sin datos sensibles",
        duration: "20 min",
        completed: true,
      },
      {
        id: "cnt-3",
        title: "Presupuesto ejecutado vs. presupuesto planeado",
        duration: "15 min",
        completed: true,
      },
      {
        id: "cnt-4",
        title: "Preparación de soportes contables por hito",
        duration: "18 min",
        completed: false,
      },
      {
        id: "cnt-5",
        title: "Evaluación final de transparencia financiera",
        duration: "15 min",
        completed: false,
      },
    ],
  },
];

export const INITIAL_MICRO_PROJECTS: MicroProject[] = [
  {
    id: "pry-renova-018",
    code: "PRY-RENOVA-018",
    title: "Vivero comunitario de mangle rojo en Puerto Colombia",
    organizationName: "Colectivo EcoManglar",
    municipality: "Puerto Colombia, Atlántico",
    actionLine: "Conservación y educación ambiental",
    statusLabel: "En ejecución · Campaña financiada",
    escrowLabel: "Escrow protegido en Stellar",
    subtitle: "Aprobado por Fundación Reciclando Sonrisas · 1 de 3 hitos liberados",
    goalCop: 1000000,
    raisedCop: 1000000,
    releasedCop: 500000,
    nextDeliverableLabel: "Hito 2 · 28 Ene 2027",
    nextDeliverableSubtext: "Pendiente de evidencia",
    milestones: [
      {
        id: "hito-1",
        order: 1,
        title: "Hito 1 · Compra de insumos y adecuación del vivero",
        amountCop: 500000,
        status: "aprobado",
        deliverables: [
          "Facturas de compra de insumos",
          "Registro fotográfico de adecuación del vivero",
        ],
        approvedFiles: ["factura_insumos.pdf", "fotos_vivero.jpg"],
        stellarTxHash: "TX-9F4A...2B8C",
      },
      {
        id: "hito-2",
        order: 2,
        title: "Hito 2 · Jornada de siembra de 500 plántulas y taller comunitario",
        amountCop: 250000,
        status: "pendiente_evidencia",
        deliverables: [
          "Fotos de campo",
          "Acta de asistencia",
          "Recibos de gasto",
        ],
        submittedFiles: [
          {
            id: "ev-file-1",
            name: "jornada_siembra_mangle.jpg",
            sizeLabel: "2.4 MB",
            category: "Fotografía de campo",
          },
          {
            id: "ev-file-2",
            name: "lista_asistencia_taller.pdf",
            sizeLabel: "840 KB",
            category: "Acta comunitaria",
          },
          {
            id: "ev-file-3",
            name: "recibo_herramientas.pdf",
            sizeLabel: "410 KB",
            category: "Soporte contable",
          },
        ],
        submittedNote:
          "Se sembraron 520 plántulas de mangle rojo con la participación de 34 voluntarios del sector...",
      },
      {
        id: "hito-3",
        order: 3,
        title: "Hito 3 · Monitoreo de supervivencia e informe final",
        amountCop: 250000,
        status: "bloqueado",
        deliverables: [
          "Conteo de supervivencia al tercer mes",
          "Acta de cierre y reporte de impacto comunitario",
        ],
      },
    ],
  },
];

export function getCourseProgress(course: MicroCourse): {
  completedCount: number;
  totalCount: number;
  percent: number;
  isCompleted: boolean;
} {
  const totalCount = course.lessons.length;
  const completedCount = course.lessons.filter((l) => l.completed).length;
  const percent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return {
    completedCount,
    totalCount,
    percent,
    isCompleted: totalCount > 0 && completedCount === totalCount,
  };
}
