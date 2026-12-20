"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import { type EvidenceSubmission, formatCop } from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;

const COL_DIVIDER_TH =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-px before:bg-light-outline-variant";

const COL_DIVIDER_TD =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-8 before:w-px before:bg-light-outline-variant";

type SortField =
  | "organization"
  | "milestoneLabel"
  | "milestoneNum"
  | "amountToReleaseCop";

type SortDirection = "asc" | "desc";
type EvidenceFilter = "todas" | "pendiente" | "aprobada" | "correccion";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getMilestoneNumber(ev: EvidenceSubmission): number {
  const match = ev.milestoneLabel.match(/Hito\s+(\d+)/i);
  if (match) return Number(match[1]);
  return Math.max(1, ev.totalMilestones - ev.remainingMilestones);
}

function getAttachmentMeta(filename: string) {
  const lower = filename.toLowerCase();
  const isImage = /\.(jpg|jpeg|png|webp)$/.test(lower);
  if (isImage) {
    return {
      kind: "image" as const,
      typeLabel: "Registro fotográfico",
      summary:
        "Evidencia visual de entrega de insumos, montaje en campo o jornada comunitaria.",
    };
  }
  if (lower.includes("cotizacion")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Cotización de proveedor",
      summary:
        "Documento de cotización formal con desglose de ítems, cantidades y valor total.",
    };
  }
  if (lower.includes("contrato-garantias")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Contrato de garantías",
      summary:
        "Respaldo formal firmado para desembolso por adelantado sujeto a cumplimiento de entregables.",
    };
  }
  if (lower.includes("factura")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Factura de compra",
      summary:
        "Soporte contable emitido por el proveedor con NIT, fecha y detalle de compra.",
    };
  }
  if (lower.includes("acta")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Acta comunitaria",
      summary:
        "Registro firmado por líderes comunitarios y participantes validando la actividad.",
    };
  }
  return {
    kind: "pdf" as const,
    typeLabel: "Documento de soporte",
    summary:
      "Archivo adjunto cargado por la organización para auditoría de la fundación.",
  };
}

