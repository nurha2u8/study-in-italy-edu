import { BRAND } from "@/data/brand";
import { WhatsAppIcon } from "@/components/Icons";
import { useDraggable } from "@/lib/useDraggable";

export function FloatingWhatsApp() {
  const { ref, style, isDragging, dragProps } = useDraggable({
    storageKey: "euro_wa_float_pos",
  });

  return (
    <div
      ref={ref}
      style={style}
      {...dragProps}
      className={`fixed bottom-[118px] right-3 sm:bottom-[74px] sm:right-5 z-40 select-none ${
        isDragging ? "cursor-grabbing opacity-90 scale-105" : "cursor-grab"
      }`}
      title="WhatsApp Help (Drag to reposition)"
    >
      <a
        href={`${BRAND.whatsappUrl}?text=${encodeURIComponent(
          "Hello! I need guidance for Italian university admission & DSU scholarship."
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Direct WhatsApp Counselor"
        className="group relative flex h-10 w-10 items-center justify-center rounded-full wa-brand-btn p-0 text-xs font-bold shadow-lg transition-transform active:scale-95 btn-interactive"
      >
        <WhatsAppIcon className="h-4 w-4 fill-current shrink-0" />
        <span className="pointer-events-none absolute right-12 hidden sm:group-hover:inline-flex whitespace-nowrap rounded-full bg-[#111827] px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
          WhatsApp Help
        </span>
      </a>
    </div>
  );
}
