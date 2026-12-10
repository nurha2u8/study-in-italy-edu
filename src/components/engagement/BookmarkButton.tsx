import { Heart } from "lucide-react";

export interface BookmarkButtonProps {
  active: boolean;
  onToggle: () => void;
  universityName?: string;
  compact?: boolean;
  className?: string;
}

export function BookmarkButton({
  active,
  onToggle,
  universityName,
  compact = false,
  className = "",
}: BookmarkButtonProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={active}
      aria-label={
        active
          ? `Remove ${universityName || "university"} from shortlist`
          : `Bookmark ${universityName || "university"} to shortlist`
      }
      className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 ${
        active
          ? "border-[#D96B27]/40 bg-[#D96B27] text-white shadow-[0_4px_12px_-2px_rgba(217,107,39,0.45)]"
          : "border-slate-200/90 bg-white/95 text-slate-700 hover:border-[#D96B27]/40 hover:text-[#D96B27] shadow-sm"
      } ${className}`}
    >
      <Heart className={`h-3.5 w-3.5 ${active ? "fill-white" : ""}`} />
      {!compact && <span>{active ? "Saved" : "Save"}</span>}
    </button>
  );
}
