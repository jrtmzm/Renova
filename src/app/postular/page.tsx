import type { Metadata } from "next";
import { MicroFoundationPortal } from "@/components/microfundacion/MicroFoundationPortal";

export const metadata: Metadata = {
  title: "Portal Micro-fundaciones — Plataforma RENOVA",
  description:
    "Cursos RENOVA, desbloqueo del Sello RENOVA, creación de propuestas con asistente y seguimiento de hitos y evidencias.",
};

export default function PostularPage() {
  return <MicroFoundationPortal />;
}
