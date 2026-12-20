import type { LedgerMovement, LedgerStatus } from "@/lib/types";
import { formatCop } from "@/lib/privacy";

const STATUS_STYLE: Record<LedgerStatus, { pill: string; amount: string }> = {
  "En revisión": {
    pill: "bg-light-surface-container border border-light-outline-variant text-light-on-surface",
    amount: "text-light-on-surface",
  },
  Liberado: {
    pill: "bg-light-primary-container text-light-on-primary-container",
    amount: "text-light-primary",
  },
  "En escrow": {
    pill: "bg-light-surface-container-high text-light-primary",
    amount: "text-light-on-surface",
  },
};

export function TransparencyTable({ entries }: { entries: LedgerMovement[] }) {
  return (
    <section
      id="transparencia"
      className="max-w-6xl mx-auto px-page-margin py-section"
    >
      <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Registro público de transparencia
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Consulta pública de ingresos al proyecto, liberaciones aprobadas y
            evidencias verificadas, sin exponer identidad de donantes ni
            beneficiarios.
          </p>
        </div>
        <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-high px-gutter-md py-gutter-xs rounded-full">
          Auditoría abierta · RENOVA
        </span>
      </div>

      <div className="rounded-lg border border-light-outline-variant bg-light-surface overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-light-surface-container border-b border-light-outline-variant">
              <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-light-on-surface">
                Fecha
              </th>
              <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-light-on-surface">
                Movimiento
              </th>
              <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-light-on-surface">
                Monto (COP)
              </th>
              <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-light-on-surface">
                Estado
              </th>
              <th className="px-gutter-lg py-gutter-md font-label text-label-lg text-light-on-surface">
                Evidencia / Comprobante
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {entries.map((row) => {
              const style = STATUS_STYLE[row.status];
              return (
                <tr key={row.id} className="hover:bg-light-surface-container-low">
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {row.dateLabel}
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface">
                    {row.movement}
                  </td>
                  <td
                    className={`px-gutter-lg py-gutter-md font-mono text-mono-md tabular-nums ${style.amount}`}
                  >
                    {formatCop(row.amountCop)}
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <span
                      className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-sm ${style.pill}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-secondary">
                    {row.hash}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
