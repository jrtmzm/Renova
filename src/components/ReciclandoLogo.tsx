export function ReciclandoLogo({
  size = "md",
}: {
  size?: "sm" | "md" | "lg";
}) {
  const boxClass =
    size === "sm"
      ? "w-9 h-9"
      : size === "lg"
        ? "w-13 h-13"
        : "w-11 h-11";

  const svgDim = size === "sm" ? 28 : size === "lg" ? 40 : 34;

  return (
    <span
      className={`inline-flex ${boxClass} shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e8f6ec] via-[#f6f5e8] to-[#fff4e6] border border-[#8cb87e]/50 shadow-[0_4px_12px_-4px_rgba(29,78,53,0.22)]`}
      aria-hidden="true"
    >
      <svg
        width={svgDim}
        height={Math.round(svgDim * 0.92)}
        viewBox="0 0 48 44"
        fill="none"
        className="shrink-0"
      >
        {/* Corazón-hoja orgánica Reciclando Sonrisas */}
        <path
          d="M24 9C20.5 4.5 13 4.5 9 9C5 13.5 5.5 21 10.5 25.5L13 22.5C9.5 19.3 9 14.2 11.8 11.2C14.6 8.2 19.5 8.5 22.5 12.2L24 14L25.5 12.2C28.5 8.5 33.4 8.2 36.2 11.2C39 14.2 38.5 19.3 35 22.5L37.5 25.5C42.5 21 43 13.5 39 9C35 4.5 27.5 4.5 24 9Z"
          fill="#8CB87E"
        />
        {/* Ojos sonrientes */}
        <path
          d="M16 18C16 16.3 17.3 15 19 15C20.7 15 22 16.3 22 18"
          stroke="#1D4E35"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M26 18C26 16.3 27.3 15 29 15C30.7 15 32 16.3 32 18"
          stroke="#1D4E35"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Flecha de sonrisa / reciclaje */}
        <path
          d="M13 27L24 38L35 27"
          stroke="#1D4E35"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M35 24V28H31"
          stroke="#2B6B53"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 30V26H17"
          stroke="#5DC092"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
