"use client";

import { useState } from "react";
import {
  CheckCircle2,
  FileBadge2,
  LockKeyhole,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  INITIAL_DONATIONS,
  type DonationRecord,
  formatCop,
} from "@/data/fundacionMock";

export default function DonacionesPage() {
  const [donations, setDonations] =
    useState<DonationRecord[]>(INITIAL_DONATIONS);

  const issueCertificate = (id: string) => {
    setDonations((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, certificateIssued: true } : d,
      ),
    );
  };

  const fundEscrow = (id: string) => {
    setDonations((prev) =>
      prev.map((d) => (d.id === id ? { ...d, escrowFunded: true } : d)),
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs max-w-2xl">
        <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
          Etapa 4 · Donación directa, AML y Trustless Work
        </span>
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
          Donaciones directas y escrow en Stellar
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Todos los aportes ingresan directamente a Fundación Reciclando
          Sonrisas para validación AML previa, emisión de certificado de
          donación y fondeo del escrow en Trustless Work.
        </p>
      </section>

      <aside className="rounded-lg bg-light-secondary-container border border-light-primary-container p-gutter-lg flex items-start gap-gutter-md">
        <LockKeyhole
          className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-lg text-light-on-surface">
            Ningún dato personal (PII) se registra en blockchain
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            La identidad de aliados/donantes y beneficiarios se resguarda
            off-chain en la fundación. En Stellar Testnet solo se registran
            montos, hitos y comprobantes hash de Trustless Work.
          </p>
        </div>
      </aside>

      <section className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant">
                <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface">
                  Aliado / Donante
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  Iniciativa destino
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  Monto
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  AML y Stellar
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-right">
                  Acciones de custodia
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {donations.map((don, idx) => (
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
                  <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface">
                    {don.campaignTitle}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-mono text-mono-md text-light-primary tabular-nums">
                    {formatCop(don.amountCop)}
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <div className="flex flex-col items-start gap-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
                        <ShieldCheck
                          className="w-3.5 h-3.5 text-light-primary"
                          aria-hidden="true"
                        />
                        AML verificado
                      </span>
                      <span className="rounded-full bg-light-surface-container border border-light-outline-variant px-2.5 py-0.5 font-mono text-label-sm text-light-on-surface-variant">
                        {don.stellarTxHash}
                      </span>
                    </div>
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => issueCertificate(don.id)}
                        disabled={don.certificateIssued}
                        className="inline-flex items-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary-container disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        {don.certificateIssued ? (
                          <CheckCircle2
                            className="w-4 h-4 text-light-secondary"
                            aria-hidden="true"
                          />
                        ) : (
                          <FileBadge2 className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {don.certificateIssued
                            ? "Certificado emitido"
                            : "Emitir certificado"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fundEscrow(don.id)}
                        disabled={don.escrowFunded}
                        className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        {don.escrowFunded ? (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Wallet className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {don.escrowFunded
                            ? "Escrow fondeado"
                            : "Fondear escrow Trustless Work"}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
