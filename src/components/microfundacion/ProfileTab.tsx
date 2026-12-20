"use client";

import { useRef, useState } from "react";
import {
  BadgeCheck,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Edit3,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Save,
  Send,
  Share2,
  Sparkles,
  Target,
  Trash2,
  Upload,
  Users,
  Youtube,
} from "lucide-react";
import { ACTION_LINES } from "@/lib/renovaAgent";
import {
  MICRO_ORGANIZATION_PROFILE,
  type CompletedProjectRecord,
  type MicroFoundationProfile,
  type MicroProject,
  type ProfileComment,
  type ProfilePhoto,
} from "@/data/microFundacionMock";

interface ProfileTabProps {
  profile: MicroFoundationProfile;
  sealUnlocked: boolean;
  completedCoursesCount: number;
  activeProjects: MicroProject[];
  onSaveProfile: (next: MicroFoundationProfile) => void;
  onAddCompletedProject: (project: CompletedProjectRecord) => void;
  onAddComment: (comment: ProfileComment) => void;
  onAddPhoto: (photo: ProfilePhoto) => void;
  onRemovePhoto: (photoId: string) => void;
}

function PhotoCardVisual({ photo }: { photo: ProfilePhoto }) {
  if (photo.dataUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={photo.dataUrl}
        alt={photo.caption}
        className="w-full h-44 object-cover"
      />
    );
  }

  const bgClass =
    photo.accentTone === "forest"
      ? "from-[#1D4E35] via-[#2A6A4B] to-[#0F2F21]"
      : photo.accentTone === "mint"
        ? "from-[#006C49] via-[#5DC092] to-[#1D4E35]"
        : "from-[#2A6A4B] via-[#5DC092] to-[#BFE3D2]";

  return (
    <div
      className={`w-full h-44 bg-gradient-to-br ${bgClass} flex flex-col items-center justify-center p-gutter-md text-center relative overflow-hidden`}
    >
      <Camera className="w-8 h-8 text-white/90 mb-2" aria-hidden="true" />
      <span className="font-label text-label-sm text-white/95 line-clamp-2 max-w-[220px]">
        {photo.caption}
      </span>
      <span className="mt-1 rounded-full bg-black/20 px-2.5 py-0.5 font-mono text-label-sm text-white/90">
        Registro en campo
      </span>
    </div>
  );
}

