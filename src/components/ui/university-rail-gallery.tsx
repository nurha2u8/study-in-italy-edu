import React from 'react';
import { motion } from 'motion/react';
import { University } from '@/data/universities';

export function UniversityRailGallery({ universities, title }: { universities: University[]; title?: string }) {
  return (
    <div className="flex flex-col gap-4">
      {title && (
        <h3 className="text-xl font-bold text-[#111827]">{title}</h3>
      )}
      <div className="flex gap-6 overflow-x-auto pb-6 p-4">
        {universities.map((uni, i) => (
          <motion.div
            key={uni.slug}
            whileHover={{ rotateY: 10, scale: 1.05 }}
            className="flex-none w-72 p-6 bg-[#FAF9F6] border border-[#111827] rounded-xl shadow-md cursor-pointer"
          >
            <h4 className="text-lg font-bold text-[#111827]">{uni.name}</h4>
            <p className="mt-2 text-sm text-[#111827]">{uni.city}, {uni.region}</p>
            <p className="mt-1 text-xs text-[#4B5563]">Click to preview dossier</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
