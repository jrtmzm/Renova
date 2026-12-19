const LEDGER_ROWS = [
  {
    date: "19 dic 2026",
    movement: "Evidencia cargada · Hito 2 (Sonido)",
    amount: "$250.000",
    status: "En revisión",
    statusClass:
      "bg-light-surface-container border border-light-outline-variant text-light-on-surface",
    hash: "0x8a4f...92c1",
    amountClass: "text-light-on-surface",
  },
  {
    date: "17 dic 2026",
    movement: "Liberación aprobada · Hito 1 (Tambores)",
    amount: "$500.000",
    status: "Liberado",
    statusClass:
      "bg-light-primary-container text-light-on-primary-container",
    hash: "0x3d19...7b04",
    amountClass: "text-light-primary",
  },
  {
    date: "15 dic 2026",
    movement: "Aporte inicial de donante externo",
    amount: "$750.000",
    status: "En escrow",
    statusClass: "bg-light-surface-container-high text-light-primary",
    hash: "0x5c82...1e40",
    amountClass: "text-light-on-surface",
  },
];

export function TransparencyTable() {
  return (
    <section
      id="transparencia"
      className="max-w-6xl mx-auto px-page-margin py-section"
    >
      <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Registro de transparencia en Stellar
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Consulta pública de ingresos al escrow, liberaciones aprobadas y
            evidencias verificadas, sin exponer identidad de donantes ni
            beneficiarios.
          </p>
        </div>
        <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-high px-gutter-md py-gutter-xs rounded-full">
          Trustless Work · Testnet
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
                Evidencia / Hash
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {LEDGER_ROWS.map((row) => (
              <tr key={row.hash} className="hover:bg-light-surface-container-low">
                <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                  {row.date}
                </td>
                <td className="px-gutter-lg py-gutter-md font-body text-body-md text-light-on-surface">
                  {row.movement}
                </td>
                <td
                  className={`px-gutter-lg py-gutter-md font-mono text-mono-md tabular-nums ${row.amountClass}`}
                >
                  {row.amount}
                </td>
                <td className="px-gutter-lg py-gutter-md">
                  <span
                    className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-sm ${row.statusClass}`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-secondary">
                  {row.hash}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
