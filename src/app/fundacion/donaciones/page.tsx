"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileBadge2,
  KeyRound,
  LockKeyhole,
  Plus,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { formatCop } from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";
import { WalletStatusBar } from "@/components/stellar/WalletStatusBar";
import { FoundationSecurityBanner } from "@/components/stellar/FoundationSecurityGate";
import { TrustlessWorkEscrowPanel } from "@/components/stellar/TrustlessWorkEscrowPanel";
import { printHtmlDocument } from "@/components/stellar/HumanReadableReceiptModal";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;

const COL_DIVIDER_TH =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-px before:bg-light-outline-variant";

const COL_DIVIDER_TD =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-8 before:w-px before:bg-light-outline-variant";

type SortField = "donorLabel" | "campaignTitle" | "amountCop";
type SortDirection = "asc" | "desc";
type StatusFilter = "todas" | "por_asignar" | "asignadas" | "sin_certificado";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function DonacionesPage() {
  const {
    donations,
    campaigns,
    issueDonationCertificate,
    fundDonationEscrow,
    addDonation,
  } = useFoundationStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("todas");
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(5);

  const [selectedEscrowCampaignId, setSelectedEscrowCampaignId] = useState(
    campaigns[0]?.id ?? "",
  );
  const selectedEscrowCampaign =
    campaigns.find((c) => c.id === selectedEscrowCampaignId) ?? campaigns[0];

  const [showAddModal, setShowAddModal] = useState(false);
  const [donorLabel, setDonorLabel] = useState("");
  const [channel, setChannel] = useState("Aporte directo a Fundación (COP)");
  const [campaignTitle, setCampaignTitle] = useState(
    campaigns[0]?.title ?? "",
  );
  const [amountRaw, setAmountRaw] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "amountCop" ? "desc" : "asc");
    }
    setPage(1);
  };

  const filteredAndSortedDonations = useMemo(() => {
    const query = normalizeText(searchQuery.trim());
    const filtered = donations.filter((don) => {
      if (statusFilter === "por_asignar" && don.escrowFunded) return false;
      if (statusFilter === "asignadas" && !don.escrowFunded) return false;
      if (statusFilter === "sin_certificado" && don.certificateIssued) {
        return false;
      }
      if (!query) return true;
      return (
        normalizeText(don.donorLabel).includes(query) ||
        normalizeText(don.campaignTitle).includes(query) ||
        normalizeText(don.channel).includes(query)
      );
    });

    if (!sortField) return filtered;

    return [...filtered].sort((a, b) => {
      const cmp =
        sortField === "amountCop"
          ? a.amountCop - b.amountCop
          : a[sortField].localeCompare(b[sortField], "es");
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [donations, searchQuery, statusFilter, sortField, sortDir]);

  const totalItems = filteredAndSortedDonations.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleDonations = filteredAndSortedDonations.slice(
    startIndex,
    startIndex + pageSize,
  );

  const handleExportCsv = () => {
    const headers = [
      "Donante",
      "Canal",
      "Fecha",
      "Iniciativa destino",
      "Monto COP",
      "Comprobante",
      "Certificado emitido",
      "Fondos asignados",
    ];
    const rows = filteredAndSortedDonations.map((d) => [
      d.donorLabel,
      d.channel,
      d.date,
      d.campaignTitle,
      d.amountCop,
      d.stellarTxHash,
      d.certificateIssued ? "Sí" : "No",
      d.escrowFunded ? "Sí" : "No",
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "donaciones-renova.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintDonationCertificate = (don: (typeof donations)[number]) => {
    if (!don.certificateIssued) {
      issueDonationCertificate(don.id);
    }
    const esc = (v: string) =>
      v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const sealUrl = `${window.location.origin}/images/sello-renova.jpg`;
    printHtmlDocument(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Certificado de Donación — ${esc(don.donorLabel)}</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #14221a; margin: 0; background: #ffffff; }
    .cert {
      border: 4px double #1d4e35;
      border-radius: 18px;
      padding: 32px 44px;
      text-align: center;
      background: linear-gradient(180deg, #fcfcf7 0%, #f4f4e6 70%, #e8f6ec 100%);
      min-height: 175mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .seal { width: 122px; height: 122px; border-radius: 50%; object-fit: cover; border: 3px solid #8cb87e; }
    .brand { font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #2b6b53; }
    h1 { margin: 0; font-size: 28px; color: #1d4e35; }
    .donor { font-size: 22px; font-weight: 700; color: #14221a; margin: 2px 0; }
    .amount { font-size: 24px; font-weight: 800; color: #1d4e35; font-family: monospace; }
    .lead { max-width: 640px; font-size: 14.5px; line-height: 1.55; color: #3b4f44; margin: 2px 0; }
    .meta { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 8px; }
    .pill { border: 1px solid #8cb87e; background: #ffffff; border-radius: 999px; padding: 5px 14px; font-size: 11.5px; font-family: monospace; color: #1d4e35; }
    .foot { margin-top: 16px; padding-top: 12px; border-top: 1px solid #ceddd1; width: 100%; display: flex; justify-content: space-between; font-size: 11px; color: #3b4f44; }
  </style>
</head>
<body>
  <div class="cert">
    <img class="seal" src="${esc(sealUrl)}" alt="Sello RENOVA" />
    <div class="brand">Fundación Reciclando Sonrisas · Programa RENOVA</div>
    <h1>Certificado Oficial de Donación</h1>
    <p class="lead">Certificamos que hemos recibido satisfactoriamente el aporte solidario de:</p>
    <div class="donor">${esc(don.donorLabel)}</div>
    <div class="amount">${esc(formatCop(don.amountCop))} COP</div>
    <p class="lead">Destinado a la iniciativa ambiental <strong>${esc(don.campaignTitle)}</strong> mediante ${esc(don.channel)}, protegido bajo trazabilidad por hitos verificables.</p>
    <div class="meta">
      <span class="pill">Fecha: ${esc(don.date)}</span>
      <span class="pill">Comprobante: ${esc(don.stellarTxHash)}</span>
    </div>
    <div class="foot">
      <span>Barranquilla, Atlántico · reciclandosonrisas.com</span>
      <span>Entidad sin ánimo de lucro · Sello RENOVA</span>
    </div>
  </div>
</body>
</html>`);
  };

  const handleCreateDonation = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountRaw.replace(/[^\d]/g, ""));
    if (donorLabel.trim().length < 3) {
      setFormError("Ingresa el nombre del aliado o donante.");
      return;
    }
    if (!numericAmount || numericAmount < 10000) {
      setFormError("Ingresa un monto válido en COP (mínimo $10.000).");
      return;
    }
    addDonation({
      donorLabel,
      channel,
      campaignTitle: campaignTitle || campaigns[0]?.title || "Proyecto RENOVA",
      amountCop: numericAmount,
    });
    setDonorLabel("");
    setAmountRaw("");
    setFormError(null);
    setShowAddModal(false);
    setPage(1);
  };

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

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            Etapa 4 · Donación directa y respaldo de fondos
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Donaciones directas y respaldo por hitos
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Todos los aportes ingresan directamente a Fundación Reciclando
            Sonrisas para validación previa, emisión de certificado de donación
            y asignación segura de fondos al proyecto.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-md py-2.5 font-label text-label-sm hover:bg-light-secondary-container transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCampaignTitle(campaigns[0]?.title ?? "");
              setFormError(null);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Registrar donación</span>
          </button>
        </div>
      </section>

      {/* SECCIÓN 01: Cuenta y seguridad de Fundación (mismo flujo que Pagos) */}
      <section
        aria-labelledby="donaciones-seccion-cuenta"
        className="rounded-xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary font-mono text-label-sm font-semibold flex items-center justify-center shrink-0">
              01
            </span>
            <div className="flex flex-col">
              <h2
                id="donaciones-seccion-cuenta"
                className="font-headline text-title-lg text-light-primary"
              >
                Cuenta y seguridad de Fundación Reciclando Sonrisas
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Conecta Varial Wallet, activa la cuenta Stellar / USDC y
                configura la contraseña operativa requerida para consignar y
                verificar donaciones.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container text-light-primary px-3 py-1 font-label text-label-sm">
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Requisitos Trustless Work</span>
          </span>
        </div>

        <WalletStatusBar />
        <FoundationSecurityBanner />
      </section>

      {/* SECCIÓN 02: Custodia Trustless Work, consignaciones y verificación ($0 COP) */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary font-mono text-label-sm font-semibold flex items-center justify-center shrink-0">
              02
            </span>
            <div className="flex flex-col">
              <h2 className="font-headline text-title-lg text-light-primary">
                Consignación en custodia y verificación ($0 COP)
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Selecciona el proyecto para desplegar su contrato, probar la
                conexión con $0 COP o consignar fondos en custodia.
              </p>
            </div>
          </div>

          {campaigns.length > 0 && (
            <label className="flex items-center gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Proyecto:
              </span>
              <select
                value={selectedEscrowCampaign?.id ?? ""}
                onChange={(e) => setSelectedEscrowCampaignId(e.target.value)}
                className="rounded-full border border-light-outline-variant bg-light-surface px-3.5 py-1.5 font-body text-label-sm text-light-primary focus:border-light-primary focus:outline-none cursor-pointer"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.organization})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <TrustlessWorkEscrowPanel
          mode="fundacion"
          hideAccountHeader
          defaultTitle={selectedEscrowCampaign?.title}
          defaultEngagementId={selectedEscrowCampaign?.id.toUpperCase()}
          defaultGoalCop={selectedEscrowCampaign?.totalGoalCop}
          recipientOrgCode={selectedEscrowCampaign?.orgCode || "RNV-2026-084"}
          recipientOrgName={selectedEscrowCampaign?.organization}
        />
      </section>

      <aside className="rounded-lg bg-light-secondary-container border border-light-primary-container p-gutter-lg flex items-start gap-gutter-md">
        <LockKeyhole
          className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-lg text-light-on-surface">
            Ningún dato personal se expone en el registro público
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            La identidad de aliados, donantes y beneficiarios se resguarda de
            forma privada en la fundación. En el portal de transparencia solo se
            registran montos, hitos y comprobantes.
          </p>
        </div>
      </aside>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            name="search-donations"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por donante o iniciativa..."
            aria-label="Buscar por donante o iniciativa"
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
          aria-label="Filtrar donaciones por estado"
          className="flex flex-wrap items-center gap-gutter-xs"
        >
          {(
            [
              { id: "todas", label: "Todas" },
              { id: "por_asignar", label: "Por asignar" },
              { id: "asignadas", label: "Asignadas" },
              { id: "sin_certificado", label: "Sin certificado" },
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
          <table className="w-full min-w-[960px] table-fixed text-left border-collapse">
            <colgroup>
              <col className="w-[24%]" />
              <col className="w-[23%]" />
              <col className="w-[13%]" />
              <col className="w-[17%]" />
              <col className="w-[23%]" />
            </colgroup>
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant">
                <th
                  aria-sort={
                    sortField === "donorLabel"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface"
                >
                  <button
                    type="button"
                    onClick={() => handleSort("donorLabel")}
                    className="inline-flex items-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Aliado / Donante</span>
                    {renderSortIcon("donorLabel")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "campaignTitle"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("campaignTitle")}
                    className="inline-flex items-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Iniciativa destino</span>
                    {renderSortIcon("campaignTitle")}
                  </button>
                </th>
                <th
                  aria-sort={
                    sortField === "amountCop"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort("amountCop")}
                    className="inline-flex items-center justify-center gap-1.5 hover:text-light-primary cursor-pointer"
                  >
                    <span>Monto</span>
                    {renderSortIcon("amountCop")}
                  </button>
                </th>
                <th
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  Validación y comprobante
                </th>
                <th
                  className={`px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  Acciones de custodia
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {visibleDonations.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    No se encontraron donaciones para ese filtro.
                  </td>
                </tr>
              )}
              {visibleDonations.map((don, idx) => (
                <tr
                  key={don.id}
                  className={
                    idx % 2 === 0
                      ? "bg-light-surface"
                      : "bg-light-surface-container-low"
                  }
                >
                  <td className="px-gutter-lg py-gutter-md">
                    <div className="flex flex-col">
                      <span className="font-title text-body-md font-semibold text-light-on-surface">
                        {don.donorLabel}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {don.channel} · {don.date}
                      </span>
                    </div>
                  </td>
                  <td
                    className={`px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface ${COL_DIVIDER_TD}`}
                  >
                    {don.campaignTitle}
                  </td>
                  <td
                    className={`px-gutter-md py-gutter-md text-center font-mono text-mono-md text-light-primary tabular-nums ${COL_DIVIDER_TD}`}
                  >
                    {formatCop(don.amountCop)}
                  </td>
                  <td className={`px-gutter-md py-gutter-md ${COL_DIVIDER_TD}`}>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
                        <ShieldCheck
                          className="w-3.5 h-3.5 text-light-primary"
                          aria-hidden="true"
                        />
                        Validación verificada
                      </span>
                      <span className="rounded-full bg-light-surface-container border border-light-outline-variant px-2.5 py-0.5 font-mono text-label-sm text-light-on-surface-variant">
                        {don.stellarTxHash}
                      </span>
                    </div>
                  </td>
                  <td className={`px-gutter-lg py-gutter-md ${COL_DIVIDER_TD}`}>
                    <div className="flex flex-col items-center justify-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => handlePrintDonationCertificate(don)}
                        className="w-full max-w-[205px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        {don.certificateIssued ? (
                          <CheckCircle2
                            className="w-4 h-4 text-light-secondary shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <FileBadge2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {don.certificateIssued
                            ? "Ver certificado PDF"
                            : "Emitir certificado"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fundDonationEscrow(don.id)}
                        disabled={don.escrowFunded}
                        className="w-full max-w-[205px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        {don.escrowFunded ? (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Wallet
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {don.escrowFunded
                            ? "Fondos asignados"
                            : "Asignar fondos por hitos"}
                        </span>
                      </button>
                    </div>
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
                ? "Mostrando 0 de 0 donaciones"
                : `Mostrando ${startIndex + 1}–${Math.min(startIndex + pageSize, totalItems)} de ${totalItems} donaciones`}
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
            aria-label="Paginación de donaciones"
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

      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-donation-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md overflow-hidden"
        >
          <form
            onSubmit={handleCreateDonation}
            className="w-full max-w-lg rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_8px_24px_rgba(15,31,24,0.16)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md overscroll-contain"
          >
            <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-sm">
              <h2
                id="modal-add-donation-title"
                className="font-headline text-headline-md text-light-primary"
              >
                Registrar nueva donación
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Cerrar formulario de donación"
                className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Aliado o donante
              </span>
              <input
                type="text"
                name="donor-label"
                autoComplete="off"
                required
                value={donorLabel}
                onChange={(e) => setDonorLabel(e.target.value)}
                placeholder="Ej. Fundación Caribe Sostenible…"
                className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Iniciativa destino
              </span>
              <select
                value={campaignTitle}
                onChange={(e) => setCampaignTitle(e.target.value)}
                className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                {campaigns.map((camp) => (
                  <option key={camp.id} value={camp.title}>
                    {camp.title} ({camp.organization})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Canal del aporte
                </span>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="Aporte directo a Fundación (COP)">
                    Aporte directo a Fundación (COP)
                  </option>
                  <option value="Transferencia empresarial">
                    Transferencia empresarial
                  </option>
                  <option value="Capital semilla fundación">
                    Capital semilla fundación
                  </option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Monto (COP)
                </span>
                <input
                  type="text"
                  name="donation-amount"
                  autoComplete="off"
                  inputMode="numeric"
                  required
                  value={amountRaw}
                  onChange={(e) => setAmountRaw(e.target.value)}
                  placeholder="Ej. 1500000…"
                  className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-primary focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
                />
              </label>
            </div>

            {formError && (
              <p
                role="alert"
                className="font-label text-label-sm text-light-error"
              >
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full border border-light-outline text-light-primary px-gutter-lg py-2 font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
              >
                Guardar donación
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
