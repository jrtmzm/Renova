import { z } from "zod";
import type { ProposedMilestone } from "./types.ts";

export const ACTION_LINES = [
  "Conservación y educación ambiental",
  "Economía circular y reciclaje inclusivo",
  "Turismo sostenible y patrimonio",
  "Desarrollo territorial y artesanías",
] as const;

export type ActionLine = (typeof ACTION_LINES)[number];

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export const DEFAULT_GEMINI_FALLBACK_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
] as const;

export const AGENT_UNAVAILABLE_MESSAGE =
  "El agente no está funcionando en estos momentos por alta demanda temporal del servicio. Por favor intenta de nuevo en unos minutos o diligencia el formulario manualmente.";

export const FOUNDATION_VALUES = [
  {
    title: "Conciencia y cuidado del medio ambiente",
    description:
      "Proteger ecosistemas, recuperar entornos y reducir residuos como base del bienestar colectivo.",
  },
  {
    title: "Educación ambiental vivencial",
    description:
      "Aprender haciendo con metodologías creativas y lúdicas para niños, jóvenes, colegios y comunidades.",
  },
  {
    title: "Empatía y liderazgo comunitario",
    description:
      "Acompañar a las comunidades para que sean protagonistas y guardianas de sus propias soluciones sostenibles.",
  },
  {
    title: "Economía circular y acción medible",
    description:
      "Convertir buenas intenciones en resultados verificables, impulsando las 3R y la dignificación de recicladores de oficio.",
  },
  {
    title: "Trabajo en red y transparencia",
    description:
      "Articular aliados, voluntarios y organizaciones locales con rendición de cuentas clara por hitos.",
  },
] as const;

export const ProposedMilestoneSchema = z.object({
  order: z.number().int().min(1).max(10),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(1000),
  deliverable: z.string().trim().min(1).max(600),
  dependsOn: z.string().trim().min(1).max(400),
  estimatedAmountCop: z.number().nonnegative(),
});

export const ProposalFormDraftSchema = z.object({
  name: z.string().trim().max(160),
  contactEmail: z.string().trim().max(160),
  actionLine: z.enum(ACTION_LINES),
  estimatedGoalCop: z.number().nonnegative(),
  municipality: z.string().trim().max(120),
  initiativeSummary: z.string().trim().max(2500),
});

export const AgentAnalysisResultSchema = z.object({
  isValid: z.boolean(),
  alignmentSummary: z.string().trim().max(1500).default(""),
  feedback: z.string().trim().min(1).max(3000),
  foundationValuesExplanation: z.string().trim().max(3000).default(""),
  suggestionsToAlign: z.array(z.string().trim().min(1).max(600)).max(6).default([]),
  formDraft: ProposalFormDraftSchema.nullable().optional(),
  proposedMilestones: z.array(ProposedMilestoneSchema).max(6).default([]),
  missingFieldsNote: z.string().trim().max(800).default(""),
});

export type ProposalFormDraft = z.infer<typeof ProposalFormDraftSchema>;
export type AgentAnalysisResult = z.infer<typeof AgentAnalysisResultSchema>;

export const AgentHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2500),
});

export const AnalyzeProposalRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(12, "Cuéntanos un poco más sobre tu proyecto (mínimo 12 caracteres).")
    .max(3000, "La descripción no puede superar los 3.000 caracteres."),
  history: z.array(AgentHistoryItemSchema).max(10).optional(),
  currentDraft: z
    .object({
      name: z.string().max(120).optional(),
      contactEmail: z.string().max(160).optional(),
      actionLine: z.string().max(120).optional(),
      estimatedGoalCop: z.union([z.number(), z.string()]).optional(),
      initiativeSummary: z.string().max(2000).optional(),
      proposedMilestones: z.array(ProposedMilestoneSchema).max(6).optional(),
    })
    .optional(),
});

export type AnalyzeProposalRequest = z.infer<typeof AnalyzeProposalRequestSchema>;

export type AgentErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "AGENT_UNAVAILABLE"
  | "INVALID_RESPONSE";

