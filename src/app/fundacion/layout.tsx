import type { Metadata } from "next";
import { FoundationShell } from "@/components/fundacion/FoundationShell";

export const metadata: Metadata = {
  title: "Panel de gestión de la fundación — Plataforma RENOVA",
  description:
    "Evaluación de módulos RENOVA, verificación de iniciativas ambientales, donaciones y liberación por hitos en Trustless Work.",
};

export default function FundacionLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <FoundationShell>{children}</FoundationShell>;
}
