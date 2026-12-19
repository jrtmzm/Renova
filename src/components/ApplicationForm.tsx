"use client";

import { useState } from "react";
import { Mail, Send } from "lucide-react";

export function ApplicationForm() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <section
      id="postular"
      className="bg-light-surface-container border-t border-light-outline-variant py-section"
    >
      <div className="max-w-4xl mx-auto px-page-margin">
        <div className="flex flex-col gap-gutter-sm mb-gutter-xl text-center items-center">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Postula tu organización comunitaria
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Si lideras un colectivo ambiental, de ecoturismo o economía circular
            en el Atlántico, regístrate para completar los módulos RENOVA y
            habilitar tu campaña con escrow protegido.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Nombre de la organización o colectivo
              </span>
              <input
                type="text"
                required
                placeholder="Ej. Colectivo Eco-Tambor"
                aria-describedby="org-hint"
                className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
              />
              <span
                id="org-hint"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                No requiere Cámara de Comercio ni RUT previo
              </span>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Correo electrónico de contacto
              </span>
              <div className="relative flex items-center">
                <Mail
                  aria-hidden="true"
                  className="w-5 h-5 text-light-on-surface-variant absolute left-3 pointer-events-none"
                />
                <input
                  type="email"
                  required
                  placeholder="liderazgo@colectivo.org"
                  inputMode="email"
                  aria-describedby="email-hint"
                  className="w-full rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 pl-10 pr-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </div>
              <span
                id="email-hint"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                Usado solo para coordinación interna, nunca en blockchain
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Línea de acción ambiental
              </span>
              <select className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container">
                <option>Conservación y educación ambiental</option>
                <option>Economía circular y reciclaje inclusivo</option>
                <option>Turismo sostenible y patrimonio</option>
                <option>Desarrollo territorial y artesanías</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Meta estimada del proyecto (COP)
              </span>
              <input
                type="text"
                required
                placeholder="Ej. $1.000.000"
                className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Resumen de la iniciativa e hitos propuestos
            </span>
            <textarea
              rows={3}
              required
              placeholder="Describe qué necesita tu comunidad y cómo dividirías la entrega en 2 o 3 hitos verificables..."
              className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Paso siguiente: diagnóstico y asignación de módulos RENOVA.
            </span>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-gutter-sm font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Enviar postulación</span>
            </button>
          </div>

          {submitted && (
            <p
              role="status"
              className="rounded-md bg-light-surface-container-high text-light-primary p-gutter-md font-label text-label-lg text-center"
            >
              Postulación recibida. El equipo de Reciclando Sonrisas te
              contactará para iniciar tu ruta hacia el Sello Renova.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