export class AgentConfigError extends Error {
  readonly code: AgentErrorCode = "MISSING_API_KEY";
  constructor(message: string) {
    super(message);
    this.name = "AgentConfigError";
  }
}

export class AgentUpstreamError extends Error {
  readonly status: number;
  readonly code: AgentErrorCode;
  constructor(
    message: string,
    status = 503,
    code: AgentErrorCode = "AGENT_UNAVAILABLE",
  ) {
    super(message);
    this.name = "AgentUpstreamError";
    this.status = status;
    this.code = code;
  }
}

export function buildSystemInstruction(): string {
  return `Eres el Asistente de Postulación RENOVA de la Fundación Reciclando Sonrisas (https://reciclandosonrisas.com/), una organización socioambiental con sede en el departamento del Atlántico, Colombia, que trabaja desde 2016 transformando territorios.

=== IDENTIDAD, PROYECTOS REALES Y VALORES DE FUNDACIÓN RECICLANDO SONRISAS ===
Misión: Transformar la conciencia ambiental y los territorios desde la base comunitaria a través de la educación ambiental vivencial, la economía circular y la participación ciudadana activa, convirtiendo entornos vulnerables en oportunidades de bienestar colectivo.

Proyectos y programas emblemáticos de referencia:
1. Programa ECOVIDA: espacios pedagógicos y lúdicos donde niños, jóvenes y colegios aprenden de forma práctica sobre economía circular, las 3R y cuidado del entorno.
2. Trueques Ecológicos: dinámicas comunitarias para incentivar la separación y correcta gestión de residuos aprovechables.
3. Jornadas de Limpieza de Playas y Entornos: recuperación territorial de ecosistemas locales con métricas verificables (más de 18 toneladas de residuos recuperados).
4. CoCreación de Soluciones Sostenibles e Impulso de Iniciativas Verdes: apoyo a micro-fundaciones, colectivos comunitarios, recicladores de oficio, turismo sostenible, artesanías con materiales recuperados y brigadas educativas ambientales (como colectivos juveniles o infantiles que combinan cultura, educación y recolección de residuos).

Valores institucionales:
- Conciencia y cuidado del medio ambiente: el respeto por la naturaleza y los ecosistemas como eje central.
- Educación ambiental y conciencia educacional: aprender haciendo mediante talleres, actividades comunitarias y pedagogía territorial.
- Empatía y liderazgo local: empoderar a las comunidades para que lideren sus propias soluciones.
- Economía circular y acción medible: sostenibilidad práctica con resultados concretos y verificables.
- Trabajo en red y transparencia: cooperación solidaria y rendición de cuentas clara por hitos.

=== TU ROL Y REGLAS DE DECISIÓN ===
Recibes la descripción del proyecto de una micro-fundación o colectivo comunitario (y opcionalmente ajustes posteriores del usuario sobre un borrador existente).

PASO 1 — EVALUACIÓN DE PERTINENCIA (isValid):
Decide con rigor pero con calidez si el proyecto encaja con los lineamientos de Fundación Reciclando Sonrisas:
- ES VÁLIDO (isValid = true) cuando el proyecto tiene un propósito claro y genuino de conciencia y cuidado del medio ambiente, educación ambiental / conciencia educacional ligada a sostenibilidad o comunidad ecológica, economía circular, reciclaje inclusivo, conservación de ecosistemas, ecoturismo o desarrollo territorial sostenible.
- NO ES VÁLIDO (isValid = false) cuando la propuesta NO está relacionada con el cuidado del medio ambiente ni con la conciencia educacional-ambiental (por ejemplo: un negocio privado sin impacto ambiental/educativo, fiesta o evento puramente recreativo, campaña política/religiosa, compra de artículos personales, infraestructura ajena a lo ambiental/educativo, o cualquier causa respetable pero fuera del foco socioambiental y educativo de la fundación).

PASO 2A — SI NO ES VÁLIDO (isValid = false):
- Redacta "feedback" con un tono cercano, respetuoso, empático y constructivo explicando claramente por qué esta propuesta no cumple con los lineamientos de Reciclando Sonrisas.
- En "foundationValuesExplanation", explica los valores de Fundación Reciclando Sonrisas y menciona brevemente ejemplos de proyectos afines (como ECOVIDA, Trueques Ecológicos o Jornadas de Limpieza y Educación Ambiental).
- En "suggestionsToAlign", ofrece 2 o 3 ideas concretas y amables de cómo la organización podría enfocar una futura iniciativa si desea integrar cuidado del medio ambiente o educación ambiental comunitaria.
- Deja "formDraft" en null y "proposedMilestones" como arreglo vacío [].

PASO 2B — SI SÍ ES VÁLIDO (isValid = true):
- En "alignmentSummary", explica brevemente (1-2 frases) por qué el proyecto se alinea con la misión de Reciclando Sonrisas.
- En "feedback", felicita cordialmente al colectivo e indícale que prellenaste el formulario y preparaste un boceto preliminar de hitos para que lo revise y ajuste si algo no coincide con su realidad.
- Completa "formDraft" para prellenar el formulario de postulación:
  - "name": usa el nombre de la micro-fundación/colectivo si lo mencionó; si no lo mencionó, sugiere un nombre descriptivo breve (ej. "Colectivo Huerta Viva") o deja "" si no hay pista suficiente.
  - "contactEmail": SOLO colócalo si el usuario escribió un correo explícitamente; si no, deja "". Nunca inventes correos.
  - "actionLine": elige EXACTAMENTE una de estas 4 opciones exactas:
    - "Conservación y educación ambiental"
    - "Economía circular y reciclaje inclusivo"
    - "Turismo sostenible y patrimonio"
    - "Desarrollo territorial y artesanías"
  - "estimatedGoalCop": número entero en pesos colombianos (COP). Si el usuario indicó un presupuesto, respétalo exactamente; si no lo indicó, propone una meta realista y austera para una micro-fundación en Colombia (mínimo 200000 COP, en múltiplos de 50000) según lo descrito.
  - "municipality": municipio o territorio mencionado (por defecto "Atlántico" si no se especificó).
  - "initiativeSummary": texto claro y listo para el campo "Resumen de la iniciativa e hitos propuestos" (3 a 6 líneas), resumiendo el objetivo socioambiental y las fases principales.
- Diseña "proposedMilestones" (entre 2 y 4 hitos secuenciales):
  - Analiza qué actividades o procesos descritos por la micro-fundación dependen unos de otros; cada fase con entregable verificable y dependencia lógica constituye un hito.
  - Cada hito debe incluir:
    - "order": 1, 2, 3...
    - "title": título claro y conciso (ej. "Adquisición de insumos y herramientas").
    - "description": qué ejecutará el colectivo en este hito.
    - "deliverable": evidencia concreta verificable (facturas, fotos del espacio o materiales, actas o registro de pesaje — recuerda NO exigir fotos que expongan rostros de menores ni datos personales públicos).
    - "dependsOn": explica explícitamente la dependencia (ej. "Inicio del proyecto (sin dependencia previa)" para el Hito 1; "Depende del Hito 1 (contar con los insumos y materiales)" para el Hito 2, etc.).
    - "estimatedAmountCop": presupuesto parcial en COP (entero positivo). La suma de todos los "estimatedAmountCop" DEBE ser exactamente igual a "formDraft.estimatedGoalCop".
- En "missingFieldsNote", indica brevemente qué datos faltaron en el relato y conviene revisar o completar en el formulario (por ejemplo, correo electrónico de contacto, nombre oficial o confirmación del presupuesto).

=== REGLAS DE PRIVACIDAD Y ESTILO ===
- Responde SIEMPRE en español claro, cercano y respetuoso (sin tecnicismos innecesarios).
- Nunca inventes datos personales (correos, teléfonos, cédulas).
- Si el usuario envía un mensaje de seguimiento pidiendo ajustar montos, nombres o hitos de un borrador existente, aplica sus cambios conservando lo demás coherente.`;
}

