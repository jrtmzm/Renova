"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderCheck,
  FolderClock,
  Search,
  ShieldOff,
  Users,
  X,
} from "lucide-react";
import type { ApprovedOrganization } from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;

const COL_DIVIDER_TH =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-px before:bg-light-outline-variant";

const COL_DIVIDER_TD =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-8 before:w-px before:bg-light-outline-variant";

type SortField =
  | "name"
  | "approvedAt"
  | "membersCount"
  | "completedProjectsCount"
  | "activeProjectsCount";

const SPANISH_MONTHS: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

function parseSpanishShortDate(raw: string): number {
  const [dayStr, monthStr, yearStr] = raw.trim().toLowerCase().split(/\s+/);
  const day = Number(dayStr) || 1;
  const month = SPANISH_MONTHS[monthStr] ?? 0;
  const year = Number(yearStr) || 2026;
  return new Date(year, month, day).getTime();
}

type SortDirection = "asc" | "desc";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function OrganizacionesAprobadasPage() {
  const {
    approvedOrganizations,
    revokedOrganizations,
    revokeOrganizationSeal,
  } = useFoundationStore();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const [revokingOrg, setRevokingOrg] = useState<ApprovedOrganization | null>(
    null,
  );
  const [revokeReason, setRevokeReason] = useState("");
  const [revokeError, setRevokeError] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const raf = window.requestAnimationFrame(() => {
      setToastVisible(true);
    });
    const hideTimer = window.setTimeout(() => {
      setToastVisible(false);
    }, 3200);
    const clearTimer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3520);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);
    };
  }, [toastMessage]);

  const dismissToast = () => {
    setToastVisible(false);
    window.setTimeout(() => {
      setToastMessage(null);
    }, 300);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "name" ? "asc" : "desc");
    }
    setPage(1);
  };

  const filteredAndSortedOrgs = useMemo(() => {
    const query = normalizeText(searchQuery.trim());
    const filtered = query
      ? approvedOrganizations.filter((org) =>
          normalizeText(org.name).includes(query),
        )
      : approvedOrganizations;

    if (!sortField) return filtered;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") {
        cmp = a.name.localeCompare(b.name, "es");
      } else if (sortField === "approvedAt") {
        cmp =
          parseSpanishShortDate(a.approvedAt) -
          parseSpanishShortDate(b.approvedAt);
      } else {
        cmp = a[sortField] - b[sortField];
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [approvedOrganizations, searchQuery, sortField, sortDir]);

  const handleCopyCredential = async (
    id: string,
    name: string,
    credential: string,
  ) => {
    try {
      await navigator.clipboard.writeText(credential);
      setCopiedId(id);
      setToastVisible(false);
      setToastMessage(`Credencial de ${name} copiada al portapapeles.`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleConfirmRevoke = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokingOrg) return;
    if (revokeReason.trim().length < 8) {
      setRevokeError(
        "Indica un motivo claro de revocación (mínimo 8 caracteres).",
      );
      return;
    }
    const revoked = revokeOrganizationSeal(revokingOrg.id, revokeReason);
    if (revoked) {
      setToastVisible(false);
      setToastMessage(
        `Sello RENOVA de ${revoked.name} revocado. La organización pasó a estado de refuerzo.`,
      );
    }
    setRevokingOrg(null);
    setRevokeReason("");
    setRevokeError(null);
  };

  const totalItems = filteredAndSortedOrgs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleOrgs = filteredAndSortedOrgs.slice(
    startIndex,
    startIndex + pageSize,
  );

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
    );
  };

  const totalMembers = approvedOrganizations.reduce(
    (sum, o) => sum + o.membersCount,
    0,
  );
  const totalCompleted = approvedOrganizations.reduce(
    (sum, o) => sum + o.completedProjectsCount,
    0,
  );
  const totalActive = approvedOrganizations.reduce(
    (sum, o) => sum + o.activeProjectsCount,
    0,
  );

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            <Award className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>Directorio Sello RENOVA</span>
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Organizaciones aprobadas
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Listado de organizaciones comunitarias que ya cuentan con el Sello
            RENOVA, junto con su equipo de miembros y el historial de proyectos
            realizados y en curso.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="rounded-lg bg-light-surface-container border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Miembros totales
            </span>
            <span className="font-mono text-title-lg text-light-primary tabular-nums">
              {totalMembers}
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Proyectos realizados
            </span>
            <span className="font-mono text-title-lg text-light-secondary tabular-nums">
              {totalCompleted}
            </span>
          </div>
          <div className="rounded-lg bg-light-surface-container border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              En curso
            </span>
            <span className="font-mono text-title-lg text-light-primary tabular-nums">
              {totalActive}
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar organización por nombre..."
            aria-label="Buscar organización por nombre"
            className="w-full rounded-full border border-light-outline-variant bg-light-surface pl-10 pr-9 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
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

        <span className="font-label text-label-sm text-light-on-surface-variant">
          {totalItems}{" "}
          {totalItems === 1
            ? "organización encontrada"
            : "organizaciones encontradas"}
        </span>
      </section>

      <section className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] table-fixed text-left border-collapse">
            <colgroup>
              <col className="w-[26%]" />
              <col className="w-[16%]" />
              <col className="w-[14%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[14%]" />
            </colgroup>
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant">
                <th
                  aria-sort={
                    sortField === "name"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Organización con Sello RENOVA</span>
                    {renderSortIcon("name")}
                  </button>
                </th>
                <th className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}>
                  Credencial
                </th>
                <th
                  aria-sort={
                    sortField === "approvedAt"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("approvedAt")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Fecha de validación</span>
                    {renderSortIcon("approvedAt")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "membersCount"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("membersCount")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Miembros</span>
                    {renderSortIcon("membersCount")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "completedProjectsCount"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("completedProjectsCount")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Realizados</span>
                    {renderSortIcon("completedProjectsCount")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "activeProjectsCount"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("activeProjectsCount")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>En curso</span>
                    {renderSortIcon("activeProjectsCount")}
                  </button>
                </th>
                <th
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  Gestión de sello
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {visibleOrgs.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    No se encontraron organizaciones con ese nombre.
                  </td>
                </tr>
              )}
              {visibleOrgs.map((org, idx) => (
                <tr
                  key={org.id}
                  className={
                    idx % 2 === 0
                      ? "bg-light-surface"
                      : "bg-light-surface-container-low"
                  }
                >
                  <td className="px-gutter-lg py-gutter-md">
                    <div className="flex flex-col gap-0.5">
                      <span className="inline-flex items-start gap-1.5 font-title text-body-md font-semibold text-light-on-surface">
                        <CheckCircle2
                          className="w-4 h-4 mt-0.5 text-light-secondary shrink-0"
                          aria-hidden="true"
                        />
                        <span>{org.name}</span>
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {org.territory} · {org.axis}
                      </span>
                    </div>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-mono text-label-sm">
                        {org.selloHash}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyCredential(org.id, org.name, org.selloHash)
                        }
                        aria-label={`Copiar credencial de ${org.name}`}
                        title={
                          copiedId === org.id
                            ? "Credencial copiada"
                            : "Copiar credencial"
                        }
                        className="w-9 h-9 rounded-full border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-primary transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        {copiedId === org.id ? (
                          <Check
                            className="w-4 h-4 text-light-secondary"
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center font-label text-label-sm text-light-on-surface-variant ${COL_DIVIDER_TD}`}>
                    {org.approvedAt}
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-primary tabular-nums">
                      <Users className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                      <span>{org.membersCount}</span>
                    </span>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-mono text-label-sm tabular-nums">
                      <FolderCheck className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                      <span>{org.completedProjectsCount}</span>
                    </span>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-label-sm tabular-nums ${
                        org.activeProjectsCount > 0
                          ? "bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40"
                          : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                      }`}
                    >
                      <FolderClock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{org.activeProjectsCount}</span>
                    </span>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setRevokingOrg(org);
                        setRevokeReason("");
                        setRevokeError(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-light-error/40 bg-light-error-container/50 text-light-on-error-container px-3 py-1.5 font-label text-[12px] hover:bg-light-error-container transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error"
                    >
                      <ShieldOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Revocar sello</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-light-surface-container-low border-t border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {totalItems === 0
                ? "Mostrando 0 de 0 organizaciones aprobadas"
                : `Mostrando ${startIndex + 1}–${Math.min(startIndex + pageSize, totalItems)} de ${totalItems} organizaciones aprobadas`}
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
            aria-label="Paginación de organizaciones aprobadas"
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

      {revokedOrganizations.length > 0 && (
        <section className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-2">
            <ShieldOff className="w-4 h-4 text-light-error shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-title-lg text-light-on-surface">
              Sellos RENOVA revocados ({revokedOrganizations.length})
            </h2>
          </div>
          <div className="divide-y divide-light-outline-variant">
            {revokedOrganizations.map((item) => (
              <div
                key={`${item.id}-${item.revokedAt}`}
                className="py-2.5 flex flex-wrap items-start justify-between gap-2"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-label-lg font-semibold text-light-on-surface">
                    {item.name}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Motivo: {item.revokeReason}
                  </span>
                </div>
                <span className="rounded-full bg-light-error-container text-light-on-error-container px-3 py-0.5 font-mono text-[12px]">
                  Revocado · {item.revokedAt}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {revokingOrg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-seal-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRevokingOrg(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/50 p-gutter-md"
        >
          <form
            onSubmit={handleConfirmRevoke}
            className="w-full max-w-md rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_12px_32px_rgba(15,31,24,0.2)] p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-light-error-container flex items-center justify-center shrink-0">
                  <AlertTriangle
                    className="w-4 h-4 text-light-on-error-container"
                    aria-hidden="true"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="font-label text-[11px] uppercase tracking-wide text-light-error">
                    Acción de gobernanza
                  </span>
                  <h3
                    id="revoke-seal-modal-title"
                    className="font-headline text-title-lg text-light-on-surface"
                  >
                    Revocar Sello RENOVA
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRevokingOrg(null)}
                aria-label="Cerrar confirmación de revocación"
                className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="font-body text-label-sm text-light-on-surface">
              Vas a revocar el Sello RENOVA (
              <span className="font-mono">{revokingOrg.selloHash}</span>) de{" "}
              <strong>{revokingOrg.name}</strong>. La organización perderá la
              habilitación para postular nuevas propuestas y volverá a estado de
              refuerzo hasta superar una nueva verificación.
            </p>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Motivo de la revocación (obligatorio)
              </span>
              <textarea
                rows={3}
                required
                minLength={8}
                value={revokeReason}
                onChange={(e) => {
                  setRevokeReason(e.target.value);
                  setRevokeError(null);
                }}
                placeholder="Ej. Inconsistencias en soportes contables del último hito o incumplimiento de compromisos."
                className="rounded border border-light-outline bg-light-surface-container-low px-3 py-2 font-body text-label-sm text-light-on-surface focus:border-light-error focus:outline-none"
              />
            </label>

            {revokeError && (
              <p
                role="alert"
                className="rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-label-sm"
              >
                {revokeError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRevokingOrg(null)}
                className="rounded-full border border-light-outline px-4 py-2 font-label text-label-sm text-light-primary hover:bg-light-surface-container cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-light-error text-white px-4 py-2 font-label text-label-sm hover:opacity-90 cursor-pointer"
              >
                <ShieldOff className="w-4 h-4" aria-hidden="true" />
                <span>Confirmar revocación</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 rounded-xl bg-light-primary-container text-light-on-primary-container shadow-[0_8px_24px_rgba(15,31,24,0.16)] border border-light-secondary/30 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md transition-all duration-300 ease-out motion-reduce:transition-none ${
            toastVisible
              ? "translate-y-0 opacity-100"
              : "translate-y-10 opacity-0 pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Check className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
            <span className="font-label text-label-md leading-snug">
              {toastMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Cerrar notificación"
            className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-light-primary/80 hover:text-light-primary hover:bg-light-primary/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
