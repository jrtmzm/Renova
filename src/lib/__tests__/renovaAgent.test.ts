import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AGENT_UNAVAILABLE_MESSAGE,
  AgentConfigError,
  AgentUpstreamError,
  DEFAULT_GEMINI_MODEL,
  analyzeProjectProposal,
  buildMilestonesSummaryText,
  buildSystemInstruction,
  normalizeProposedMilestones,
  parseGeminiAnalysisJson,
} from "../renovaAgent.ts";

describe("buildSystemInstruction", () => {
  it("embeds Reciclando Sonrisas mission, real programs, and values", () => {
    const prompt = buildSystemInstruction();
    assert.match(prompt, /Reciclando Sonrisas/i);
    assert.match(prompt, /ECOVIDA/i);
    assert.match(prompt, /Trueques Ecológicos/i);
    assert.match(prompt, /medio ambiente/i);
    assert.match(prompt, /conciencia educacional/i);
  });
});

describe("normalizeProposedMilestones", () => {
  it("normalizes milestone sums to match target goalCop exactly", () => {
    const result = normalizeProposedMilestones(
      [
        {
          order: 1,
          title: "Compra de insumos",
          description: "Adquisición de semillas y herramientas",
          deliverable: "Factura y foto de materiales",
          dependsOn: "Inicio del proyecto",
          estimatedAmountCop: 600000,
        },
        {
          order: 2,
          title: "Talleres educativos",
          description: "4 talleres con estudiantes",
          deliverable: "Acta de asistencia y reporte",
          dependsOn: "Depende del Hito 1",
          estimatedAmountCop: 600000,
        },
      ],
      1_500_000,
    );

    const sum = result.reduce((acc, m) => acc + m.estimatedAmountCop, 0);
    assert.equal(sum, 1_500_000);
    assert.equal(result[0].order, 1);
    assert.equal(result[1].order, 2);
  });
});

describe("parseGeminiAnalysisJson", () => {
  it("parses valid environmental proposal and normalizes milestone totals", () => {
    const raw = JSON.stringify({
      isValid: true,
      alignmentSummary:
        "El proyecto integra educación ambiental práctica y cuidado del entorno.",
      feedback:
        "Tu propuesta encaja con Reciclando Sonrisas. Revisa y ajusta el borrador.",
      foundationValuesExplanation: "",
      suggestionsToAlign: [],
      formDraft: {
        name: "Colectivo Raíces del Caribe",
        contactEmail: "",
        actionLine: "Conservación y educación ambiental",
        estimatedGoalCop: 1500000,
        municipality: "Puerto Colombia",
        initiativeSummary:
          "Creación de una huerta escolar y talleres de reciclaje con 60 estudiantes.",
      },
      proposedMilestones: [
        {
          order: 1,
          title: "Insumos y compostera",
          description: "Compra de herramientas, tierra y semillas.",
          deliverable: "Factura sin PII y fotos de los insumos.",
          dependsOn: "Inicio del proyecto (sin dependencia previa)",
          estimatedAmountCop: 700000,
        },
        {
          order: 2,
          title: "Talleres vivenciales",
          description: "Ejecución de 4 talleres con estudiantes y familias.",
          deliverable: "Acta comunitaria y fotos del proceso sin menores.",
          dependsOn: "Depende del Hito 1 (contar con insumos)",
          estimatedAmountCop: 500000,
        },
        {
          order: 3,
          title: "Feria ambiental de cierre",
          description: "Socialización de aprendizajes con el colegio.",
          deliverable: "Reporte de cierre y registro de residuos aprovechados.",
          dependsOn: "Depende del Hito 2 (talleres completados)",
          estimatedAmountCop: 300000,
        },
      ],
      missingFieldsNote: "Agrega tu correo electrónico de contacto.",
    });

    const parsed = parseGeminiAnalysisJson(raw);
    assert.equal(parsed.isValid, true);
    assert.equal(parsed.formDraft?.name, "Colectivo Raíces del Caribe");
    assert.equal(parsed.proposedMilestones.length, 3);
    const total = parsed.proposedMilestones.reduce(
      (sum, m) => sum + m.estimatedAmountCop,
      0,
    );
    assert.equal(total, 1500000);
  });

  it("parses rejected non-environmental proposal and clears draft/milestones", () => {
    const raw = JSON.stringify({
      isValid: false,
      alignmentSummary:
        "La iniciativa no incluye componentes ambientales ni de educación ambiental.",
      feedback:
        "Agradecemos tu interés, pero esta propuesta está enfocada en un torneo deportivo sin componente ambiental o educativo.",
      foundationValuesExplanation:
        "En Fundación Reciclando Sonrisas trabajamos por la conciencia ambiental, la educación vivencial (como ECOVIDA) y la economía circular.",
      suggestionsToAlign: [
        "Integrar jornadas de limpieza y separación de residuos con pedagogía ambiental.",
      ],
      formDraft: null,
      proposedMilestones: [],
      missingFieldsNote: "",
    });

    const parsed = parseGeminiAnalysisJson(raw);
    assert.equal(parsed.isValid, false);
    assert.equal(parsed.formDraft, null);
    assert.deepEqual(parsed.proposedMilestones, []);
    assert.match(parsed.foundationValuesExplanation, /Reciclando Sonrisas/i);
  });
});