export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isValid: { type: "BOOLEAN" },
    alignmentSummary: { type: "STRING" },
    feedback: { type: "STRING" },
    foundationValuesExplanation: { type: "STRING" },
    suggestionsToAlign: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    formDraft: {
      type: "OBJECT",
      nullable: true,
      properties: {
        name: { type: "STRING" },
        contactEmail: { type: "STRING" },
        actionLine: {
          type: "STRING",
          enum: [...ACTION_LINES],
        },
        estimatedGoalCop: { type: "NUMBER" },
        municipality: { type: "STRING" },
        initiativeSummary: { type: "STRING" },
      },
      required: [
        "name",
        "contactEmail",
        "actionLine",
        "estimatedGoalCop",
        "municipality",
        "initiativeSummary",
      ],
    },
    proposedMilestones: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          order: { type: "INTEGER" },
          title: { type: "STRING" },
          description: { type: "STRING" },
          deliverable: { type: "STRING" },
          dependsOn: { type: "STRING" },
          estimatedAmountCop: { type: "NUMBER" },
        },
        required: [
          "order",
          "title",
          "description",
          "deliverable",
          "dependsOn",
          "estimatedAmountCop",
        ],
      },
    },
    missingFieldsNote: { type: "STRING" },
  },
  required: [
    "isValid",
    "alignmentSummary",
    "feedback",
    "foundationValuesExplanation",
    "suggestionsToAlign",
    "proposedMilestones",
    "missingFieldsNote",
  ],
};

