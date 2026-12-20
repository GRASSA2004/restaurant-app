import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { DishCategory } from '../types';

interface DishVisualProps {
  name: string;
  category: DishCategory;
  imageUrl?: string;
  className?: string;
}

const CATEGORY_ACCENTS: Record<DishCategory, string> = {
  Entrées: 'from-[#F1F3EF] via-[#EAECE7] to-[#E2E6DE]',
  Plats: 'from-[#F2F1EE] via-[#E9E7E1] to-[#DFDDD5]',
  'Burgers & Bowls': 'from-[#EFEFEE] via-[#E6E5E2] to-[#DDDBD6]',
  Accompagnements: 'from-[#F3F3F1] via-[#EAEAE6] to-[#E0DFDA]',
  Desserts: 'from-[#F2EFF0] via-[#E9E4E6] to-[#DFD9DC]',
  Boissons: 'from-[#EEF2F1] via-[#E4EBE9] to-[#DAE3E0]',
};

export const DishVisual: React.FC<DishVisualProps> = ({
  name,
  category,
  imageUrl,
  className = 'w-full h-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} object-cover`}
      />
    );
  }

  return (
    <div
      className={`${className} bg-gradient-to-br ${CATEGORY_ACCENTS[category]} flex flex-col items-center justify-center p-6 text-center select-none`}
      aria-label={name}
    >
      <UtensilsCrossed className="w-6 h-6 text-[#164E3B]/60 mb-3" aria-hidden="true" />
      <p className="text-xs font-medium text-neutral-500 tracking-wide mb-1">{category}</p>
      <p className="font-display text-lg font-medium text-[#141416] leading-snug max-w-[14rem]">
        {name}
      </p>
    </div>
  );
};
