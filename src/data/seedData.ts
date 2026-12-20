import {
  DeliveryZone,
  DishCategory,
  MenuItem,
  Promotion,
  RestaurantSettings,
  ReviewRecord,
} from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_table_spread_1797783383630.jpg';

export const DISH_CATEGORIES: DishCategory[] = [
  'Entrées',
  'Plats',
  'Burgers & Bowls',
  'Accompagnements',
  'Desserts',
  'Boissons',
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  {
    id: 'poulet_braise_romarin',
    name: 'Demi-poulet rôti au romarin',
    category: 'Plats',
    description:
      'Volaille fermière rôtie à la broche, peau dorée aux herbes, pommes grenaille fondantes, citron rôti et jus réduit maison.',
    price: 18.5,
    imageUrl: '/src/assets/images/dish_poulet_braise_1797783385182.jpg',
    available: true,
    featured: true,
    prepMinutes: 18,
    tags: ['Halal', 'Sans gluten'],
    allergens: [],
    hasCookingOption: false,
    options: [
      { id: 'opt_whole', label: 'Poulet entier (pour 2)', priceDelta: 12, group: 'Taille' },
      { id: 'opt_jus', label: 'Double jus corsé', priceDelta: 2, group: 'Sauce' },
      { id: 'opt_salad', label: 'Salade verte croquante', priceDelta: 4, group: 'Supplément' },
    ],
  },
  {
    id: 'burrata_tomates_anciennes',
    name: 'Burrata & tomates anciennes',
    category: 'Entrées',
    description:
      'Burrata crémeuse des Pouilles ouverte minute, tomates de saison, huile verte au basilic frais, pignons torréfiés et fleur de sel.',
    price: 12.9,
    imageUrl: '/src/assets/images/dish_burrata_heirloom_1797783384499.jpg',
    available: true,
    featured: true,
    prepMinutes: 10,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: ['Lait', 'Fruits à coque'],
    hasCookingOption: false,
    options: [
      { id: 'opt_bread', label: 'Tranches de pain au levain grillé', priceDelta: 2.5, group: 'Supplément' },
      { id: 'opt_truffle', label: 'Filet d’huile de truffe noire', priceDelta: 3.5, group: 'Sauce' },
    ],
  },
  {
    id: 'saumon_miso_riz_noir',
    name: 'Saumon laqué miso-miel & riz noir',
    category: 'Burgers & Bowls',
    description:
      'Pavé de saumon saisi à la flamme, glaçage miso-miel, pak choï grillé, riz vénéré parfumé et sésame blanc torréfié.',
    price: 21.0,
    imageUrl: '/src/assets/images/dish_saumon_miso_1797783385063.jpg',
    available: true,
    featured: true,
    prepMinutes: 16,
    tags: ['Épicé'],
    allergens: ['Poisson', 'Soja', 'Sésame'],
    hasCookingOption: true,
    options: [
      { id: 'opt_extra_rice', label: 'Supplément riz noir', priceDelta: 3, group: 'Supplément' },
      { id: 'opt_spicy', label: 'Sauce pimentée maison', priceDelta: 1.5, group: 'Sauce' },
    ],
  },
  {
    id: 'burger_comte_brioche',
    name: 'Burger brioché & comté affiné',
    category: 'Burgers & Bowls',
    description:
      'Steak de bœuf maturé, comté 18 mois fondu, compotée d’échalotes, roquette fraîche, sauce poivre doux et frites aux herbes.',
    price: 17.5,
    imageUrl: '/src/assets/images/dish_burger_brioche_1797783385248.jpg',
    available: true,
    featured: true,
    prepMinutes: 15,
    tags: ['Halal'],
    allergens: ['Gluten', 'Lait', 'Œufs'],
    hasCookingOption: true,
    options: [
      { id: 'opt_double', label: 'Double steak maturé', priceDelta: 5.5, group: 'Taille' },
      { id: 'opt_truffle_mayo', label: 'Mayonnaise à la truffe', priceDelta: 2, group: 'Sauce' },
      { id: 'opt_extra_comte', label: 'Supplément comté fondu', priceDelta: 2.5, group: 'Supplément' },
    ],
  },
  {
    id: 'tarte_chocolat_noisette',
    name: 'Tarte ganache chocolat & praliné',
    category: 'Desserts',
    description:
      'Chocolat noir grand cru 70 %, noisettes caramélisées, tuile croquante et quenelle de crème fraîche à la vanille.',
    price: 8.9,
    imageUrl: '/src/assets/images/dish_tarte_chocolat_1797783387094.jpg',
    available: true,
    featured: true,
    prepMinutes: 8,
    tags: ['Végétarien'],
    allergens: ['Gluten', 'Lait', 'Fruits à coque', 'Œufs'],
    hasCookingOption: false,
    options: [
      { id: 'opt_chantilly', label: 'Supplément crème vanille', priceDelta: 1.5, group: 'Supplément' },
    ],
  },
  {
    id: 'veloute_potimarron_chataigne',
    name: 'Velouté de potimarron rôti',
    category: 'Entrées',
    description:
      'Soupe onctueuse au potimarron bio, éclats de châtaignes grillées, huile de courge et croûtons à l’ail doux.',
    price: 9.5,
    available: true,
    featured: false,
    prepMinutes: 10,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: [],
    hasCookingOption: false,
    options: [
      { id: 'opt_croutons', label: 'Croûtons dorés à part', priceDelta: 1.5, group: 'Supplément' },
    ],
  },
  {
    id: 'cote_veau_morilles',
    name: 'Suprême de volaille & légumes glacés',
    category: 'Plats',
    description:
      'Suprême cuit basse température, carottes fanes et asperges glacées au beurre noisette, purée de céleri soyeuse.',
    price: 22.5,
    available: true,
    featured: false,
    prepMinutes: 20,
    tags: ['Halal', 'Sans gluten'],
    allergens: ['Lait', 'Céleri'],
    hasCookingOption: false,
    options: [
      { id: 'opt_sauce_poivre', label: 'Sauce poivre vert', priceDelta: 2, group: 'Sauce' },
    ],
  },
  {
    id: 'frites_maison_romarin',
    name: 'Frites fraîches au romarin',
    category: 'Accompagnements',
    description:
      'Pommes de terre Bintje taillées au couteau, double cuisson, sel de mer et romarin ciselé.',
    price: 5.5,
    available: true,
    featured: false,
    prepMinutes: 10,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: [],
    hasCookingOption: false,
    options: [
      { id: 'opt_aioli', label: 'Aïoli citronné maison', priceDelta: 1.5, group: 'Sauce' },
    ],
  },
  {
    id: 'legumes_saison_rotis',
    name: 'Légumes de saison rôtis',
    category: 'Accompagnements',
    description:
      'Carottes nouvelles, asperges vertes et choux de Bruxelles rôtis à l’huile d’olive et au thym citron.',
    price: 6.5,
    available: true,
    featured: false,
    prepMinutes: 12,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: [],
    hasCookingOption: false,
    options: [],
  },
  {
    id: 'limonade_gingembre_citron',
    name: 'Limonade artisanale gingembre',
    category: 'Boissons',
    description:
      'Infusion maison au gingembre frais, jus de citron jaune pressé, pointe de miel et eau pétillante (33 cl).',
    price: 4.5,
    available: true,
    featured: false,
    prepMinutes: 3,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: [],
    hasCookingOption: false,
    options: [],
  },
  {
    id: 'bissap_menthe_glace',
    name: 'Infusion glacée hibiscus & menthe',
    category: 'Boissons',
    description:
      'Fleurs d’hibiscus infusées à froid, feuilles de menthe fraîche et zestes d’orange douce (33 cl).',
    price: 4.5,
    available: true,
    featured: false,
    prepMinutes: 3,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: [],
    hasCookingOption: false,
    options: [],
  },
  {
    id: 'mousse_vanille_mangue',
    name: 'Crème légère vanille & mangue',
    category: 'Desserts',
    description:
      'Crème aérienne à la vanille de Madagascar, brunoise de mangue fraîche et zestes de citron vert.',
    price: 7.9,
    available: true,
    featured: false,
    prepMinutes: 5,
    tags: ['Végétarien', 'Sans gluten'],
    allergens: ['Lait'],
    hasCookingOption: false,
    options: [],
  },
];