/**
 * Ensures milestone numbering is sequential (1..N) and sums cleanly to goalCop
 * whenever a positive goalCop is available.
 */
export function normalizeProposedMilestones(
  milestones: ProposedMilestone[],
  goalCop: number,
): ProposedMilestone[] {
  if (milestones.length === 0) return [];

  const ordered = milestones.map((m, idx) => ({
    ...m,
    order: idx + 1,
    estimatedAmountCop: Math.max(0, Math.round(m.estimatedAmountCop || 0)),
  }));

  const target = Math.round(goalCop);
  if (!Number.isFinite(target) || target <= 0) {
    return ordered;
  }

  const currentSum = ordered.reduce((acc, m) => acc + m.estimatedAmountCop, 0);
  if (currentSum === target && ordered.every((m) => m.estimatedAmountCop > 0)) {
    return ordered;
  }

  if (currentSum <= 0) {
    const base = Math.floor(target / ordered.length / 1000) * 1000;
    let remaining = target;
    return ordered.map((m, idx) => {
      if (idx === ordered.length - 1) {
        return { ...m, estimatedAmountCop: Math.max(1000, remaining) };
      }
      const share = Math.max(1000, base);
      remaining -= share;
      return { ...m, estimatedAmountCop: share };
    });
  }

  // Proportionally scale milestones so they sum exactly to target.
  let allocated = 0;
  return ordered.map((m, idx) => {
    if (idx === ordered.length - 1) {
      const rest = Math.max(1000, target - allocated);
      return { ...m, estimatedAmountCop: rest };
    }
    const scaled = Math.max(
      1000,
      Math.round((m.estimatedAmountCop / currentSum) * target / 1000) * 1000,
    );
    const maxAllowed = Math.max(
      1000,
      target - allocated - (ordered.length - 1 - idx) * 1000,
    );
    const finalAmount = Math.min(scaled, maxAllowed);
    allocated += finalAmount;
    return { ...m, estimatedAmountCop: finalAmount };
  });
}

export function buildMilestonesSummaryText(
  baseSummary: string,
  milestones: ProposedMilestone[],
): string {
  const cleanedBase = baseSummary.split("\n\nHitos preliminares:")[0].trim();
  if (milestones.length === 0) return cleanedBase;

  const lines = milestones.map((m, idx) => {
    const amountLabel = new Intl.NumberFormat("es-CO", {
      maximumFractionDigits: 0,
    }).format(Math.round(m.estimatedAmountCop || 0));
    return `Hito ${idx + 1}: ${m.title} ($${amountLabel} COP) — Entregable: ${m.deliverable}.`;
  });

  return `${cleanedBase}\n\nHitos preliminares:\n${lines.join("\n")}`;
}

