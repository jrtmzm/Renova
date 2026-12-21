"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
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
import { MicroNotificationBell } from "@/components/messages/MicroNotificationBell";

const PROFILE_STORAGE_KEY = "renova_micro_profile_v1";
const COURSES_STORAGE_KEY = "renova_micro_courses_v1";
const PROJECTS_STORAGE_KEY = "renova_micro_projects_v1";

const VALID_TABS: MicroPortalTab[] = [
  "aprendizaje",
  "propuesta",
  "proyectos",
  "perfil",
];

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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile) as MicroFoundationProfile;
        if (parsed && parsed.name) {
          setProfile(parsed);
        }
      }
      const savedCourses = window.localStorage.getItem(COURSES_STORAGE_KEY);
      if (savedCourses) {
        const parsed = JSON.parse(savedCourses) as MicroCourse[];
        if (Array.isArray(parsed) && parsed.length === INITIAL_MICRO_COURSES.length) {
          setCourses(parsed);
        }
      }
      const savedProjects = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
      if (savedProjects) {
        const parsed = JSON.parse(savedProjects) as MicroProject[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProjects(parsed);
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as MicroPortalTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }

    const onPopState = () => {
      const nextParams = new URLSearchParams(window.location.search);
      const nextTab = nextParams.get("tab") as MicroPortalTab | null;
      if (nextTab && VALID_TABS.includes(nextTab)) {
        setActiveTab(nextTab);
      } else {
        setActiveTab("aprendizaje");
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const changeTab = (nextTab: MicroPortalTab) => {
    setActiveTab(nextTab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.toString());
    } catch {
      // Ignore history errors
    }
  };

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      changeTab(TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const persistCourses = (
    updater: MicroCourse[] | ((prev: MicroCourse[]) => MicroCourse[]),
  ) => {
    setCourses((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        window.localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const persistProjects = (
    updater: MicroProject[] | ((prev: MicroProject[]) => MicroProject[]),
  ) => {
    setProjects((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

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
    persistCourses((prev) =>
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
    persistCourses((prev) =>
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
    persistCourses((prev) =>
      prev.map((course) => ({
        ...course,
        lessons: course.lessons.map((l) => ({ ...l, completed: true })),
        grade: course.grade ?? 96,
        issuedAt: course.issuedAt ?? "19 Dic 2026",
      })),
    );
  };

  const handleProposalCreated = (newProject: MicroProject) => {
    persistProjects((prev) => [newProject, ...prev]);
  };

  const handleUpdateProjectWallet = (
    projectId: string,
    walletAddress: string,
  ) => {
    persistProjects((prev) =>
      prev.map((proj) =>
        proj.id === projectId
          ? { ...proj, receivingWalletAddress: walletAddress }
          : proj,
      ),
    );
  };

  const handleSubmitEvidence = (
    projectId: string,
    milestoneId: string,
    files: EvidenceFileItem[],
    note: string,
  ) => {
    persistProjects((prev) =>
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
      <header className="no-print sticky top-0 z-30 bg-light-surface/88 backdrop-blur-md border-b border-light-outline-variant shadow-xs">
        {/* Nivel 1: Marca + estado Sello compacto + volver a vista pública */}
        <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin h-[62px] flex items-center justify-between gap-gutter-sm sm:gap-gutter-md">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <ReciclandoLogo />
            <div className="flex flex-col">
              <span
                translate="no"
                className="font-title text-label-lg sm:text-title-lg text-light-primary leading-none whitespace-nowrap"
              >
                Reciclando sonrisas
              </span>
              <span className="hidden sm:block font-label text-label-sm text-light-secondary leading-tight mt-0.5 whitespace-nowrap">
                <span translate="no">RENOVA</span> · Portal Micro-fundaciones
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
            {sealUnlocked ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 sm:px-gutter-md py-1 font-label text-label-sm whitespace-nowrap">
                <BadgeCheck
                  className="w-4 h-4 text-light-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Sello activo · </span>
                <span className="font-mono tabular-nums">
                  {MICRO_ORGANIZATION_PROFILE.sealCode}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container border border-light-outline-variant text-light-on-surface px-2.5 sm:px-gutter-md py-1 font-label text-label-sm whitespace-nowrap tabular-nums">
                <ShieldCheck
                  className="w-4 h-4 text-light-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Sello: </span>
                <span>
                  {completedCoursesCount}/{courses.length} cursos
                </span>
              </span>
            )}

            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant px-gutter-md py-1 font-label text-label-sm whitespace-nowrap max-w-[260px]">
              <MapPin
                className="w-3.5 h-3.5 text-light-secondary shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{profile.name}</span>
            </span>

            <MicroNotificationBell
              orgCode={MICRO_ORGANIZATION_PROFILE.sealCode}
              orgName={profile.name}
              onOpenReceipts={() => changeTab("proyectos")}
            />

            <Link
              href="/"
              aria-label="Volver a la vista pública"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-light-outline bg-light-surface/70 text-light-primary px-3 sm:px-gutter-md font-label text-label-sm sm:text-label-lg whitespace-nowrap transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Vista pública</span>
            </Link>
          </div>
        </div>

        {/* Nivel 2: Pestañas compactas sin scroll visible */}
        <nav
          aria-label="Secciones del portal de micro-fundaciones"
          className="border-t border-light-outline-variant/70 bg-light-surface-container-low/80"
        >
          <div
            role="tablist"
            className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin flex items-center gap-1 sm:gap-gutter-xs overflow-x-auto scrollbar-none py-1.5"
          >
            {TABS.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showLock = tab.id === "propuesta" && !sealUnlocked;

              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`micro-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`micro-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => changeTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className={`inline-flex min-h-10 items-center gap-1.5 shrink-0 rounded-full px-3.5 sm:px-gutter-md py-1.5 font-label text-label-md sm:text-label-lg transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary cursor-pointer ${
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

      <main id="main-content" className="flex-1 bg-light-surface">
        <div
          id="micro-panel-aprendizaje"
          role="tabpanel"
          aria-labelledby="micro-tab-aprendizaje"
          hidden={activeTab !== "aprendizaje"}
        >
          <LearningTab
            courses={courses}
            sealUnlocked={sealUnlocked}
            organizationName={profile.name}
            organizationMunicipality={profile.municipality}
            onToggleLesson={handleToggleLesson}
            onCompleteCourse={handleCompleteCourse}
            onGoToCreateProposal={() => changeTab("propuesta")}
          />
        </div>

        <div
          id="micro-panel-propuesta"
          role="tabpanel"
          aria-labelledby="micro-tab-propuesta"
          hidden={activeTab !== "propuesta"}
        >
          <CreateProposalTab
            sealUnlocked={sealUnlocked}
            completedCoursesCount={completedCoursesCount}
            organizationName={profile.name}
            onGoToLearning={() => changeTab("aprendizaje")}
            onUnlockSealDemo={handleUnlockSealDemo}
            onProposalCreated={handleProposalCreated}
            onGoToProjects={() => changeTab("proyectos")}
          />
        </div>

        <div
          id="micro-panel-proyectos"
          role="tabpanel"
          aria-labelledby="micro-tab-proyectos"
          hidden={activeTab !== "proyectos"}
        >
          <MyProjectsTab
            projects={projects}
            onSubmitEvidence={handleSubmitEvidence}
            onUpdateProjectWallet={handleUpdateProjectWallet}
          />
        </div>

        <div
          id="micro-panel-perfil"
          role="tabpanel"
          aria-labelledby="micro-tab-perfil"
          hidden={activeTab !== "perfil"}
        >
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