export const INITIAL_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'zone_centre',
    name: 'Centre-ville & Vieille Ville',
    radiusKm: 2.5,
    minOrder: 15,
    fee: 2.5,
    estimatedMinutes: 25,
    active: true,
  },
  {
    id: 'zone_marais',
    name: 'Quartier des Arts & République',
    radiusKm: 4,
    minOrder: 20,
    fee: 3.5,
    estimatedMinutes: 35,
    active: true,
  },
  {
    id: 'zone_parc',
    name: 'Parc & Résidences Nord',
    radiusKm: 6,
    minOrder: 25,
    fee: 4.9,
    estimatedMinutes: 40,
    active: true,
  },
  {
    id: 'zone_campus',
    name: 'Campus & Quartier d’Affaires',
    radiusKm: 8,
    minOrder: 30,
    fee: 5.5,
    estimatedMinutes: 45,
    active: true,
  },
];

export const INITIAL_PROMOTIONS: Promotion[] = [
  {
    code: 'SOLAIRE10',
    label: '10 % de remise immédiate dès 25 € de commande',
    type: 'percent',
    value: 10,
    minOrder: 25,
    active: true,
    expiresAt: '2027-12-31',
  },
  {
    code: 'BIENVENUE',
    label: '5 € offerts sur votre première commande directe',
    type: 'fixed',
    value: 5,
    minOrder: 20,
    active: true,
    expiresAt: '2027-12-31',
  },
];