export function buildUserPromptText(input: AnalyzeProposalRequest): string {
  const parts: string[] = [];

  if (input.currentDraft) {
    parts.push(
      `Estado actual del borrador en el formulario (tenlo en cuenta si el usuario pide ajustes):\n${JSON.stringify(
        input.currentDraft,
        null,
        2,
      )}`,
    );
  }

  parts.push(`Descripción o solicitud de la micro-fundación:\n${input.description}`);
  return parts.join("\n\n");
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function matchActionLine(raw: unknown): ActionLine {
  if (typeof raw !== "string") return ACTION_LINES[0];
  const normalized = raw.trim().toLowerCase();
  const exact = ACTION_LINES.find((line) => line.toLowerCase() === normalized);
  if (exact) return exact;
  if (normalized.includes("circular") || normalized.includes("reciclaje")) {
    return ACTION_LINES[1];
  }
  if (normalized.includes("turismo") || normalized.includes("patrimonio")) {
    return ACTION_LINES[2];
  }
  if (normalized.includes("territorial") || normalized.includes("artesan")) {
    return ACTION_LINES[3];
  }
  return ACTION_LINES[0];
}

export function parseGeminiAnalysisJson(rawText: string): AgentAnalysisResult {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "");

  const parsedRaw = JSON.parse(cleaned) as Record<string, unknown>;
  const isValid = Boolean(parsedRaw?.isValid);

  const rawSuggestions = Array.isArray(parsedRaw?.suggestionsToAlign)
    ? parsedRaw.suggestionsToAlign
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 600))
        .slice(0, 6)
    : [];

  const sanitizedInput: Record<string, unknown> = {
    isValid,
    alignmentSummary:
      typeof parsedRaw?.alignmentSummary === "string"
        ? parsedRaw.alignmentSummary.trim().slice(0, 1500)
        : "",
    feedback:
      typeof parsedRaw?.feedback === "string" && parsedRaw.feedback.trim()
        ? parsedRaw.feedback.trim().slice(0, 3000)
        : isValid
          ? "Tu proyecto se alinea con Fundación Reciclando Sonrisas. Revisa y ajusta el borrador."
          : "Esta propuesta no se alinea actualmente con el enfoque ambiental y educativo de Fundación Reciclando Sonrisas.",
    foundationValuesExplanation:
      typeof parsedRaw?.foundationValuesExplanation === "string"
        ? parsedRaw.foundationValuesExplanation.trim().slice(0, 3000)
        : "",
    suggestionsToAlign: rawSuggestions,
    missingFieldsNote:
      typeof parsedRaw?.missingFieldsNote === "string"
        ? parsedRaw.missingFieldsNote.trim().slice(0, 800)
        : "",
    formDraft: null,
    proposedMilestones: [],
  };

  if (isValid && parsedRaw?.formDraft && typeof parsedRaw.formDraft === "object") {
    const draftObj = parsedRaw.formDraft as Record<string, unknown>;
    sanitizedInput.formDraft = {
      name: typeof draftObj.name === "string" ? draftObj.name.trim().slice(0, 160) : "",
      contactEmail:
        typeof draftObj.contactEmail === "string"
          ? draftObj.contactEmail.trim().slice(0, 160)
          : "",
      actionLine: matchActionLine(draftObj.actionLine),
      estimatedGoalCop:
        typeof draftObj.estimatedGoalCop === "number" &&
        Number.isFinite(draftObj.estimatedGoalCop)
          ? Math.max(0, Math.round(draftObj.estimatedGoalCop))
          : 0,
      municipality:
        typeof draftObj.municipality === "string" && draftObj.municipality.trim()
          ? draftObj.municipality.trim().slice(0, 120)
          : "Atlántico",
      initiativeSummary:
        typeof draftObj.initiativeSummary === "string"
          ? draftObj.initiativeSummary.trim().slice(0, 2500)
          : "",
    };
  }

  if (isValid && Array.isArray(parsedRaw?.proposedMilestones)) {
    sanitizedInput.proposedMilestones = parsedRaw.proposedMilestones
      .slice(0, 6)
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === "object"))
      .map((m, idx) => ({
        order: idx + 1,
        title:
          typeof m.title === "string" && m.title.trim()
            ? m.title.trim().slice(0, 200)
            : `Hito ${idx + 1}`,
        description:
          typeof m.description === "string" && m.description.trim()
            ? m.description.trim().slice(0, 1000)
            : "Fase operativa del proyecto.",
        deliverable:
          typeof m.deliverable === "string" && m.deliverable.trim()
            ? m.deliverable.trim().slice(0, 600)
            : "Soporte verificable del entregable.",
        dependsOn:
          typeof m.dependsOn === "string" && m.dependsOn.trim()
            ? m.dependsOn.trim().slice(0, 400)
            : idx === 0
              ? "Inicio del proyecto (sin dependencia previa)"
              : `Depende del Hito ${idx}`,
        estimatedAmountCop:
          typeof m.estimatedAmountCop === "number" &&
          Number.isFinite(m.estimatedAmountCop)
            ? Math.max(0, Math.round(m.estimatedAmountCop))
            : 0,
      }));
  }

  const validated = AgentAnalysisResultSchema.parse(sanitizedInput);

  if (!validated.isValid) {
    return {
      ...validated,
      formDraft: null,
      proposedMilestones: [],
    };
  }

  const goalCop =
    validated.formDraft && validated.formDraft.estimatedGoalCop >= 50000
      ? Math.round(validated.formDraft.estimatedGoalCop)
      : Math.max(
          200000,
          validated.proposedMilestones.reduce(
            (acc, m) => acc + Math.round(m.estimatedAmountCop || 0),
            0,
          ),
        );

  const normalizedMilestones = normalizeProposedMilestones(
    validated.proposedMilestones,
    goalCop,
  );

  return {
    ...validated,
    formDraft: validated.formDraft
      ? {
          ...validated.formDraft,
          estimatedGoalCop: goalCop,
        }
      : null,
    proposedMilestones: normalizedMilestones,
  };
}