describe("analyzeProjectProposal", () => {
  it("throws AgentConfigError when GEMINI_API_KEY is missing", async () => {
    await assert.rejects(
      () =>
        analyzeProjectProposal(
          {
            description:
              "Queremos montar talleres de reciclaje y compostaje en un colegio público.",
          },
          { apiKey: "" },
        ),
      AgentConfigError,
    );
  });

  it("calls Gemini REST endpoint with default gemini-3.5-flash-lite model and x-goog-api-key header", async () => {
    let calledUrl = "";
    let calledApiKey = "";

    const mockFetch: typeof fetch = async (input, init) => {
      calledUrl = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calledApiKey = headers["x-goog-api-key"] || "";

      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      isValid: true,
                      alignmentSummary: "Alineado con economía circular.",
                      feedback: "Excelente propuesta ambiental.",
                      foundationValuesExplanation: "",
                      suggestionsToAlign: [],
                      formDraft: {
                        name: "Recicladores Unidos",
                        contactEmail: "",
                        actionLine: "Economía circular y reciclaje inclusivo",
                        estimatedGoalCop: 1000000,
                        municipality: "Soledad",
                        initiativeSummary:
                          "Instalación de puntos ecológicos y talleres de separación.",
                      },
                      proposedMilestones: [
                        {
                          order: 1,
                          title: "Puntos ecológicos",
                          description: "Compra e instalación de canecas.",
                          deliverable: "Factura y foto de puntos instalados.",
                          dependsOn: "Inicio del proyecto",
                          estimatedAmountCop: 600000,
                        },
                        {
                          order: 2,
                          title: "Jornada educativa",
                          description: "Capacitación a vecinos en 3R.",
                          deliverable: "Acta y registro de pesaje.",
                          dependsOn: "Depende del Hito 1",
                          estimatedAmountCop: 400000,
                        },
                      ],
                      missingFieldsNote: "Completa tu correo de contacto.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const { result, model } = await analyzeProjectProposal(
      {
        description:
          "Queremos instalar puntos ecológicos y capacitar vecinos en Soledad.",
      },
      { apiKey: "test-key", fetchImpl: mockFetch },
    );

    assert.equal(model, DEFAULT_GEMINI_MODEL);
    assert.match(calledUrl, /models\/gemini-3\.5-flash-lite:generateContent$/);
    assert.equal(calledApiKey, "test-key");
    assert.equal(result.isValid, true);
    assert.equal(result.proposedMilestones.length, 2);
  });

  it("automatically falls back to a secondary Flash model when the primary returns 503 high demand", async () => {
    const calledModels: string[] = [];

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      const match = url.match(/models\/([^:]+):generateContent/);
      const modelName = match ? decodeURIComponent(match[1]) : "";
      calledModels.push(modelName);

      if (modelName === "gemini-3.5-flash") {
        return new Response(
          JSON.stringify({
            error: {
              code: 503,
              message:
                "This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.",
              status: "UNAVAILABLE",
            },
          }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      isValid: true,
                      alignmentSummary: "Alineado con educación ambiental.",
                      feedback: "Borrador listo para revisión.",
                      foundationValuesExplanation: "",
                      suggestionsToAlign: [],
                      formDraft: {
                        name: "Huerta Viva",
                        contactEmail: "",
                        actionLine: "Conservación y educación ambiental",
                        estimatedGoalCop: 800000,
                        municipality: "Atlántico",
                        initiativeSummary: "Huerta comunitaria con talleres.",
                      },
                      proposedMilestones: [
                        {
                          order: 1,
                          title: "Insumos",
                          description: "Compra de semillas y tierra.",
                          deliverable: "Factura y foto.",
                          dependsOn: "Inicio",
                          estimatedAmountCop: 400000,
                        },
                        {
                          order: 2,
                          title: "Talleres",
                          description: "Jornadas educativas.",
                          deliverable: "Acta comunitaria.",
                          dependsOn: "Depende del Hito 1",
                          estimatedAmountCop: 400000,
                        },
                      ],
                      missingFieldsNote: "Agrega tu correo.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const { result, model } = await analyzeProjectProposal(
      {
        description:
          "Queremos construir una huerta escolar comunitaria con talleres de reciclaje.",
      },
      {
        apiKey: "test-key",
        model: "gemini-3.5-flash",
        fallbackModels: ["gemini-3.5-flash-lite"],
        fetchImpl: mockFetch,
        sleepImpl: async () => undefined,
      },
    );

    assert.deepEqual(calledModels, [
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
    ]);
    assert.equal(model, "gemini-3.5-flash-lite");
    assert.equal(result.isValid, true);
  });

  it("returns friendly Spanish unavailable message when all models fail with 503 high demand", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          error: {
            code: 503,
            message:
              "This model is currently experiencing high demand. Spikes in demand are usually temporary.",
            status: "UNAVAILABLE",
          },
        }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      );

    await assert.rejects(
      () =>
        analyzeProjectProposal(
          {
            description:
              "Queremos hacer jornadas de limpieza de playas con educación ambiental.",
          },
          {
            apiKey: "test-key",
            model: "gemini-3.5-flash",
            fallbackModels: ["gemini-3.5-flash-lite"],
            fetchImpl: mockFetch,
            sleepImpl: async () => undefined,
          },
        ),
      (err: unknown) => {
        assert.ok(err instanceof AgentUpstreamError);
        assert.equal(err.code, "AGENT_UNAVAILABLE");
        assert.equal(err.status, 503);
        assert.equal(err.message, AGENT_UNAVAILABLE_MESSAGE);
        assert.doesNotMatch(err.message, /high demand/i);
        return true;
      },
    );
  });
});

describe("buildMilestonesSummaryText", () => {
  it("appends formatted milestone list without duplicating previous milestone block", () => {
    const first = buildMilestonesSummaryText("Proyecto escolar ambiental.", [
      {
        order: 1,
        title: "Insumos",
        description: "Compra",
        deliverable: "Factura",
        dependsOn: "Inicio",
        estimatedAmountCop: 500000,
      },
    ]);
    const second = buildMilestonesSummaryText(first, [
      {
        order: 1,
        title: "Insumos actualizados",
        description: "Compra",
        deliverable: "Factura nueva",
        dependsOn: "Inicio",
        estimatedAmountCop: 600000,
      },
    ]);

    assert.equal(second.split("Hitos preliminares:").length - 1, 1);
    assert.match(second, /Insumos actualizados/);
  });
});
