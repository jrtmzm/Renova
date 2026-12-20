export function Footer() {
  return (
    <footer className="bg-forest-green text-light-on-primary py-gutter-xl">
      <div className="max-w-6xl mx-auto px-page-margin flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-title text-title-lg">
            Fundación Reciclando Sonrisas
          </span>
          <span className="font-label text-label-sm text-sage-pill">
            Plataforma RENOVA · Financiamiento transparente por hitos · Sin
            datos personales públicos
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-lg">
          <span className="font-label text-label-lg">@reciclandosonrisas</span>
          <a
            href="tel:+573157189059"
            className="font-mono text-mono-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-pill rounded"
          >
            3157189059
          </a>
          <span className="font-label text-label-lg">
            info@reciclandosonrisas
          </span>
        </div>
      </div>
    </footer>
  );
}
