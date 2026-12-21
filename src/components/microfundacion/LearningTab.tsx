"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  Lock,
  Megaphone,
  Printer,
  Sparkles,
  X,
} from "lucide-react";
import {
  getCourseProgress,
  MICRO_ORGANIZATION_PROFILE,
  type MicroCourse,
} from "@/data/microFundacionMock";
import { printHtmlDocument } from "@/components/stellar/HumanReadableReceiptModal";

interface LearningTabProps {
  courses: MicroCourse[];
  sealUnlocked: boolean;
  organizationName: string;
  organizationMunicipality: string;
  onToggleLesson: (courseId: MicroCourse["id"], lessonId: string) => void;
  onCompleteCourse: (courseId: MicroCourse["id"]) => void;
  onGoToCreateProposal: () => void;
}

const COURSE_ICONS: Record<MicroCourse["id"], typeof Megaphone> = {
  marketing_digital: Megaphone,
  formulacion: ClipboardList,
  contabilidad: Calculator,
};

export function LearningTab({
  courses,
  sealUnlocked,
  organizationName,
  organizationMunicipality,
  onToggleLesson,
  onCompleteCourse,
  onGoToCreateProposal,
}: LearningTabProps) {
  const [activeCourseId, setActiveCourseId] = useState<
    MicroCourse["id"] | null
  >(null);
  const [previewCertificate, setPreviewCertificate] = useState<{
    title: string;
    code: string;
    issuedAt: string;
    grade?: number;
    isSeal?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!previewCertificate) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewCertificate(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [previewCertificate]);

  const completedCoursesCount = courses.filter(
    (course) => getCourseProgress(course).isCompleted,
  ).length;
  const totalCoursesCount = courses.length;
  const overallPercent = Math.round(
    (completedCoursesCount / totalCoursesCount) * 100,
  );
  const pendingCourses = courses.filter(
    (course) => !getCourseProgress(course).isCompleted,
  );

  const activeCourse =
    courses.find((course) => course.id === activeCourseId) ?? null;

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Banner de desbloqueo del Sello RENOVA */}
      <section className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            <BookOpen className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>Paso 1 y 2 · Fortalecimiento organizacional</span>
          </span>

          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary text-balance">
            Cursos RENOVA y desbloqueo del Sello RENOVA
          </h1>

          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Completa los tres cursos obligatorios (Marketing digital,
            Formulación y Contabilidad) para desbloquear el Sello RENOVA y
            habilitar la postulación de tu proyecto.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                    sealUnlocked
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-primary-container text-light-primary"
                  }`}
                >
                  {sealUnlocked ? (
                    <BadgeCheck className="w-6 h-6" aria-hidden="true" />
                  ) : (
                    <Award className="w-6 h-6" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span className="font-title text-title-lg text-light-on-surface leading-tight">
                    Sello RENOVA
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {completedCoursesCount} de {totalCoursesCount} cursos aprobados
                  </span>
                </div>
              </div>
              <span className="font-mono text-headline-md text-light-primary tabular-nums">
                {overallPercent}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={overallPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progreso para desbloquear el Sello RENOVA"
              className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-mint-emerald transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${overallPercent}%` }}
              />
            </div>

            {sealUnlocked ? (
              <div className="flex flex-col gap-gutter-sm">
                <p className="font-label text-label-sm text-light-secondary flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    ¡Sello RENOVA activo ({MICRO_ORGANIZATION_PROFILE.sealCode})!
                    Ya puedes postular tu propuesta.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={onGoToCreateProposal}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
                >
                  <span>Ir a Crear propuesta</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="font-body text-label-lg text-light-on-surface-variant">
                Completa{" "}
                <strong className="font-semibold text-light-primary">
                  {pendingCourses.map((c) => c.shortTitle).join(", ")}
                </strong>{" "}
                para desbloquear tu Sello RENOVA y postular propuestas.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Cuadrícula de los 3 cursos obligatorios */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-primary">
              Tus cursos obligatorios
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Avanza a tu ritmo y obtén tu certificado verificable al aprobar cada
              módulo.
            </p>
          </div>
          <span className="font-mono text-label-sm text-light-on-surface-variant">
            {totalCoursesCount} cursos requeridos
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {courses.map((course) => {
            const Icon = COURSE_ICONS[course.id];
            const progress = getCourseProgress(course);

            return (
              <article
                key={course.id}
                className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg"
              >
                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm ${
                        progress.isCompleted
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : "bg-light-surface-container border border-light-outline-variant text-light-on-surface"
                      }`}
                    >
                      {progress.isCompleted ? (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-light-primary"
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock
                          className="w-3.5 h-3.5 text-light-secondary"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {progress.isCompleted
                          ? `Completado · ${progress.percent}%`
                          : `En curso · ${progress.percent}%`}
                      </span>
                    </span>

                    <Icon
                      className="w-5 h-5 text-light-primary shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {course.shortTitle}
                    </h3>
                    <p className="font-body text-label-lg text-light-on-surface-variant">
                      {course.description}
                    </p>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div
                        className="h-full rounded-full bg-mint-emerald transition-[width] duration-300 ease-out motion-reduce:transition-none"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      {progress.completedCount}/{progress.totalCount} módulos ·{" "}
                      {progress.isCompleted
                        ? `Nota ${course.grade ?? 95}/100`
                        : "Certificado pendiente"}
                    </span>
                  </div>
                </div>

                {progress.isCompleted ? (
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setActiveCourseId(course.id)}
                      className="inline-flex items-center justify-center rounded-full border border-light-outline text-light-primary px-gutter-md py-2 font-label text-label-sm hover:bg-light-secondary-container transition-colors cursor-pointer"
                    >
                      Ver curso
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewCertificate({
                          title: course.title,
                          code: course.certificateCode,
                          issuedAt: course.issuedAt ?? "19 Dic 2026",
                          grade: course.grade ?? 95,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
                    >
                      <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Ver certificado</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveCourseId(course.id)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
                  >
                    <span>Continuar curso</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Panel interactivo del curso seleccionado */}
      {activeCourse && (
        <section
          aria-label={`Detalle del curso ${activeCourse.title}`}
          className="rounded-lg bg-light-surface-container-low border-2 border-light-primary p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-light-secondary">
                Aula virtual RENOVA · {activeCourse.certificateCode}
              </span>
              <h3 className="font-headline text-headline-md text-light-primary">
                {activeCourse.title}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
                Marca los módulos completados para registrar tu avance y emitir
                el certificado del curso.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveCourseId(null)}
              aria-label="Cerrar vista de curso"
              className="inline-flex items-center gap-1 rounded-full border border-light-outline text-light-on-surface-variant px-3 py-1.5 font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {activeCourse.lessons.map((lesson, index) => (
              <label
                key={lesson.id}
                className={`rounded-md border px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md cursor-pointer transition-colors ${
                  lesson.completed
                    ? "bg-light-surface-container-high border-light-primary-container"
                    : "bg-light-surface border-light-outline-variant hover:border-light-primary"
                }`}
              >
                <div className="flex items-center gap-gutter-sm">
                  <input
                    type="checkbox"
                    checked={lesson.completed}
                    onChange={() => onToggleLesson(activeCourse.id, lesson.id)}
                    className="w-4 h-4 accent-[#1D4E35] rounded cursor-pointer"
                  />
                  <span className="font-mono text-label-sm text-light-secondary">
                    M{index + 1}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {lesson.title}
                  </span>
                </div>
                <span className="font-mono text-label-sm text-light-on-surface-variant shrink-0">
                  {lesson.duration}
                </span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {getCourseProgress(activeCourse).isCompleted
                ? "Curso aprobado. Tu certificado ya está disponible en la sección inferior."
                : "Completa los módulos pendientes para emitir tu certificado y acercarte al Sello RENOVA."}
            </span>
            {!getCourseProgress(activeCourse).isCompleted && (
              <button
                type="button"
                onClick={() => onCompleteCourse(activeCourse.id)}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Completar evaluación y emitir certificado</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Sección inferior: Mis certificados y credencial Sello RENOVA */}
      <section className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-primary">
            Mis certificados y credencial Sello RENOVA
          </h2>
          <span className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            {completedCoursesCount} de {totalCoursesCount} certificados emitidos
          </span>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          {courses.map((course) => {
            const progress = getCourseProgress(course);

            return (
              <div
                key={course.id}
                className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      progress.isCompleted
                        ? "bg-light-primary-container text-light-primary"
                        : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant"
                    }`}
                  >
                    {progress.isCompleted ? (
                      <BadgeCheck className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-5 h-5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-body-md font-semibold text-light-on-surface">
                      Certificado de {course.title}
                    </span>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {progress.isCompleted
                          ? `Emitido ${course.issuedAt ?? "19 Dic 2026"}`
                          : `Pendiente (${progress.percent}% de avance)`}
                      </span>
                      {progress.isCompleted && (
                        <span className="rounded bg-light-surface border border-light-outline-variant px-2 py-0.5 font-mono text-label-sm text-light-primary">
                          {course.certificateCode}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {progress.isCompleted ? (
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewCertificate({
                          title: course.title,
                          code: course.certificateCode,
                          issuedAt: course.issuedAt ?? "19 Dic 2026",
                          grade: course.grade ?? 95,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-1.5 font-label text-label-sm hover:bg-light-secondary-container transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      <span>Ver</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewCertificate({
                          title: course.title,
                          code: course.certificateCode,
                          issuedAt: course.issuedAt ?? "19 Dic 2026",
                          grade: course.grade ?? 95,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-1.5 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Descargar PDF</span>
                    </button>
                  </div>
                ) : (
                  <span className="rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant">
                    En progreso
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Tarjeta destacada del Sello RENOVA */}
        <div className="rounded-2xl bg-gradient-to-r from-[#e8f6ec] via-[#f6f5e8] to-[#fff4e6]/70 border border-leaf-sage/60 p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md max-w-2xl">
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/sello-renova.jpg"
                alt="Emblema oficial Sello RENOVA"
                width={68}
                height={68}
                loading="lazy"
                className={`w-16 h-16 rounded-full object-cover border-2 border-leaf-sage/75 shadow-xs ${
                  sealUnlocked ? "" : "opacity-55 grayscale"
                }`}
              />
              {!sealUnlocked && (
                <span className="absolute -bottom-1 -right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-light-surface border border-light-outline-variant text-light-primary shadow-xs">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-title text-title-lg text-light-primary">
                Sello RENOVA · Credencial verificable
              </span>
              <p className="font-body text-label-lg text-light-on-surface-variant">
                {sealUnlocked
                  ? `Credencial emitida para ${organizationName} (${MICRO_ORGANIZATION_PROFILE.stellarCredentialHash}). La sección Crear propuesta ya está habilitada.`
                  : `Bloqueado hasta completar los 3 cursos (${completedCoursesCount}/${totalCoursesCount} completados). Al desbloquearse habilita automáticamente la sección Crear propuesta.`}
              </p>
            </div>
          </div>

          {sealUnlocked ? (
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() =>
                  setPreviewCertificate({
                    title: "Sello RENOVA · Organización Habilitada",
                    code: MICRO_ORGANIZATION_PROFILE.sealCode,
                    issuedAt: "19 Dic 2026",
                    isSeal: true,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-light-primary text-light-primary bg-light-surface px-gutter-md py-2 font-label text-label-sm hover:bg-light-secondary-container transition-colors cursor-pointer"
              >
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>Ver credencial</span>
              </button>
              <button
                type="button"
                onClick={onGoToCreateProposal}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <span>Crear propuesta</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface border border-light-outline-variant px-gutter-md py-1.5 font-mono text-label-sm text-light-on-surface">
              <Lock className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
              <span>
                {completedCoursesCount}/{totalCoursesCount} completados
              </span>
            </span>
          )}
        </div>
      </section>

      {/* Modal de vista previa de certificado */}
      {previewCertificate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Certificado ${previewCertificate.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCertificate(null);
          }}
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-gutter-md"
        >
          <div className="max-w-xl w-full max-h-[90vh] overflow-y-auto overscroll-contain rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg shadow-lg">
            <div className="flex items-start justify-between gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
                <BadgeCheck className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <span>
                  {previewCertificate.isSeal
                    ? "Credencial verificable en Stellar"
                    : "Certificado oficial RENOVA"}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewCertificate(null)}
                aria-label="Cerrar certificado"
                className="rounded-full p-1.5 text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl bg-gradient-to-b from-[#fafaf3] via-[#f6f5e8] to-[#e8f6ec]/75 border-2 border-leaf-sage/60 p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/sello-renova.jpg"
                alt="Sello RENOVA oficial de Fundación Reciclando Sonrisas"
                width={128}
                height={128}
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-2 border-leaf-sage/80 shadow-md"
              />
              <span className="font-label text-label-sm uppercase tracking-wider text-light-secondary">
                Fundación Reciclando Sonrisas · Programa RENOVA
              </span>
              <h3 className="font-display text-headline-md text-light-primary">
                {previewCertificate.title}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Se certifica que{" "}
                <strong className="text-light-on-surface">
                  {organizationName}
                </strong>{" "}
                ({organizationMunicipality}) completó
                satisfactoriamente los requisitos de formación y transparencia.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
                <span className="rounded-full bg-light-surface border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-primary">
                  Código: {previewCertificate.code}
                </span>
                <span className="rounded-full bg-light-surface border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-on-surface-variant">
                  Emitido: {previewCertificate.issuedAt}
                </span>
                {previewCertificate.grade && (
                  <span className="rounded-full bg-light-primary-container px-3 py-1 font-mono text-label-sm text-light-on-primary-container">
                    Nota: {previewCertificate.grade}/100
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setPreviewCertificate(null)}
                className="eco-btn-secondary rounded-full px-gutter-lg py-2 font-label text-label-lg cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const esc = (v: string) =>
                    v
                      .replace(/&/g, "&amp;")
                      .replace(/</g, "&lt;")
                      .replace(/>/g, "&gt;");
                  const sealUrl = `${window.location.origin}/images/sello-renova.jpg`;
                  printHtmlDocument(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${esc(previewCertificate.title)} — Fundación Reciclando Sonrisas</title>
  <style>
    @page { size: A4 landscape; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #14221a; margin: 0; background: #ffffff; }
    .cert {
      border: 4px double #1d4e35;
      border-radius: 18px;
      padding: 34px 44px;
      text-align: center;
      background: linear-gradient(180deg, #fcfcf7 0%, #f4f4e6 70%, #e8f6ec 100%);
      min-height: 175mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
    }
    .seal {
      width: 126px;
      height: 126px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #8cb87e;
    }
    .brand { font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #2b6b53; }
    h1 { margin: 0; font-size: 30px; color: #1d4e35; line-height: 1.15; }
    .lead { max-width: 620px; font-size: 15px; line-height: 1.6; color: #3b4f44; margin: 4px 0; }
    .org { font-size: 22px; font-weight: 700; color: #14221a; margin: 4px 0; }
    .meta { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-top: 8px; }
    .pill { border: 1px solid #8cb87e; background: #ffffff; border-radius: 999px; padding: 6px 16px; font-size: 12px; font-family: monospace; color: #1d4e35; }
    .foot { margin-top: 18px; padding-top: 12px; border-top: 1px solid #ceddd1; width: 100%; display: flex; justify-content: space-between; font-size: 11px; color: #3b4f44; }
  </style>
</head>
<body>
  <div class="cert">
    <img class="seal" src="${esc(sealUrl)}" alt="Sello RENOVA" />
    <div class="brand">Fundación Reciclando Sonrisas · Programa RENOVA</div>
    <h1>${esc(previewCertificate.title)}</h1>
    <p class="lead">Se otorga el presente certificado oficial a la organización comunitaria:</p>
    <div class="org">${esc(organizationName)}</div>
    <p class="lead">(${esc(organizationMunicipality)}) por haber completado satisfactoriamente los requisitos de formación, impacto ambiental y transparencia del Programa RENOVA.</p>
    <div class="meta">
      <span class="pill">Código: ${esc(previewCertificate.code)}</span>
      <span class="pill">Emitido: ${esc(previewCertificate.issuedAt)}</span>
      ${previewCertificate.grade ? `<span class="pill">Calificación: ${previewCertificate.grade}/100</span>` : ""}
    </div>
    <div class="foot">
      <span>Barranquilla, Atlántico · reciclandosonrisas.com</span>
      <span>Credencial verificable · Sello RENOVA</span>
    </div>
  </div>
</body>
</html>`);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Imprimir / Guardar PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
