"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  FilePlus2,
  FolderKanban,
  GraduationCap,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { ReciclandoLogo } from "@/components/ReciclandoLogo";
import { Footer } from "@/components/Footer";
import {
  getCourseProgress,
  INITIAL_MICRO_COURSES,
  INITIAL_MICRO_PROFILE,
  INITIAL_MICRO_PROJECTS,
  MICRO_ORGANIZATION_PROFILE,
  type CompletedProjectRecord,
  type EvidenceFileItem,
  type MicroCourse,
  type MicroFoundationProfile,
  type MicroPortalTab,
  type MicroProject,
  type ProfileComment,
  type ProfilePhoto,
} from "@/data/microFundacionMock";
import { LearningTab } from "./LearningTab";
import { CreateProposalTab } from "./CreateProposalTab";
import { MyProjectsTab } from "./MyProjectsTab";
import { ProfileTab } from "./ProfileTab";

const PROFILE_STORAGE_KEY = "renova_micro_profile_v1";

const TABS: Array<{
  id: MicroPortalTab;
  label: string;
  icon: typeof GraduationCap;
}> = [
  { id: "aprendizaje", label: "Aprendizaje", icon: GraduationCap },
  { id: "propuesta", label: "Crear propuesta", icon: FilePlus2 },
  { id: "proyectos", label: "Mis proyectos", icon: FolderKanban },
  { id: "perfil", label: "Perfil", icon: Building2 },
];

