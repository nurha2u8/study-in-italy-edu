import React from 'react';
import { motion } from 'motion/react';

export function CardDeal({ cards }: { cards: { title: string; desc: string }[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-8">
      {cards.map((card, i) => (
        <motion.div
          key={i}
          initial={{ rotateX: 90, opacity: 0 }}
          whileInView={{ rotateX: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: i * 0.2 }}
          className="p-6 bg-[#FFFFFF] border border-[#10B981] rounded-xl shadow-lg hover:shadow-2xl transition-shadow"
        >
          <h4 className="text-xl font-bold text-[#111827]">{card.title}</h4>
          <p className="mt-2 text-[#111827]">{card.desc}</p>
        </motion.div>
      ))}
    </div>
  );
}