export function ProfileTab({
  profile,
  sealUnlocked,
  completedCoursesCount,
  activeProjects,
  onSaveProfile,
  onAddCompletedProject,
  onAddComment,
  onAddPhoto,
  onRemovePhoto,
}: ProfileTabProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<MicroFoundationProfile>(profile);
  const [newGoalText, setNewGoalText] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  // Form estado para agregar un nuevo proyecto realizado
  const [showAddProject, setShowAddProject] = useState(false);
  const [projTitle, setProjTitle] = useState("");
  const [projYear, setProjYear] = useState("2026");
  const [projAxis, setProjAxis] = useState<string>(ACTION_LINES[0]);
  const [projImpact, setProjImpact] = useState("");
  const [projBeneficiaries, setProjBeneficiaries] = useState("");
  const [projSummary, setProjSummary] = useState("");

  // Form estado para agregar un comentario
  const [commentAuthor, setCommentAuthor] = useState(
    `${profile.representativeName} · ${profile.name}`,
  );
  const [commentRole, setCommentRole] = useState<ProfileComment["role"]>(
    "Micro-fundación",
  );
  const [commentText, setCommentText] = useState("");

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const startEditing = () => {
    setDraft(profile);
    setIsEditing(true);
    setSavedNotice(false);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedGoals = draft.goals.map((g) => g.trim()).filter(Boolean);
    onSaveProfile({
      ...draft,
      goals: cleanedGoals.length > 0 ? cleanedGoals : profile.goals,
    });
    setIsEditing(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  const handleAddDraftGoal = () => {
    const trimmed = newGoalText.trim();
    if (!trimmed) return;
    setDraft((prev) => ({ ...prev, goals: [...prev.goals, trimmed] }));
    setNewGoalText("");
  };

  const handleRemoveDraftGoal = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      goals: prev.goals.filter((_, idx) => idx !== index),
    }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : undefined;
        const nextPhoto: ProfilePhoto = {
          id: `photo-${Date.now()}-${idx}`,
          caption: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          location: `${profile.municipality} · Reciente`,
          dataUrl: result,
        };
        if (isEditing) {
          setDraft((prev) => ({
            ...prev,
            photos: [nextPhoto, ...prev.photos],
          }));
        } else {
          onAddPhoto(nextPhoto);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleCreateCompletedProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projImpact.trim()) return;
    onAddCompletedProject({
      id: `done-${Date.now().toString(36)}`,
      title: projTitle.trim(),
      year: projYear.trim() || "2026",
      territory: profile.municipality,
      axis: projAxis,
      impactMetric: projImpact.trim(),
      beneficiaries: projBeneficiaries.trim() || "Comunidad local",
      summary:
        projSummary.trim() ||
        "Iniciativa ejecutada por la micro-fundación con registro comunitario.",
    });
    setProjTitle("");
    setProjImpact("");
    setProjBeneficiaries("");
    setProjSummary("");
    setShowAddProject(false);
  };

  const handleCreateComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim().length < 4) return;
    onAddComment({
      id: `com-${Date.now().toString(36)}`,
      author: commentAuthor.trim() || profile.name,
      role: commentRole,
      dateLabel: "Hoy",
      content: commentText.trim(),
    });
    setCommentText("");
  };

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Hidden input compartido para subir fotos */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handlePhotoUpload}
        className="hidden"
      />

      {/* Aviso de perfil guardado */}
      {savedNotice && (
        <div
          role="status"
          className="rounded-md bg-light-surface-container-high border border-light-primary-container p-gutter-md flex items-center gap-gutter-sm"
        >
          <CheckCircle2
            className="w-5 h-5 text-light-primary shrink-0"
            aria-hidden="true"
          />
          <p className="font-label text-label-lg text-light-primary">
            Perfil de micro-fundación actualizado. Fundación Reciclando Sonrisas
            ahora puede consultar tus datos, metas, galería y proyectos
            realizados.
          </p>
        </div>
      )}

      {isEditing ? (
        /* ==================== MODO CREAR / EDITAR PERFIL ==================== */
        <form onSubmit={handleSaveForm} className="flex flex-col gap-gutter-xl">
          <section className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs max-w-2xl">
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
                <Building2 className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                <span>Perfil institucional · Micro-fundación</span>
              </span>
              <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
                Configura el perfil de tu micro-fundación
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Comparte tus datos de contacto, redes, propósito, metas y fotos
                de campo para que Fundación Reciclando Sonrisas conozca tu
                trayectoria y facilite la aprobación de tus proyectos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-lg py-2 font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-2.5 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Guardar perfil</span>
              </button>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
              {/* Identidad de la organización */}
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-light-primary pb-gutter-xs border-b border-light-outline-variant">
                  1. Identidad y trayectoria
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Nombre de la micro-fundación o colectivo
                    </span>
                    <input
                      type="text"
                      required
                      value={draft.name}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, name: e.target.value }))
                      }
                      className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                    />
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Lema o frase corta
                    </span>
                    <input
                      type="text"
                      value={draft.tagline}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, tagline: e.target.value }))
                      }
                      className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Municipio / territorio
                    </span>
                    <input
                      type="text"
                      required
                      value={draft.municipality}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, municipality: e.target.value }))
                      }
                      className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Eje ambiental principal
                    </span>
                    <select
                      value={draft.actionLine}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, actionLine: e.target.value }))
                      }
                      className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                    >
                      {ACTION_LINES.map((line) => (
                        <option key={line} value={line}>
                          {line}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Tipo de organización / estado formal
                    </span>
                    <input
                      type="text"
                      value={draft.organizationType}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          organizationType: e.target.value,
                        }))
                      }
                      placeholder="Ej. Colectivo comunitario de base, Asociación sin ánimo de lucro..."
                      className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Año de inicio
                    </span>
                    <input
                      type="text"
                      value={draft.foundedYear}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, foundedYear: e.target.value }))
                      }
                      className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm font-mono text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-lg text-light-on-surface">
                        Voluntarios
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={draft.volunteersCount}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            volunteersCount: Number(e.target.value) || 0,
                          }))
                        }
                        className="rounded bg-light-surface-container-low border border-light-outline px-gutter-sm py-gutter-sm font-mono text-body-md focus:border-light-primary focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-lg text-light-on-surface">
                        Familias
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={draft.familiesImpacted}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            familiesImpacted: Number(e.target.value) || 0,
                          }))
                        }
                        className="rounded bg-light-surface-container-low border border-light-outline px-gutter-sm py-gutter-sm font-mono text-body-md focus:border-light-primary focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Propósito y Metas */}
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-light-primary pb-gutter-xs border-b border-light-outline-variant">
                  2. Propósito y metas
                </h2>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Propósito comunitario y ambiental
                  </span>
                  <textarea
                    rows={4}
                    required
                    value={draft.purpose}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, purpose: e.target.value }))
                    }
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                  />
                </label>

                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Metas principales de la organización
                  </span>
                  {draft.goals.map((goal, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-xs"
                    >
                      <Target
                        className="w-4 h-4 text-light-secondary shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={goal}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            goals: p.goals.map((g, i) =>
                              i === idx ? e.target.value : g,
                            ),
                          }))
                        }
                        className="flex-1 bg-transparent py-1 text-body-md focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDraftGoal(idx)}
                        aria-label={`Eliminar meta ${idx + 1}`}
                        className="p-1 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}

                  <div className="flex flex-col sm:flex-row gap-gutter-sm pt-1">
                    <input
                      type="text"
                      value={newGoalText}
                      onChange={(e) => setNewGoalText(e.target.value)}
                      placeholder="Ej. Capacitar a 60 familias en reciclaje en la fuente..."
                      className="flex-1 rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddDraftGoal}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-light-primary text-light-primary px-gutter-md py-gutter-xs font-label text-label-sm hover:bg-light-secondary-container cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Agregar meta</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Columna derecha: Contacto, Redes y Fotos */}
            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-light-primary pb-gutter-xs border-b border-light-outline-variant">
                  3. Contacto para Reciclando Sonrisas
                </h2>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Representante o líder comunitario
                  </span>
                  <input
                    type="text"
                    required
                    value={draft.representativeName}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        representativeName: e.target.value,
                      }))
                    }
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Correo electrónico
                  </span>
                  <input
                    type="email"
                    required
                    value={draft.email}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, email: e.target.value }))
                    }
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Teléfono / WhatsApp
                  </span>
                  <input
                    type="text"
                    value={draft.phone}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm font-mono text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Punto de encuentro / dirección comunitaria
                  </span>
                  <input
                    type="text"
                    value={draft.meetingPoint}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, meetingPoint: e.target.value }))
                    }
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-light-primary pb-gutter-xs border-b border-light-outline-variant">
                  4. Redes sociales y enlaces
                </h2>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Instagram
                  </span>
                  <input
                    type="text"
                    value={draft.socials.instagram}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        socials: { ...p.socials, instagram: e.target.value },
                      }))
                    }
                    placeholder="@tuorganizacion"
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Facebook
                  </span>
                  <input
                    type="text"
                    value={draft.socials.facebook}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        socials: { ...p.socials, facebook: e.target.value },
                      }))
                    }
                    placeholder="fb.com/tuorganizacion"
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    YouTube / TikTok
                  </span>
                  <input
                    type="text"
                    value={draft.socials.youtube}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        socials: { ...p.socials, youtube: e.target.value },
                      }))
                    }
                    placeholder="youtube.com/@tuorganizacion"
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Sitio web o portafolio
                  </span>
                  <input
                    type="text"
                    value={draft.socials.website}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        socials: { ...p.socials, website: e.target.value },
                      }))
                    }
                    placeholder="tuorganizacion.org.co"
                    className="rounded bg-light-surface-container-low border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-lg text-light-primary">
                    5. Fotos de campo ({draft.photos.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-light-primary text-light-primary px-3 py-1 font-label text-label-sm hover:bg-light-secondary-container cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Subir fotos</span>
                  </button>
                </div>
                <p className="font-body text-label-sm text-light-on-surface-variant">
                  Recuerda cargar fotografías de impacto ambiental y jornadas
                  comunitarias sin exponer rostros de menores.
                </p>
                <div className="flex flex-col gap-gutter-xs">
                  {draft.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-2 flex items-center justify-between gap-gutter-sm"
                    >
                      <span className="font-label text-label-sm text-light-on-surface truncate">
                        {photo.caption}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            photos: p.photos.filter((x) => x.id !== photo.id),
                          }))
                        }
                        aria-label={`Quitar foto ${photo.caption}`}
                        className="p-1 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </form>
      ) : (
        /* ==================== VISTA DEL PERFIL CREADO ==================== */
        <>
          {/* Cabecera del perfil en Crema Cálida */}
          <section className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-start justify-between gap-gutter-lg">
              <div className="flex flex-wrap items-start gap-gutter-lg">
                <div className="w-20 h-20 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center font-display text-headline-md shrink-0">
                  {initials || "MF"}
                </div>

                <div className="flex flex-col gap-gutter-xs max-w-2xl">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm ${
                        sealUnlocked
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : "bg-light-surface border border-light-outline-variant text-light-on-surface"
                      }`}
                    >
                      <BadgeCheck
                        className="w-3.5 h-3.5 text-light-primary"
                        aria-hidden="true"
                      />
                      <span>
                        {sealUnlocked
                          ? `Sello RENOVA activo · ${MICRO_ORGANIZATION_PROFILE.sealCode}`
                          : `En formación RENOVA (${completedCoursesCount}/3 cursos)`}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-light-surface border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant">
                      <MapPin className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                      <span>{profile.municipality}</span>
                    </span>
                  </div>

                  <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
                    {profile.name}
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {profile.tagline}
                  </p>
                  <span className="font-label text-label-sm text-light-secondary">
                    {profile.actionLine} · {profile.organizationType}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer shrink-0"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>Editar perfil</span>
              </button>
            </div>

            {/* 4 métricas rápidas del perfil */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Activos desde
                </span>
                <span className="font-mono text-title-lg text-light-primary">
                  {profile.foundedYear}
                </span>
              </div>
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Voluntarios activos
                </span>
                <span className="font-mono text-title-lg text-light-primary tabular-nums">
                  {profile.volunteersCount}
                </span>
              </div>
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Familias impactadas
                </span>
                <span className="font-mono text-title-lg text-light-primary tabular-nums">
                  {profile.familiesImpacted}
                </span>
              </div>
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Proyectos registrados
                </span>
                <span className="font-mono text-title-lg text-light-primary tabular-nums">
                  {profile.completedProjects.length + activeProjects.length}
                </span>
              </div>
            </div>
          </section>

          {/* Propósito, Metas, Contacto y Redes */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Propósito y Metas (7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <Sparkles
                    className="w-5 h-5 text-light-secondary"
                    aria-hidden="true"
                  />
                  <h2 className="font-headline text-headline-md text-light-primary">
                    Propósito
                  </h2>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
                  {profile.purpose}
                </p>
              </div>

              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <Target
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-headline text-headline-md text-light-primary">
                    Metas de la organización
                  </h2>
                </div>
                <ul className="flex flex-col gap-gutter-sm">
                  {profile.goals.map((goal, idx) => (
                    <li
                      key={idx}
                      className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-start gap-gutter-sm"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-light-secondary shrink-0 mt-1"
                        aria-hidden="true"
                      />
                      <span className="font-body text-body-md text-light-on-surface">
                        {goal}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Contacto y Redes (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-light-primary">
                  Información de contacto
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant">
                  Datos visibles para coordinación interna con Fundación
                  Reciclando Sonrisas (resguardados off-chain).
                </p>

                <dl className="flex flex-col gap-gutter-sm">
                  <div className="flex items-start gap-gutter-sm">
                    <Users
                      className="w-4 h-4 text-light-secondary shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="font-label text-label-sm text-light-on-surface-variant">
                        Representante / líder
                      </dt>
                      <dd className="font-body text-body-md text-light-on-surface">
                        {profile.representativeName}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-gutter-sm">
                    <Mail
                      className="w-4 h-4 text-light-secondary shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="font-label text-label-sm text-light-on-surface-variant">
                        Correo electrónico
                      </dt>
                      <dd className="font-mono text-label-lg text-light-primary break-all">
                        {profile.email}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-gutter-sm">
                    <Phone
                      className="w-4 h-4 text-light-secondary shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="font-label text-label-sm text-light-on-surface-variant">
                        Teléfono / WhatsApp
                      </dt>
                      <dd className="font-mono text-label-lg text-light-on-surface">
                        {profile.phone}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-gutter-sm">
                    <MapPin
                      className="w-4 h-4 text-light-secondary shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="font-label text-label-sm text-light-on-surface-variant">
                        Punto de encuentro comunitario
                      </dt>
                      <dd className="font-body text-label-lg text-light-on-surface">
                        {profile.meetingPoint}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-sm">
                  <Share2
                    className="w-4 h-4 text-light-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-headline text-title-lg text-light-primary">
                    Redes sociales y canales
                  </h2>
                </div>

                <div className="flex flex-wrap gap-gutter-sm">
                  {profile.socials.instagram && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-high border border-light-primary-container px-3 py-1.5 font-label text-label-sm text-light-primary">
                      <Instagram className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{profile.socials.instagram}</span>
                    </span>
                  )}
                  {profile.socials.facebook && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface">
                      <Globe className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                      <span>{profile.socials.facebook}</span>
                    </span>
                  )}
                  {profile.socials.youtube && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface">
                      <Youtube className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                      <span>{profile.socials.youtube}</span>
                    </span>
                  )}
                  {profile.socials.website && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3 py-1.5 font-mono text-label-sm text-light-primary">
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{profile.socials.website}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Galería de fotos */}
          <section className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-primary">
                  Galería de fotos de la organización
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Evidencia visual del trabajo comunitario y ambiental en el
                  territorio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-full border border-light-primary text-light-primary px-gutter-lg py-2 font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Agregar fotos</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
              {profile.photos.map((photo) => (
                <article
                  key={photo.id}
                  className="rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container-low flex flex-col"
                >
                  <PhotoCardVisual photo={photo} />
                  <div className="p-gutter-md flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <p className="font-label text-label-lg text-light-on-surface">
                        {photo.caption}
                      </p>
                      <span className="font-mono text-label-sm text-light-on-surface-variant">
                        {photo.location}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(photo.id)}
                      aria-label={`Eliminar foto ${photo.caption}`}
                      className="p-1 text-light-on-surface-variant hover:text-light-error cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Proyectos realizados */}
          <section className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-primary">
                  Proyectos realizados
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Historial de iniciativas completadas por tu micro-fundación y
                  proyectos en curso dentro de RENOVA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddProject((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Registrar proyecto realizado</span>
              </button>
            </div>

            {showAddProject && (
              <form
                onSubmit={handleCreateCompletedProject}
                className="rounded-md bg-light-surface-container border border-light-outline-variant p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
              >
                <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Nombre del proyecto realizado
                  </span>
                  <input
                    type="text"
                    required
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="Ej. Jornada comunitaria de reforestación urbana"
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Año de ejecución
                  </span>
                  <input
                    type="text"
                    value={projYear}
                    onChange={(e) => setProjYear(e.target.value)}
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs font-mono text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Eje ambiental
                  </span>
                  <select
                    value={projAxis}
                    onChange={(e) => setProjAxis(e.target.value)}
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  >
                    {ACTION_LINES.map((line) => (
                      <option key={line} value={line}>
                        {line}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Resultado / impacto medible
                  </span>
                  <input
                    type="text"
                    required
                    value={projImpact}
                    onChange={(e) => setProjImpact(e.target.value)}
                    placeholder="Ej. 850 kg reciclados o 400 árboles sembrados"
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Personas o familias beneficiadas
                  </span>
                  <input
                    type="text"
                    value={projBeneficiaries}
                    onChange={(e) => setProjBeneficiaries(e.target.value)}
                    placeholder="Ej. 45 familias y 18 voluntarios"
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Resumen del proyecto
                  </span>
                  <textarea
                    rows={2}
                    value={projSummary}
                    onChange={(e) => setProjSummary(e.target.value)}
                    placeholder="Cuenta brevemente qué lograron y cómo participó la comunidad..."
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <div className="md:col-span-2 flex justify-end gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setShowAddProject(false)}
                    className="rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-md py-1.5 font-label text-label-sm cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-1.5 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
                  >
                    Guardar en historial
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              {profile.completedProjects.map((item) => (
                <article
                  key={item.id}
                  className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-label text-label-sm">
                        <CheckCircle2 className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                        <span>Completado</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-label-sm text-light-on-surface-variant">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.year}</span>
                      </span>
                    </div>

                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {item.title}
                    </h3>
                    <p className="font-body text-label-lg text-light-on-surface-variant">
                      {item.summary}
                    </p>
                  </div>

                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-xs">
                    <span className="font-mono text-label-sm text-light-primary bg-light-surface-container-high px-2.5 py-1 rounded-full">
                      {item.impactMetric}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {item.beneficiaries}
                    </span>
                  </div>
                </article>
              ))}

              {/* Proyectos actualmente registrados en RENOVA */}
              {activeProjects.map((ap) => (
                <article
                  key={ap.id}
                  className="rounded-md bg-light-surface-container-high/50 border border-light-primary-container p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-light-surface border border-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-primary">
                        <span>{ap.statusLabel}</span>
                      </span>
                      <span className="font-mono text-label-sm text-light-secondary">
                        {ap.code}
                      </span>
                    </div>
                    <h3 className="font-title text-title-lg text-light-primary">
                      {ap.title}
                    </h3>
                    <p className="font-body text-label-lg text-light-on-surface-variant">
                      {ap.subtitle}
                    </p>
                  </div>
                  <div className="pt-gutter-sm border-t border-light-primary-container flex items-center justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-secondary">
                      {ap.actionLine}
                    </span>
                    <span className="font-mono text-label-sm text-light-primary">
                      {ap.municipality}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Comentarios y retroalimentación */}
          <section className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <MessageSquare
                  className="w-5 h-5 text-light-primary"
                  aria-hidden="true"
                />
                <h2 className="font-headline text-headline-md text-light-primary">
                  Comentarios y seguimiento
                </h2>
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                {profile.comments.length} comentario(s)
              </span>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {profile.comments.map((comment) => (
                <article
                  key={comment.id}
                  className={`rounded-md border p-gutter-md flex flex-col gap-gutter-xs ${
                    comment.role === "Fundación Reciclando Sonrisas"
                      ? "bg-light-surface-container-high border-light-primary-container"
                      : "bg-light-surface-container-low border-light-outline-variant"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span className="font-label text-label-lg text-light-on-surface">
                        {comment.author}
                      </span>
                      <span className="rounded-full bg-light-surface border border-light-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-secondary">
                        {comment.role}
                      </span>
                    </div>
                    <span className="font-mono text-label-sm text-light-on-surface-variant">
                      {comment.dateLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {comment.content}
                  </p>
                </article>
              ))}
            </div>

            <form
              onSubmit={handleCreateComment}
              className="rounded-md bg-light-surface-container border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
            >
              <span className="font-label text-label-lg text-light-primary">
                Dejar un comentario o actualización
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Nombre / entidad
                  </span>
                  <input
                    type="text"
                    required
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Rol
                  </span>
                  <select
                    value={commentRole}
                    onChange={(e) =>
                      setCommentRole(e.target.value as ProfileComment["role"])
                    }
                    className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none"
                  >
                    <option value="Micro-fundación">Micro-fundación</option>
                    <option value="Fundación Reciclando Sonrisas">
                      Fundación Reciclando Sonrisas
                    </option>
                    <option value="Aliado comunitario">
                      Aliado comunitario
                    </option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Comentario
                </span>
                <textarea
                  rows={3}
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Comparte una actualización, agradecimiento o nota útil para Fundación Reciclando Sonrisas..."
                  className="rounded bg-light-surface border border-light-outline px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Publicar comentario</span>
                </button>
              </div>
            </form>
          </section>
        </>
      )}
    </div>
  );
}