export const INITIAL_SETTINGS: RestaurantSettings = {
  name: 'Maison Solaire',
  tagline: 'Cuisine de saison préparée minute, livrée directement par notre équipe.',
  address: '14 rue des Artisans, 75003 Paris',
  phone: '+33 1 42 78 90 12',
  whatsapp: '33142789012',
  email: 'bonjour@maisonsolaire.fr',
  currency: 'EUR',
  taxRate: 10,
  openingHours: 'Mardi – Dimanche · 11h45 – 14h30 & 18h45 – 22h30',
  isClosedExceptionally: false,
  closureReason: '',
  promoBanner: 'Commande directe sans commission — 10 % offerts dès 25 € avec le code SOLAIRE10',
  aboutText:
    'Maison Solaire cuisine chaque matin des produits frais issus de producteurs régionaux. En commandant directement ici, vous soutenez un circuit court sans commission intermédiaire, avec des tarifs justes et un suivi en direct de la cuisine jusqu’à votre porte.',
  legalNotice:
    'Éditeur : Maison Solaire SAS · 14 rue des Artisans, 75003 Paris · Contact : bonjour@maisonsolaire.fr · Hébergement : Cloud sécurisé HTTPS.',
  termsText:
    'Les prix affichés s’entendent toutes taxes comprises (TVA détaillée sur chaque reçu). Les commandes peuvent être annulées sans frais tant que leur statut est « Commande reçue ». En cas d’indisponibilité exceptionnelle d’un produit, notre équipe vous contacte immédiatement pour remplacement ou remboursement.',
  privacyText:
    'Vos données personnelles (nom, téléphone, adresse, historique) servent exclusivement à préparer, livrer et suivre vos commandes. Conformément au RGPD, vous disposez d’un droit d’accès, de rectification et de suppression de votre compte. Aucune donnée de carte bancaire n’est stockée sur nos serveurs.',
  enableCard: true,
  enableMobileMoney: true,
  enableCash: true,
  enableWallet: true,
};

export const INITIAL_REVIEWS: ReviewRecord[] = [
  {
    id: 'rev_demo_1',
    orderId: 'demo_order_1',
    userId: 'demo_user_1',
    authorName: 'Camille Laurent',
    foodRating: 5,
    deliveryRating: 5,
    comment:
      'Demi-poulet rôti arrivé brûlant avec une peau parfaitement croustillante. Le suivi en direct rassure vraiment.',
  },
  {
    id: 'rev_demo_2',
    orderId: 'demo_order_2',
    userId: 'demo_user_2',
    authorName: 'Théo Moreau',
    foodRating: 5,
    deliveryRating: 4,
    comment:
      'La burrata et le saumon laqué sont impeccables. Commande bouclée en deux minutes depuis le téléphone.',
  },
  {
    id: 'rev_demo_3',
    orderId: 'demo_order_3',
    userId: 'demo_user_3',
    authorName: 'Nadia Benali',
    foodRating: 5,
    deliveryRating: 5,
    comment:
      'Enfin un restaurant qui propose le retrait direct sans frais cachés et une tarte au chocolat digne d’une pâtisserie.',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Quel est le délai moyen de livraison ?',
    a: 'Selon votre quartier, comptez entre 25 et 45 minutes dès confirmation par la cuisine. Le délai précis est affiché avant le paiement.',
  },
  {
    q: 'Puis-je commander sans créer de compte ?',
    a: 'Oui, le mode invité vous permet de valider votre commande rapidement avec votre nom, téléphone et adresse. La création d’un compte offre le suivi multi-appareils et le cumul de points fidélité.',
  },
  {
    q: 'Quels moyens de paiement sont acceptés ?',
    a: 'Carte bancaire (via prestataire certifié PCI-DSS, aucune donnée stockée), Mobile Money (MTN, Moov, Orange), espèces à la livraison ou au retrait, et portefeuille fidélité.',
  },
  {
    q: 'Comment fonctionne le programme de fidélité ?',
    a: 'Chaque tranche de 1 € dépensé rapporte 1 point fidélité. Dès 50 points cumulés, vous pouvez convertir vos points en remise immédiate dans le panier (50 pts = 5 €).',
  },
  {
    q: 'Comment annuler ou modifier ma commande ?',
    a: 'Vous pouvez annuler votre commande en un clic depuis l’onglet Suivi tant qu’elle est au statut « Commande reçue ». Une fois en préparation, contactez-nous directement par téléphone ou WhatsApp.',
  },
];