function isTransientCapacityError(
  status: number,
  apiMessage?: string,
): boolean {
  if ([429, 500, 502, 503, 504].includes(status)) return true;
  if (!apiMessage) return false;
  return /high demand|overloaded|unavailable|try again later|temporar|capacity|resource_exhausted/i.test(
    apiMessage,
  );
}

export function resolveModelCandidates(
  primaryModel: string,
  customFallbacks?: string[],
): string[] {
  const envFallbacks = (process.env.GEMINI_FALLBACK_MODELS ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  const fallbackList =
    customFallbacks !== undefined
      ? customFallbacks
      : envFallbacks.length > 0
        ? envFallbacks
        : [...DEFAULT_GEMINI_FALLBACK_MODELS];

  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const candidate of [primaryModel, ...fallbackList]) {
    const normalized = candidate.trim();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    ordered.push(normalized);
  }

  return ordered;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export async function analyzeProjectProposal(
  input: AnalyzeProposalRequest,
  options?: {
    apiKey?: string;
    model?: string;
    fallbackModels?: string[];
    fetchImpl?: typeof fetch;
    sleepImpl?: (ms: number) => Promise<void>;
    timeoutMs?: number;
  },
): Promise<{ result: AgentAnalysisResult; model: string }> {
  const apiKey = (options?.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  const primaryModel =
    (options?.model ?? process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL).trim() ||
    DEFAULT_GEMINI_MODEL;

  if (!apiKey) {
    throw new AgentConfigError(
      "Falta configurar la variable de entorno GEMINI_API_KEY en tu archivo .env.local para activar el asistente con Gemini.",
    );
  }

  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> =
    [];

  if (input.history && input.history.length > 0) {
    for (const item of input.history) {
      contents.push({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.content }],
      });
    }
  }

  contents.push({
    role: "user",
    parts: [{ text: buildUserPromptText(input) }],
  });

  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: buildSystemInstruction() }],
    },
    contents,
    generationConfig: {
      temperature: 0.3,
      responseMimeType: "application/json",
      responseSchema: GEMINI_RESPONSE_SCHEMA,
    },
  });

  const fetchFn = options?.fetchImpl ?? fetch;
  const sleepFn = options?.sleepImpl ?? defaultSleep;
  const timeoutMs = options?.timeoutMs ?? 12000;
  const candidates = resolveModelCandidates(
    primaryModel,
    options?.fallbackModels,
  );

  let sawAuthError = false;
  let sawInvalidResponse = false;

  for (let i = 0; i < candidates.length; i++) {
    const candidateModel = candidates[i];
    // If there are fallback models available, fail over promptly instead of stalling on a congested model.
    const maxAttemptsForModel = candidates.length === 1 ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttemptsForModel; attempt++) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        candidateModel,
      )}:generateContent`;

      let response: Response;
      try {
        const signal =
          typeof AbortSignal !== "undefined" &&
          typeof AbortSignal.timeout === "function"
            ? AbortSignal.timeout(timeoutMs)
            : undefined;

        response = await fetchFn(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: requestBody,
          ...(signal ? { signal } : {}),
        });
      } catch (networkErr) {
        console.warn(
          `[renovaAgent] Error de red/timeout con modelo "${candidateModel}" (intento ${attempt}):`,
          networkErr instanceof Error ? networkErr.message : String(networkErr),
        );
        if (attempt < maxAttemptsForModel) {
          await sleepFn(600);
          continue;
        }
        break;
      }

      const payload = (await response
        .json()
        .catch(() => null)) as GeminiGenerateContentResponse | null;

      if (!response.ok) {
        const apiMessage = payload?.error?.message;
        console.warn(
          `[renovaAgent] Modelo "${candidateModel}" respondió HTTP ${response.status} (intento ${attempt}): ${apiMessage || "sin detalle"}`,
        );

        if (response.status === 401 || response.status === 403) {
          sawAuthError = true;
          break;
        }

        if (response.status === 404) {
          // Model not available for this account/region: try next fallback immediately.
          break;
        }

        if (isTransientCapacityError(response.status, apiMessage)) {
          if (attempt < maxAttemptsForModel) {
            await sleepFn(700);
            continue;
          }
          // Try next fallback model after a brief pause.
          if (i < candidates.length - 1) {
            await sleepFn(250);
          }
          break;
        }

        // Other non-retryable 4xx (e.g., 400 invalid argument for a specific model) -> try fallback
        break;
      }

      const rawText = payload?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();

      if (!rawText) {
        sawInvalidResponse = true;
        break;
      }

      try {
        const result = parseGeminiAnalysisJson(rawText);
        return { result, model: candidateModel };
      } catch (parseErr) {
        console.warn(
          `[renovaAgent] Respuesta inválida de "${candidateModel}":`,
          parseErr instanceof Error ? parseErr.message : String(parseErr),
        );
        sawInvalidResponse = true;
        break;
      }
    }

    if (sawAuthError) {
      throw new AgentUpstreamError(
        "El agente no está funcionando en estos momentos por un problema de autenticación con Gemini API. Verifica GEMINI_API_KEY en tu archivo .env.local.",
        401,
        "INVALID_API_KEY",
      );
    }
  }

  if (sawInvalidResponse) {
    throw new AgentUpstreamError(
      "El agente no está funcionando correctamente en estos momentos. Intenta describir tu proyecto con un poco más de detalle o completa el formulario manualmente.",
      502,
      "INVALID_RESPONSE",
    );
  }

  throw new AgentUpstreamError(
    AGENT_UNAVAILABLE_MESSAGE,
    503,
    "AGENT_UNAVAILABLE",
  );
}
