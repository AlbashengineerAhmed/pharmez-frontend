import type { Medicine } from "@/types";
import { cn } from "@/utils/cn";

export function ProductArtwork({
  dosageForm,
  tone = "#efece4",
  className,
}: {
  dosageForm: Medicine["dosageForm"];
  tone?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center rounded-2xl p-4",
        className
      )}
      style={{ backgroundColor: tone }}
    >
      {dosageForm === "Syrup" ? (
        <svg viewBox="0 0 90 108" className="h-32 w-28 drop-shadow-md" aria-hidden="true">
          <rect x="31" y="6" width="28" height="14" rx="5" fill="#2d5ea8" />
          <rect x="23" y="20" width="44" height="78" rx="12" fill="#ffffff" stroke="#2d5ea8" strokeWidth="2.5" />
          <rect x="28" y="40" width="34" height="38" rx="6" fill="#eaf0fa" />
          <circle cx="45" cy="59" r="10" fill="#ffb000" />
          <path d="M45 53V65M39 59H51" stroke="#13294e" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : dosageForm === "Cream" ? (
        <svg viewBox="0 0 90 108" className="h-32 w-28 drop-shadow-md" aria-hidden="true">
          <path d="M24 14H66L58 82H32L24 14Z" fill="#ffffff" stroke="#2d5ea8" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="33" y="82" width="24" height="16" rx="4" fill="#2d5ea8" />
          <rect x="33" y="30" width="24" height="32" rx="5" fill="#ffb000" />
          <circle cx="45" cy="46" r="6" fill="#2d5ea8" />
        </svg>
      ) : dosageForm === "Drops" ? (
        <svg viewBox="0 0 90 108" className="h-32 w-28 drop-shadow-md" aria-hidden="true">
          <path d="M39 8L51 8L54 24H36L39 8Z" fill="#2d5ea8" />
          <rect x="26" y="24" width="38" height="72" rx="14" fill="#ffffff" stroke="#2d5ea8" strokeWidth="2.5" />
          <path d="M45 45C45 45 55 57 55 63C55 68.5 50.5 73 45 73C39.5 73 35 68.5 35 63C35 57 45 45 45 45Z" fill="#ffb000" stroke="#2d5ea8" strokeWidth="2" />
        </svg>
      ) : dosageForm === "Tablet" ? (
        <svg viewBox="0 0 112 90" className="h-28 w-32 drop-shadow-md" aria-hidden="true">
          <rect x="10" y="10" width="92" height="70" rx="14" fill="#ffffff" stroke="#2d5ea8" strokeWidth="2.5" />
          <circle cx="34" cy="31" r="9" fill="#ffb000" stroke="#2d5ea8" strokeWidth="2" />
          <circle cx="56" cy="31" r="9" fill="#eaf0fa" stroke="#2d5ea8" strokeWidth="2" />
          <circle cx="78" cy="31" r="9" fill="#ffb000" stroke="#2d5ea8" strokeWidth="2" />
          <circle cx="34" cy="59" r="9" fill="#eaf0fa" stroke="#2d5ea8" strokeWidth="2" />
          <circle cx="56" cy="59" r="9" fill="#ffb000" stroke="#2d5ea8" strokeWidth="2" />
          <circle cx="78" cy="59" r="9" fill="#eaf0fa" stroke="#2d5ea8" strokeWidth="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 90 108" className="h-32 w-28 drop-shadow-md" aria-hidden="true">
          <rect x="28" y="8" width="34" height="14" rx="5" fill="#2d5ea8" />
          <rect x="20" y="22" width="50" height="76" rx="14" fill="#ffffff" stroke="#2d5ea8" strokeWidth="2.5" />
          <rect x="26" y="38" width="38" height="40" rx="8" fill="#eaf0fa" />
          <rect x="34" y="48" width="22" height="20" rx="10" fill="#ffb000" />
          <path d="M45 52V64M39 58H51" stroke="#13294e" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}
