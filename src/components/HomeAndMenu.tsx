import React, { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search, Star } from 'lucide-react';
import {
  AppView,
  DeliveryZone,
  DishCategory,
  MenuItem,
  RestaurantSettings,
  ReviewRecord,
} from '../types';
import { DISH_CATEGORIES, HERO_IMAGE_URL } from '../data/seedData';
import { formatMoney } from '../lib/format';
import { DishVisual } from './DishVisual';

interface HomeAndMenuProps {
  settings: RestaurantSettings;
  menuItems: MenuItem[];
  zones: DeliveryZone[];
  reviews: ReviewRecord[];
  onSelectDish: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
  onNavigate: (view: AppView) => void;
}

const DIETARY_FILTERS = ['Tous', 'Végétarien', 'Halal', 'Épicé', 'Sans gluten'];

export const HomeAndMenu: React.FC<HomeAndMenuProps> = ({
  settings,
  menuItems,
  zones,
  reviews,
  onSelectDish,
  onQuickAdd,
  onNavigate,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<DishCategory | 'Toutes'>('Toutes');
  const [dietary, setDietary] = useState('Tous');
  const [maxPrice, setMaxPrice] = useState<number>(0);

  const featuredItems = useMemo(
    () => menuItems.filter((i) => i.featured && i.available).slice(0, 3),
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== 'Toutes' && item.category !== activeCategory) return false;
      if (dietary !== 'Tous' && !item.tags.includes(dietary)) return false;
      if (maxPrice > 0 && item.price > maxPrice) return false;
      if (q) {
        const hay = `${item.name} ${item.description} ${item.category} ${item.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, activeCategory, dietary, maxPrice, search]);

  const activeZones = useMemo(() => zones.filter((z) => z.active), [zones]);
  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '4,8';
    const sum = reviews.reduce((s, r) => s + r.foodRating, 0);
    return (sum / reviews.length).toFixed(1).replace('.', ',');
  }, [reviews]);

  return (
    <div className="bg-[#FAFAFA]">
      {/* Slim promotional banner (<= 40px) */}
      {settings.isClosedExceptionally ? (
        <div className="bg-[#B91C1C] text-white text-xs text-center py-2.5 px-4">
          Fermeture exceptionnelle : {settings.closureReason || 'Reprise très prochaine.'}
        </div>
      ) : settings.promoBanner ? (
        <div className="bg-[#141416] text-white text-xs text-center py-2.5 px-4">
          {settings.promoBanner}
        </div>
      ) : null}

      {/* Hero Split Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium text-neutral-500 mb-4">
                {settings.openingHours}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold tracking-tight text-[#141416] leading-[1.08] max-w-xl">
                La cuisine fraîche de saison, livrée en direct.
              </h1>
              <p className="text-base text-neutral-600 mt-5 leading-relaxed max-w-md">
                {settings.tagline}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#menu"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg transition-colors whitespace-nowrap"
              >
                Commander maintenant
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('tracking')}
                className="px-4 py-3 text-sm font-medium text-[#141416] hover:text-[#164E3B] underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                Suivre une commande
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative overflow-hidden rounded-xl bg-[#EAEAE6] min-h-[300px] lg:min-h-[430px]">
            <img
              src={HERO_IMAGE_URL}
              alt="Table bistronomique Maison Solaire avec poulet rôti, burrata et légumes de saison"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
          </div>
        </div>

        {/* Full-width service info strip below hero split */}
        <div className="mt-10 pt-6 border-t border-[#E4E4E1] grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <p className="text-xs text-neutral-500">Livraison directe</p>
            <p className="font-medium text-[#141416] mt-0.5 tabular-nums">
              {activeZones.length > 0
                ? `${activeZones[0].estimatedMinutes} – ${activeZones[activeZones.length - 1].estimatedMinutes} min`
                : '25 – 45 min'}
            </p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">Zones couvertes</p>
            <p className="font-medium text-[#141416] mt-0.5">
              {activeZones.length} quartiers · Dès{' '}
              <span className="tabular-nums">
                {formatMoney(activeZones[0]?.minOrder || 15, settings.currency)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">Satisfaction client</p>
            <p className="font-medium text-[#141416] mt-0.5 tabular-nums">
              {avgRating} / 5 ({reviews.length} avis)
            </p>
          </div>
          <div>
            <p className="text-xs text-neutral-500">Tarifs directs</p>
            <p className="font-medium text-[#141416] mt-0.5">
              0 % commission plateforme
            </p>
          </div>
        </div>
      </section>

      {/* Featured daily specials */}
      {featuredItems.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-[#E4E4E1]">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-xs text-neutral-500 mb-1">Sélection du jour</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141416]">
                Nos plats signatures
              </h2>
            </div>
            <a
              href="#menu"
              className="text-sm font-medium text-[#164E3B] hover:underline whitespace-nowrap"
            >
              Voir toute la carte
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {featuredItems.map((item) => (
              <article
                key={item.id}
                onClick={() => onSelectDish(item)}
                className="group cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#EFEFED]">
                  <DishVisual
                    name={item.name}
                    category={item.category}
                    imageUrl={item.imageUrl}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="pt-3.5 flex-1 flex flex-col">
                  <p className="text-xs text-neutral-500">
                    {item.category} · {item.prepMinutes} min
                  </p>
                  <div className="flex items-baseline justify-between gap-3 mt-1">
                    <h3 className="text-base font-semibold text-[#141416] group-hover:text-[#164E3B] transition-colors">
                      {item.name}
                    </h3>
                    <span className="font-mono tabular-nums text-sm font-medium text-[#141416] shrink-0">
                      {formatMoney(item.price, settings.currency)}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-600 mt-1 line-clamp-2 flex-1">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Full Menu & Filters */}
      <section
        id="menu"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E4E4E1] scroll-mt-16"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs text-neutral-500 mb-1">La carte complète</p>
            <h2 className="font-display text-3xl font-semibold text-[#141416]">
              Composez votre repas
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un plat, ingrédient..."
                aria-label="Rechercher un plat"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E4E4E1] bg-white focus:outline-none focus:border-[#164E3B]"
              />
            </div>

            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Filtrer par prix maximum"
              className="rounded-lg border border-[#E4E4E1] bg-white px-3 py-2 text-sm text-[#141416] focus:outline-none focus:border-[#164E3B]"
            >
              <option value={0}>Tous les prix</option>
              <option value={10}>Moins de {formatMoney(10, settings.currency)}</option>
              <option value={18}>Moins de {formatMoney(18, settings.currency)}</option>
              <option value={25}>Moins de {formatMoney(25, settings.currency)}</option>
            </select>
          </div>
        </div>

        {/* Interactive filter bar: categories & dietary */}
        <div className="space-y-4 mb-8">
          <div className="flex items-center gap-1 p-1 bg-[#F2F2F0] rounded-lg overflow-x-auto max-w-full">
            {(['Toutes', ...DISH_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-white text-[#141416] shadow-xs'
                    : 'text-neutral-600 hover:text-[#141416]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="text-neutral-500">Régime :</span>
            {DIETARY_FILTERS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setDietary(tag)}
                className={`pb-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                  dietary === tag
                    ? 'text-[#164E3B] font-semibold border-b border-[#164E3B]'
                    : 'text-neutral-600 hover:text-[#141416]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center bg-white border border-[#E4E4E1] rounded-xl">
            <p className="font-display text-lg text-[#141416]">Aucun plat ne correspond à ces critères</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveCategory('Toutes');
                setDietary('Tous');
                setMaxPrice(0);
              }}
              className="mt-4 px-4 py-2 text-xs font-medium text-[#164E3B] border border-[#164E3B] rounded-lg hover:bg-[#164E3B] hover:text-white transition-colors cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className={`bg-white border border-[#E4E4E1] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
                  !item.available ? 'opacity-65' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDish(item)}
                  className="aspect-[4/3] w-full overflow-hidden bg-[#EFEFED] text-left cursor-pointer"
                >
                  <DishVisual
                    name={item.name}
                    category={item.category}
                    imageUrl={item.imageUrl}
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                    <span>{item.category}</span>
                    {item.tags.slice(0, 2).map((tag) => (
                      <React.Fragment key={tag}>
                        <span aria-hidden="true">·</span>
                        <span>{tag}</span>
                      </React.Fragment>
                    ))}
                  </div>

                  <div className="flex items-baseline justify-between gap-3 mt-1.5">
                    <h3 className="text-base font-semibold text-[#141416]">
                      <button
                        type="button"
                        onClick={() => onSelectDish(item)}
                        className="text-left hover:text-[#164E3B] transition-colors cursor-pointer"
                      >
                        {item.name}
                      </button>
                    </h3>
                    <span className="font-mono tabular-nums text-sm font-medium text-[#141416] shrink-0">
                      {formatMoney(item.price, settings.currency)}
                    </span>
                  </div>

                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed line-clamp-2 flex-1">
                    {item.description}
                  </p>

                  {item.allergens.length > 0 && (
                    <p className="text-[11px] text-neutral-400 mt-2">
                      Allergènes : {item.allergens.join(', ')}
                    </p>
                  )}

                  <div className="mt-4 pt-3.5 border-t border-[#ECECE9] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectDish(item)}
                      className="text-xs font-medium text-neutral-600 hover:text-[#141416] cursor-pointer"
                    >
                      Personnaliser
                    </button>

                    {item.available ? (
                      <button
                        type="button"
                        onClick={() =>
                          item.hasCookingOption || item.options.length > 0
                            ? onSelectDish(item)
                            : onQuickAdd(item)
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Ajouter
                      </button>
                    ) : (
                      <span className="text-xs font-medium text-[#B91C1C]">Rupture</span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* About, Delivery Zones & Verified Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#E4E4E1]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs text-neutral-500 mb-1">La maison</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141416]">
                En direct de la cuisine
              </h2>
              <p className="text-sm text-neutral-600 mt-3 leading-relaxed">
                {settings.aboutText}
              </p>
            </div>

            <div className="pt-4 border-t border-[#E4E4E1]">
              <h3 className="text-sm font-semibold text-[#141416] mb-3">
                Zones et frais de livraison
              </h3>
              <div className="divide-y divide-[#ECECE9] text-sm">
                {activeZones.map((zone) => (
                  <div key={zone.id} className="py-2.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-[#141416]">{zone.name}</p>
                      <p className="text-xs text-neutral-500">
                        Dès {formatMoney(zone.minOrder, settings.currency)} · {zone.estimatedMinutes} min
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-sm text-[#141416] shrink-0">
                      {formatMoney(zone.fee, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="flex items-baseline justify-between mb-5">
              <div>
                <p className="text-xs text-neutral-500 mb-1">Retours vérifiés</p>
                <h2 className="font-display text-2xl font-semibold text-[#141416]">
                  Avis de nos clients
                </h2>
              </div>
              <span className="text-sm font-mono tabular-nums text-[#141416]">
                {avgRating} / 5
              </span>
            </div>

            <div className="divide-y divide-[#E4E4E1] bg-white border border-[#E4E4E1] rounded-xl">
              {reviews.slice(0, 4).map((review) => (
                <div key={review.id} className="p-5">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm font-semibold text-[#141416]">{review.authorName}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#141416]">
                      <Star className="w-3.5 h-3.5 fill-[#164E3B] text-[#164E3B]" aria-hidden="true" />
                      {review.foodRating}/5
                    </span>
                  </div>
                  <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
                    {review.comment}
                  </p>
                  <p className="text-xs text-neutral-400 mt-2">
                    Note plats {review.foodRating}/5 · Livraison {review.deliveryRating}/5
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
