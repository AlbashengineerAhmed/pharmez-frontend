import Link from "next/link";
import { cn } from "@/utils/cn";

export function BrandLogo({
  href = "/home",
  inverted = false,
  className,
}: {
  href?: string;
  inverted?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <svg
        width="44"
        height="34"
        viewBox="0 0 48 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-300 group-hover:scale-105"
      >
        <path
          d="M3 10H15M1 18H12M5 26H16"
          stroke={inverted ? "#ffb000" : "#2d5ea8"}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <g transform="rotate(-32 30 18)">
          <rect
            x="20"
            y="6"
            width="18"
            height="26"
            rx="9"
            fill={inverted ? "#ffffff" : "#2d5ea8"}
          />
          <path
            d="M20 15C20 10.0294 24.0294 6 29 6C33.9706 6 38 10.0294 38 15V18H20V15Z"
            fill="#ffb000"
          />
          <rect
            x="23.5"
            y="10"
            width="2.5"
            height="12"
            rx="1.25"
            fill={inverted ? "#13294e" : "#ffffff"}
            fillOpacity="0.65"
          />
        </g>
      </svg>
      <span
        className={cn(
          "text-2xl font-bold tracking-tight",
          inverted ? "text-white" : "text-slate-900"
        )}
      >
        Phar<span className={inverted ? "text-[#ffb000]" : "text-[#2d5ea8]"}>mez.</span>
      </span>
    </Link>
  );
}