export default function EvidenciasPage() {
  const { evidences, decideEvidence } = useFoundationStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<EvidenceFilter>("todas");
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [confirmingDisburseId, setConfirmingDisburseId] = useState<
    string | null
  >(null);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(
    null,
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(
        field === "organization" || field === "milestoneLabel" ? "asc" : "desc",
      );
    }
    setPage(1);
  };

  const filteredAndSortedEvidences = useMemo(() => {
    const query = normalizeText(searchQuery.trim());
    const filtered = evidences.filter((ev) => {
      if (statusFilter !== "todas" && ev.status !== statusFilter) return false;
      if (!query) return true;
      return (
        normalizeText(ev.organization).includes(query) ||
        normalizeText(ev.milestoneLabel).includes(query) ||
        normalizeText(ev.campaignTitle).includes(query)
      );
    });

    if (!sortField) return filtered;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "organization") {
        cmp = a.organization.localeCompare(b.organization, "es");
      } else if (sortField === "milestoneLabel") {
        cmp = a.milestoneLabel.localeCompare(b.milestoneLabel, "es");
      } else if (sortField === "milestoneNum") {
        cmp =
          getMilestoneNumber(a) - getMilestoneNumber(b) ||
          a.totalMilestones - b.totalMilestones;
      } else {
        cmp = a.amountToReleaseCop - b.amountToReleaseCop;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [evidences, searchQuery, statusFilter, sortField, sortDir]);

  const totalItems = filteredAndSortedEvidences.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleEvidences = filteredAndSortedEvidences.slice(
    startIndex,
    startIndex + pageSize,
  );

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return (
        <ArrowUpDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
      );
    }
    return sortDir === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
    ) : (
      <ArrowDown
        className="w-3.5 h-3.5 text-light-primary"
        aria-hidden="true"
      />
    );
  };
  const [selectedAttachment, setSelectedAttachment] = useState<string | null>(
    null,
  );
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const selectedEvidence =
    evidences.find((e) => e.id === selectedEvidenceId) ?? null;

  const openEvidenceModal = (
    ev: EvidenceSubmission,
    triggerEl?: HTMLButtonElement | null,
  ) => {
    if (triggerEl) {
      openerRef.current = triggerEl;
    }
    setSelectedEvidenceId(ev.id);
    setSelectedAttachment(ev.attachments[0] ?? null);
  };

  const closeModal = () => {
    setSelectedEvidenceId(null);
    setSelectedAttachment(null);
    window.requestAnimationFrame(() => {
      openerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!selectedEvidenceId) return;

    const dialogEl = dialogRef.current;
    const focusables = dialogEl?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedEvidenceId(null);
        setSelectedAttachment(null);
        window.requestAnimationFrame(() => {
          openerRef.current?.focus();
        });
        return;
      }

      if (e.key === "Tab" && dialogEl) {
        const items = Array.from(
          dialogEl.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEvidenceId]);

  const handleDecision = (
    id: string,
    nextStatus: "aprobada" | "correccion",
  ) => {
    decideEvidence(id, nextStatus);
    setConfirmingDisburseId(null);
  };

  const activeAttachment =
    selectedAttachment ?? selectedEvidence?.attachments[0] ?? null;
  const activeMeta = activeAttachment
    ? getAttachmentMeta(activeAttachment)
    : null;

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            Etapas 4 y 5 · Evidencias, liberación y transparencia
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Revisión de evidencias y pagos
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Verifica los soportes cargados por cada organización local. Al
            aprobar la evidencia, se libera el monto del hito y se actualiza el
            Portal de transparencia.
          </p>
        </div>

        <Link
          href="/#transparencia"
          className="inline-flex items-center gap-2 rounded-full border border-light-outline text-light-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span>Ir al portal de transparencia</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            name="search-evidences"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por organización o hito..."
            aria-label="Buscar por organización o hito"
            className="w-full rounded-full border border-light-outline-variant bg-light-surface pl-10 pr-9 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPage(1);
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Filtrar pagos por estado"
          className="flex flex-wrap items-center gap-gutter-xs"
        >
          {(
            [
              { id: "todas", label: "Todas" },
              { id: "pendiente", label: "Pendientes" },
              { id: "aprobada", label: "Desembolsados" },
              { id: "correccion", label: "En corrección" },
            ] as const
          ).map((opt) => {
            const active = statusFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.id);
                  setPage(1);
                }}
                aria-pressed={active}
                className={`min-h-[38px] rounded-full px-3.5 py-1.5 font-label text-label-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:bg-light-secondary-container"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="overflow-x-auto scrollbar-minimal">
          <table className="w-full min-w-[1040px] table-fixed text-left border-collapse">
            <colgroup>
              <col className="w-[22%]" />
              <col className="w-[22%]" />
              <col className="w-[9%]" />
              <col className="w-[12%]" />
              <col className="w-[14%]" />
              <col className="w-[21%]" />
            </colgroup>
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant">
                <th
                  aria-sort={
                    sortField === "organization"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("organization")}
                    className="inline-flex items-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Organización</span>
                    {renderSortIcon("organization")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "milestoneLabel"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("milestoneLabel")}
                    className="inline-flex items-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Nombre del hito</span>
                    {renderSortIcon("milestoneLabel")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "milestoneNum"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("milestoneNum")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Hito</span>
                    {renderSortIcon("milestoneNum")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "amountToReleaseCop"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("amountToReleaseCop")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Desembolso</span>
                    {renderSortIcon("amountToReleaseCop")}
                  </button>
                </th>
                <th
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  Evidencias
                </th>
                <th
                  className={`px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  Decisión
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {visibleEvidences.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    No se encontraron registros para ese filtro.
                  </td>
                </tr>
              )}
              {visibleEvidences.map((ev, idx) => {
                const milestoneNum = getMilestoneNumber(ev);
                return (
                  <tr
                    key={ev.id}
                    className={
                      idx % 2 === 0
                        ? "bg-light-surface"
                        : "bg-light-surface-container-low"
                    }
                  >
                    <td className="px-gutter-lg py-gutter-md">
                      <div className="flex flex-col gap-1">
                        <span className="font-title text-body-md font-semibold text-light-on-surface">
                          {ev.organization}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          {ev.submittedAt}
                        </span>
                        <span
                          className={`inline-flex self-start items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                            ev.status === "aprobada"
                              ? "bg-light-primary-container text-light-on-primary-container"
                              : ev.status === "correccion"
                                ? "bg-light-error-container text-light-on-error-container"
                                : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                          }`}
                        >
                          {ev.status === "aprobada" && (
                            <CheckCircle2
                              className="w-3 h-3 text-light-primary"
                              aria-hidden="true"
                            />
                          )}
                          {ev.status === "aprobada"
                            ? "Desembolsado"
                            : ev.status === "correccion"
                              ? "En corrección"
                              : "Pendiente"}
                        </span>
                      </div>
                    </td>

                    <td className={`px-gutter-md py-gutter-md ${COL_DIVIDER_TD}`}>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-body text-body-md font-semibold text-light-on-surface">
                          {ev.milestoneLabel}
                        </span>
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          {ev.campaignTitle}
                        </span>
                      </div>
                    </td>

                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <span className="inline-flex items-center justify-center rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-1 font-mono text-label-sm font-semibold text-light-primary tabular-nums">
                        {milestoneNum}/{ev.totalMilestones}
                      </span>
                    </td>

                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <span className="font-mono text-mono-md font-semibold text-light-primary tabular-nums">
                        {formatCop(ev.amountToReleaseCop)}
                      </span>
                    </td>

                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <button
                        type="button"
                        onClick={(e) => openEvidenceModal(ev, e.currentTarget)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-sm text-light-primary hover:bg-light-secondary-container transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Ver ({ev.attachments.length})</span>
                      </button>
                    </td>

                    <td
                      className={`px-gutter-lg py-gutter-md ${COL_DIVIDER_TD}`}
                    >
                      <div className="flex flex-col items-center justify-center gap-gutter-xs">
                        {confirmingDisburseId === ev.id ? (
                          <div className="w-full max-w-[190px] rounded-lg bg-light-primary-container p-2 flex flex-col gap-1.5 text-center">
                            <span className="font-label text-label-sm text-light-on-primary-container">
                              ¿Confirmar desembolso?
                            </span>
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDecision(ev.id, "aprobada")}
                                className="rounded-full bg-light-primary text-light-on-primary px-3 py-1 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
                              >
                                Sí
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmingDisburseId(null)}
                                className="rounded-full border border-light-outline bg-light-surface text-light-primary px-3 py-1 font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setConfirmingDisburseId(ev.id)}
                              disabled={ev.status === "aprobada"}
                              className="w-full max-w-[190px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                            >
                              <Send
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {ev.status === "aprobada"
                                  ? "Desembolsado"
                                  : "Desembolsar"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDecision(ev.id, "correccion")
                              }
                              disabled={ev.status === "aprobada"}
                              className="w-full max-w-[190px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-surface-container disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                            >
                              <RotateCcw
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Solicitar corrección</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-light-surface-container-low border-t border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {totalItems === 0
                ? "Mostrando 0 de 0 registros"
                : `Mostrando ${startIndex + 1}–${Math.min(startIndex + pageSize, totalItems)} de ${totalItems} registros`}
            </span>

            <label className="inline-flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant">
              <span>Filas por página:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Filas por página"
                className="min-h-[36px] rounded-full border border-light-outline-variant bg-light-surface px-3 py-1 font-mono text-label-sm text-light-primary focus:border-light-primary focus:outline-none cursor-pointer"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div
            role="navigation"
            aria-label="Paginación de pagos"
            className="flex flex-wrap items-center gap-gutter-xs"
          >
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-full border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-primary hover:bg-light-secondary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Anterior</span>
            </button>

            {Array.from({ length: totalPages }).map((_, i) => {
              const pageNum = i + 1;
              const active = pageNum === safePage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  aria-current={active ? "page" : undefined}
                  className={`w-9 h-9 rounded-full font-mono text-label-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-full border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-primary hover:bg-light-secondary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {selectedEvidence && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-evidencias-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md overflow-hidden"
        >
          <div
            ref={dialogRef}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain scrollbar-minimal rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_8px_24px_rgba(15,31,24,0.16)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-secondary">
                  {selectedEvidence.organization} ·{" "}
                  {formatCop(selectedEvidence.amountToReleaseCop)}
                </span>
                <h2
                  id="modal-evidencias-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  Documentos de evidencia — {selectedEvidence.milestoneLabel}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar vista previa de evidencias"
                className="w-10 h-10 shrink-0 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg">
              <div className="md:col-span-5 flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Archivos adjuntos ({selectedEvidence.attachments.length})
                </span>
                <ul className="flex flex-col gap-gutter-xs">
                  {selectedEvidence.attachments.map((file) => {
                    const meta = getAttachmentMeta(file);
                    const isSelected = activeAttachment === file;
                    return (
                      <li key={file}>
                        <button
                          type="button"
                          onClick={() => setSelectedAttachment(file)}
                          className={`w-full rounded-lg border px-gutter-md py-gutter-sm text-left flex items-center gap-gutter-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                            isSelected
                              ? "bg-light-primary-container border-light-primary text-light-on-primary-container"
                              : "bg-light-surface-container-low border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container"
                          }`}
                        >
                          {meta.kind === "image" ? (
                            <FileImage
                              className="w-4 h-4 shrink-0 text-light-primary"
                              aria-hidden="true"
                            />
                          ) : (
                            <FileText
                              className="w-4 h-4 shrink-0 text-light-primary"
                              aria-hidden="true"
                            />
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="font-mono text-label-sm truncate">
                              {file}
                            </span>
                            <span className="font-label text-label-sm text-light-on-surface-variant">
                              {meta.typeLabel}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="md:col-span-7 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md min-h-[280px]">
                {activeAttachment && activeMeta ? (
                  <>
                    <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm">
                      <span className="font-mono text-label-sm text-light-primary truncate">
                        {activeAttachment}
                      </span>
                      <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-label text-label-sm shrink-0">
                        {activeMeta.typeLabel}
                      </span>
                    </div>

                    {activeAttachment.startsWith("/") ||
                    activeAttachment.startsWith("http") ? (
                      activeMeta.kind === "image" ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={activeAttachment}
                          alt={`Vista previa de ${activeAttachment}`}
                          className="w-full max-h-[340px] object-contain rounded-md border border-light-outline-variant bg-light-surface"
                        />
                      ) : (
                        <iframe
                          src={activeAttachment}
                          title={`Vista previa de ${activeAttachment}`}
                          className="w-full h-[340px] rounded-md border border-light-outline-variant bg-light-surface"
                        />
                      )
                    ) : activeMeta.kind === "image" ? (
                      <div className="flex-1 rounded-md bg-light-secondary-container border border-light-primary-container/60 p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-sm">
                        <div className="w-14 h-14 rounded-full bg-light-surface flex items-center justify-center border border-light-outline-variant">
                          <FileImage
                            className="w-7 h-7 text-light-primary"
                            aria-hidden="true"
                          />
                        </div>
                        <span className="font-title text-title-lg text-light-primary">
                          Vista previa fotográfica
                        </span>
                        <p className="font-body text-label-sm text-light-on-surface-variant max-w-sm">
                          {activeMeta.summary}
                        </p>
                      </div>
                    ) : (
                      <div className="flex-1 rounded-md bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-xs">
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-light-secondary uppercase tracking-wide">
                            Vista previa de documento
                          </span>
                          <h3 className="font-headline text-headline-md text-light-primary">
                            {activeMeta.typeLabel}
                          </h3>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {activeMeta.summary}
                          </p>
                        </div>

                        <div className="rounded-md bg-light-surface-container border border-light-outline-variant p-gutter-md grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm font-label text-label-sm">
                          <div>
                            <span className="text-light-on-surface-variant block">
                              Organización
                            </span>
                            <span className="text-light-on-surface font-semibold">
                              {selectedEvidence.organization}
                            </span>
                          </div>
                          <div>
                            <span className="text-light-on-surface-variant block">
                              Desembolso asociado
                            </span>
                            <span className="font-mono text-light-primary font-semibold">
                              {formatCop(selectedEvidence.amountToReleaseCop)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    No hay documentos adjuntos para previsualizar.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-gutter-sm border-t border-light-outline-variant pt-gutter-md">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full border border-light-outline text-light-primary px-gutter-lg py-2 font-label text-label-lg hover:bg-light-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