export function MicroFoundationPortal() {
  const [activeTab, setActiveTab] = useState<MicroPortalTab>("aprendizaje");
  const [courses, setCourses] = useState<MicroCourse[]>(INITIAL_MICRO_COURSES);
  const [projects, setProjects] = useState<MicroProject[]>(
    INITIAL_MICRO_PROJECTS,
  );
  const [profile, setProfile] = useState<MicroFoundationProfile>(
    INITIAL_MICRO_PROFILE,
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as MicroFoundationProfile;
        if (parsed && parsed.name) {
          setProfile(parsed);
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const persistProfile = (
    updater:
      | MicroFoundationProfile
      | ((prev: MicroFoundationProfile) => MicroFoundationProfile),
  ) => {
    setProfile((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleSaveProfile = (next: MicroFoundationProfile) => {
    persistProfile(next);
  };

  const handleAddCompletedProject = (item: CompletedProjectRecord) => {
    persistProfile((prev) => ({
      ...prev,
      completedProjects: [item, ...prev.completedProjects],
    }));
  };

  const handleAddComment = (comment: ProfileComment) => {
    persistProfile((prev) => ({
      ...prev,
      comments: [comment, ...prev.comments],
    }));
  };

  const handleAddPhoto = (photo: ProfilePhoto) => {
    persistProfile((prev) => ({
      ...prev,
      photos: [photo, ...prev.photos],
    }));
  };

  const handleRemovePhoto = (photoId: string) => {
    persistProfile((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p.id !== photoId),
    }));
  };

  const completedCoursesCount = courses.filter(
    (c) => getCourseProgress(c).isCompleted,
  ).length;
  const sealUnlocked = completedCoursesCount === courses.length;

  const handleToggleLesson = (
    courseId: MicroCourse["id"],
    lessonId: string,
  ) => {
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        const nextLessons = course.lessons.map((lesson) =>
          lesson.id === lessonId
            ? { ...lesson, completed: !lesson.completed }
            : lesson,
        );
        const allDone = nextLessons.every((l) => l.completed);
        return {
          ...course,
          lessons: nextLessons,
          grade: allDone ? course.grade ?? 96 : course.grade,
          issuedAt: allDone ? course.issuedAt ?? "19 Dic 2026" : course.issuedAt,
        };
      }),
    );
  };

  const handleCompleteCourse = (courseId: MicroCourse["id"]) => {
    setCourses((prev) =>
      prev.map((course) => {
        if (course.id !== courseId) return course;
        return {
          ...course,
          lessons: course.lessons.map((l) => ({ ...l, completed: true })),
          grade: course.grade ?? 96,
          issuedAt: course.issuedAt ?? "19 Dic 2026",
        };
      }),
    );
  };

  const handleUnlockSealDemo = () => {
    setCourses((prev) =>
      prev.map((course) => ({
        ...course,
        lessons: course.lessons.map((l) => ({ ...l, completed: true })),
        grade: course.grade ?? 96,
        issuedAt: course.issuedAt ?? "19 Dic 2026",
      })),
    );
  };

  const handleProposalCreated = (newProject: MicroProject) => {
    setProjects((prev) => [newProject, ...prev]);
  };

  const handleSubmitEvidence = (
    projectId: string,
    milestoneId: string,
    files: EvidenceFileItem[],
    note: string,
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        return {
          ...proj,
          nextDeliverableSubtext: "Evidencia enviada · En revisión",
          milestones: proj.milestones.map((ms) =>
            ms.id === milestoneId
              ? {
                  ...ms,
                  status: "en_revision",
                  submittedFiles: files,
                  submittedNote: note,
                  submittedAt: "Hace un momento",
                }
              : ms,
          ),
        };
      }),
    );
  };

  return (
    <>
      <header className="no-print sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
        {/* Nivel 1: Marca Reciclando Sonrisas + Estado Sello RENOVA + Vista pública */}
        <div className="max-w-6xl mx-auto px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded"
          >
            <ReciclandoLogo />
            <div className="flex flex-col">
              <span className="font-title text-title-lg text-light-primary leading-none">
                Reciclando sonrisas
              </span>
              <span className="font-label text-label-sm text-light-secondary">
                Programa RENOVA · Portal Micro-fundaciones
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {sealUnlocked ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1.5 font-label text-label-sm">
                <BadgeCheck
                  className="w-4 h-4 text-light-primary"
                  aria-hidden="true"
                />
                <span>
                  Sello RENOVA activo · {MICRO_ORGANIZATION_PROFILE.sealCode}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container border border-light-outline-variant text-light-on-surface px-gutter-md py-1.5 font-label text-label-sm">
                <ShieldCheck
                  className="w-4 h-4 text-light-primary"
                  aria-hidden="true"
                />
                <span>
                  Sello RENOVA: {completedCoursesCount}/{courses.length} cursos
                </span>
              </span>
            )}

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant px-gutter-md py-1.5 font-label text-label-sm">
              <MapPin className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
              <span>
                {profile.name} · {profile.municipality}
              </span>
            </span>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-1.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Vista pública</span>
            </Link>
          </div>
        </div>

        {/* Nivel 2: Menú barra superior con las 3 pestañas */}
        <nav
          aria-label="Secciones del portal de micro-fundaciones"
          className="border-t border-light-outline-variant bg-light-surface-container-low"
        >
          <div
            role="tablist"
            className="max-w-6xl mx-auto px-page-margin flex items-center gap-gutter-sm overflow-x-auto py-gutter-sm"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showLock = tab.id === "propuesta" && !sealUnlocked;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 shrink-0 rounded-full px-gutter-md py-2 font-label text-label-lg transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary cursor-pointer ${
                    isActive
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-primary"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {showLock && (
                    <Lock
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-light-on-primary/80" : "text-light-outline"
                      }`}
                      aria-label="Requiere Sello RENOVA"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 bg-light-surface">
        <div role="tabpanel" hidden={activeTab !== "aprendizaje"}>
          <LearningTab
            courses={courses}
            sealUnlocked={sealUnlocked}
            onToggleLesson={handleToggleLesson}
            onCompleteCourse={handleCompleteCourse}
            onGoToCreateProposal={() => setActiveTab("propuesta")}
          />
        </div>

        <div role="tabpanel" hidden={activeTab !== "propuesta"}>
          <CreateProposalTab
            sealUnlocked={sealUnlocked}
            completedCoursesCount={completedCoursesCount}
            onGoToLearning={() => setActiveTab("aprendizaje")}
            onUnlockSealDemo={handleUnlockSealDemo}
            onProposalCreated={handleProposalCreated}
            onGoToProjects={() => setActiveTab("proyectos")}
          />
        </div>

        <div role="tabpanel" hidden={activeTab !== "proyectos"}>
          <MyProjectsTab
            projects={projects}
            onSubmitEvidence={handleSubmitEvidence}
          />
        </div>

        <div role="tabpanel" hidden={activeTab !== "perfil"}>
          <ProfileTab
            profile={profile}
            sealUnlocked={sealUnlocked}
            completedCoursesCount={completedCoursesCount}
            activeProjects={projects}
            onSaveProfile={handleSaveProfile}
            onAddCompletedProject={handleAddCompletedProject}
            onAddComment={handleAddComment}
            onAddPhoto={handleAddPhoto}
            onRemovePhoto={handleRemovePhoto}
          />
        </div>
      </main>

      <Footer />
    </>
  );
}
