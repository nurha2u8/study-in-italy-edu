import { Link } from "@tanstack/react-router";
import { ArrowRight } from "@/components/Icons";

interface UniversityPhotoCardProps {
  slug: string;
  name: string;
  city: string;
  region: string;
  imageSrc?: string;
  feeLabel: string;
}

export function UniversityPhotoCard({ slug, name, city, region, imageSrc, feeLabel }: UniversityPhotoCardProps) {
  return (
    <Link to="/universities/$slug" params={{ slug }} className="group block overflow-hidden rounded-3xl bg-white shadow-sm border border-black/5 hover:shadow-lg transition-all">
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={imageSrc || "/images/placeholder.jpg"}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-4 left-4 text-white">
          <p className="text-lg font-black tracking-tight">{name}</p>
          <p className="text-xs font-bold opacity-90">{city}, {region}</p>
        </div>
      </div>
      <div className="p-5 flex items-center justify-between">
        <div className="flex gap-2">
            <span className="rounded-full bg-emerald-50 border border-emerald-100 px-3 py-1 text-[10px] font-black text-emerald-800 uppercase">
                {feeLabel}
            </span>
            <span className="rounded-full bg-indigo-50 border border-indigo-100 px-3 py-1 text-[10px] font-black text-indigo-800 uppercase">
                IELTS 6.0+
            </span>
        </div>
        <ArrowRight className="h-5 w-5 text-neutral-400 group-hover:text-[#D96B27] transition-colors" />
      </div>
    </Link>
  );
}
