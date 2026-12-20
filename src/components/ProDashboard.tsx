import React, { useMemo, useState } from 'react';
import {
  Plus,
  Printer,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AuditLogRecord,
  ContactMessageRecord,
  DeliveryZone,
  DishCategory,
  MenuItem,
  OrderRecord,
  OrderStatus,
  Promotion,
  RestaurantSettings,
  StaffRoleRecord,
  UserRole,
} from '../types';
import { DISH_CATEGORIES } from '../data/seedData';
import {
  formatDateTime,
  formatMoney,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  ROLE_LABELS,
  timestampToMs,
} from '../lib/format';
import { AdminPanel, StatsPanel, ZonesPromosPanel } from './ProAdminPanels';

interface ProDashboardProps {
  isSignedIn: boolean;
  userRole: UserRole;
  userUid: string;
  userName: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSignIn: () => Promise<void>;
  settings: RestaurantSettings;
  orders: OrderRecord[];
  menuItems: MenuItem[];
  zones: DeliveryZone[];
  promotions: Promotion[];
  staffRoles: StaffRoleRecord[];
  auditLogs: AuditLogRecord[];
  messages: ContactMessageRecord[];
  onUpdateOrderStatus: (order: OrderRecord, status: OrderStatus, reason?: string) => Promise<void>;
  onAssignCourier: (order: OrderRecord, courierId: string, courierName: string) => Promise<void>;
  onRefundOrder: (order: OrderRecord, amount: number) => Promise<void>;
  onPrintOrder: (order: OrderRecord, mode: 'kitchen' | 'customer') => void;
  onSaveMenuItem: (item: MenuItem) => Promise<void>;
  onToggleAvailability: (item: MenuItem) => Promise<void>;
  onDeleteMenuItem: (id: string) => Promise<void>;
  onSaveZone: (zone: DeliveryZone) => Promise<void>;
  onDeleteZone: (id: string) => Promise<void>;
  onSavePromo: (promo: Promotion) => Promise<void>;
  onDeletePromo: (code: string) => Promise<void>;
  onSaveSettings: (s: RestaurantSettings) => Promise<void>;
  onSaveStaffRole: (r: { uid: string; displayName: string; role: UserRole; active: boolean }) => Promise<void>;
  onResolveMessage: (id: string, resolved: boolean) => Promise<void>;
  onSeedFirestore: () => Promise<void>;
}

type ProTab = 'orders' | 'deliveries' | 'menu' | 'zones' | 'stats' | 'admin';

export const ProDashboard: React.FC<ProDashboardProps> = ({
  isSignedIn,
  userRole,
  userUid,
  userName,
  soundEnabled,
  onToggleSound,
  onSignIn,
  settings,
  orders,
  menuItems,
  zones,
  promotions,
  staffRoles,
  auditLogs,
  messages,
  onUpdateOrderStatus,
  onAssignCourier,
  onRefundOrder,
  onPrintOrder,
  onSaveMenuItem,
  onToggleAvailability,
  onDeleteMenuItem,
  onSaveZone,
  onDeleteZone,
  onSavePromo,
  onDeletePromo,
  onSaveSettings,
  onSaveStaffRole,
  onResolveMessage,
  onSeedFirestore,
}) => {
  const isStaff = ['admin', 'gerant', 'employe', 'livreur'].includes(userRole);
  const isManager = userRole === 'admin' || userRole === 'gerant';
  const isAdmin = userRole === 'admin';

  const [tab, setTab] = useState<ProTab>(userRole === 'livreur' ? 'deliveries' : 'orders');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');

  // Menu editor state
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dName, setDName] = useState('');
  const [dCat, setDCat] = useState<DishCategory>('Plats');
  const [dPrice, setDPrice] = useState(16);
  const [dPrep, setDPrep] = useState(15);
  const [dDesc, setDDesc] = useState('');
  const [dTags, setDTags] = useState('Halal');
  const [dAllergens, setDAllergens] = useState('');
  const [dFeatured, setDFeatured] = useState(false);

  const couriers = useMemo(
    () => staffRoles.filter((s) => s.role === 'livreur' && s.active),
    [staffRoles]
  );

  const filteredOrders = useMemo(
    () => (statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)),
    [orders, statusFilter]
  );

  const deliveryOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.mode === 'delivery' &&
          (isManager || o.courierId === userUid || !o.courierId)
      ),
    [orders, isManager, userUid]
  );

  if (!isSignedIn || !isStaff) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-8 sm:p-10 text-center space-y-5">
          <h1 className="font-display text-3xl font-semibold text-[#141416]">
            Espace Restaurateur & Admin
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Cet espace sécurisé est réservé à l’équipe (administrateur, gérant, employé cuisine et livreurs) pour piloter les commandes en temps réel, la carte, les zones et les statistiques.
          </p>
          {!isSignedIn ? (
            <button
              type="button"
              onClick={() => onSignIn()}
              className="px-6 py-3 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg cursor-pointer"
            >
              Connexion équipe (Google)
            </button>
          ) : (
            <p className="text-xs text-[#B91C1C]">
              Votre compte ({ROLE_LABELS[userRole]}) ne dispose pas encore d’un rôle équipe. Demandez à l’administrateur de vous attribuer un rôle avec votre UID :{' '}
              <span className="font-mono select-all">{userUid}</span>
            </p>
          )}
        </div>
      </div>
    );
  }

  const nextStatus = (current: OrderStatus): OrderStatus | null => {
    const map: Partial<Record<OrderStatus, OrderStatus>> = {
      received: 'confirmed',
      confirmed: 'preparing',
      preparing: 'ready_or_delivering',
      ready_or_delivering: 'delivered',
    };
    return map[current] || null;
  };

  const resetDishForm = () => {
    setEditingDish(null);
    setDName('');
    setDCat('Plats');
    setDPrice(16);
    setDPrep(15);
    setDDesc('');
    setDTags('');
    setDAllergens('');
    setDFeatured(false);
  };

  const startEditDish = (item: MenuItem) => {
    setEditingDish(item);
    setDName(item.name);
    setDCat(item.category);
    setDPrice(item.price);
    setDPrep(item.prepMinutes);
    setDDesc(item.description);
    setDTags(item.tags.join(', '));
    setDAllergens(item.allergens.join(', '));
    setDFeatured(item.featured);
  };

  const tabs: { id: ProTab; label: string; show: boolean }[] = [
    { id: 'orders', label: `Commandes (${orders.filter((o) => o.status === 'received').length})`, show: userRole !== 'livreur' },
    { id: 'deliveries', label: 'Livraisons', show: true },
    { id: 'menu', label: 'Menu & ruptures', show: userRole !== 'livreur' },
    { id: 'zones', label: 'Zones & promos', show: isManager },
    { id: 'stats', label: 'Statistiques', show: isManager },
    { id: 'admin', label: 'Administration', show: isManager },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500 mb-1">
            {ROLE_LABELS[userRole]} · {userName}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#141416]">
            Pilotage restaurant
          </h1>
        </div>
        <button
          type="button"
          onClick={onToggleSound}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer self-start ${
            soundEnabled
              ? 'border-[#164E3B] text-[#164E3B] bg-[#164E3B]/5'
              : 'border-[#E4E4E1] text-neutral-600'
          }`}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          {soundEnabled ? 'Alerte sonore active' : 'Alerte sonore coupée'}
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F2F2F0] rounded-lg overflow-x-auto max-w-full">
        {tabs
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-white text-[#141416] shadow-xs' : 'text-neutral-600 hover:text-[#141416]'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {/* ORDERS TAB (R-01) */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              ['all', 'received', 'confirmed', 'preparing', 'ready_or_delivering', 'delivered', 'cancelled'] as const
            ).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-md border cursor-pointer whitespace-nowrap ${
                  statusFilter === s
                    ? 'border-[#164E3B] text-[#164E3B] bg-[#164E3B]/5 font-medium'
                    : 'border-[#E4E4E1] bg-white text-neutral-600'
                }`}
              >
                {s === 'all' ? 'Toutes' : ORDER_STATUS_LABELS[s]}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E4E4E1] rounded-xl p-10 text-center text-sm text-neutral-500">
              Aucune commande dans ce filtre pour le moment.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const next = nextStatus(order.status);
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E4E4E1] rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                          <span className="font-mono font-semibold text-sm text-[#141416]">
                            {order.orderNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateTime(timestampToMs(order.createdAt, order.createdAtMs))}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${ORDER_STATUS_TONES[order.status]}`}>
                            {ORDER_STATUS_LABELS[order.status]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{order.mode === 'delivery' ? 'Livraison' : 'Retrait'}</span>
                        </div>
                        <p className="text-sm font-medium text-[#141416] mt-1">
                          {order.customerName} · {order.customerPhone}
                        </p>
                        {order.mode === 'delivery' && order.address && (
                          <p className="text-xs text-neutral-600 mt-0.5">
                            {order.address} {order.zoneName ? `(${order.zoneName})` : ''}
                          </p>
                        )}
                      </div>

                      <div className="text-left lg:text-right">
                        <p className="font-mono tabular-nums text-lg font-semibold text-[#141416]">
                          {formatMoney(order.total, settings.currency)}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-neutral-700 border-t border-[#ECECE9] pt-3 space-y-1">
                      {order.items.map((line, i) => (
                        <p key={`${line.itemId}_${i}`}>
                          <strong>{line.quantity}× {line.name}</strong>
                          {line.cooking ? ` · ${line.cooking}` : ''}
                          {line.optionsLabel ? ` · ${line.optionsLabel}` : ''}
                          {line.remarks ? ` · Note : « ${line.remarks} »` : ''}
                        </p>
                      ))}
                      {order.notes && <p className="text-neutral-500 italic">Note client : {order.notes}</p>}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECECE9] pt-3">
                      <div className="flex flex-wrap gap-2">
                        {next && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order, next)}
                            className="px-3.5 py-2 text-xs font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            Passer à : {ORDER_STATUS_LABELS[next]}
                          </button>
                        )}
                        {order.status !== 'delivered' && order.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => onUpdateOrderStatus(order, 'cancelled', 'Annulée par le restaurant')}
                            className="px-3 py-2 text-xs font-medium text-[#B91C1C] border border-[#B91C1C]/35 rounded-lg hover:bg-[#B91C1C]/5 cursor-pointer"
                          >
                            Annuler
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onPrintOrder(order, 'kitchen')}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#E4E4E1] rounded-lg hover:bg-[#F2F2F0] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Ticket cuisine
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintOrder(order, 'customer')}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#E4E4E1] rounded-lg hover:bg-[#F2F2F0] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Reçu client
                        </button>
                      </div>

                      {isManager && (
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {order.mode === 'delivery' && (
                            <select
                              value={order.courierId || ''}
                              onChange={(e) => {
                                const cid = e.target.value;
                                const found = couriers.find((c) => c.uid === cid);
                                onAssignCourier(order, cid, found?.displayName || 'Livreur');
                              }}
                              aria-label="Attribuer un livreur"
                              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-2.5 py-1.5"
                            >
                              <option value="">Attribuer livreur...</option>
                              <option value={userUid}>{userName} (moi)</option>
                              {couriers.map((c) => (
                                <option key={c.uid} value={c.uid}>
                                  {c.displayName}
                                </option>
                              ))}
                            </select>
                          )}
                          {order.refundAmount === 0 && !order.isGuestLocal && order.status !== 'received' && (
                            <button
                              type="button"
                              onClick={() => onRefundOrder(order, order.total)}
                              className="px-2.5 py-1.5 text-xs text-[#B45309] border border-[#B45309]/40 rounded-lg hover:bg-[#B45309]/5 cursor-pointer"
                            >
                              Rembourser
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DELIVERIES TAB (R-08) */}
      {tab === 'deliveries' && (
        <div className="space-y-3">
          {deliveryOrders.length === 0 ? (
            <div className="bg-white border border-[#E4E4E1] rounded-xl p-10 text-center text-sm text-neutral-500">
              Aucune livraison en cours ou assignée.
            </div>
          ) : (
            deliveryOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#E4E4E1] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-mono text-sm font-semibold text-[#141416]">
                    {order.orderNumber} · {ORDER_STATUS_LABELS[order.status]}
                  </p>
                  <p className="text-sm text-[#141416]">
                    {order.customerName} — {order.customerPhone}
                  </p>
                  <p className="text-xs text-neutral-600">
                    {order.address} {order.zoneName ? `(${order.zoneName})` : ''}
                  </p>
                  {order.courierName && (
                    <p className="text-xs text-[#164E3B]">Livreur assigné : {order.courierName}</p>
                  )}
                </div>

                {order.status === 'ready_or_delivering' && (
                  <button
                    type="button"
                    onClick={() => onUpdateOrderStatus(order, 'delivered')}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Marquer livrée
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* MENU TAB (R-02, R-03) */}
      {tab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E4E4E1] rounded-xl divide-y divide-[#ECECE9]">
            {menuItems.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141416] truncate">{item.name}</p>
                  <p className="text-xs text-neutral-500">
                    {item.category} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatMoney(item.price, settings.currency)}
                    </span>
                    {item.featured ? ' · À la une' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAvailability(item)}
                    className={`px-2.5 py-1 text-xs rounded border cursor-pointer whitespace-nowrap ${
                      item.available
                        ? 'border-[#164E3B] text-[#164E3B]'
                        : 'border-[#B91C1C] text-[#B91C1C]'
                    }`}
                  >
                    {item.available ? 'Disponible' : 'Rupture'}
                  </button>
                  {isManager && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEditDish(item)}
                        className="text-xs text-neutral-600 hover:text-[#141416] underline cursor-pointer"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMenuItem(item.id)}
                        aria-label={`Supprimer ${item.name}`}
                        className="p-1.5 text-neutral-400 hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {isManager && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!dName.trim()) return;
                await onSaveMenuItem({
                  id: editingDish?.id || `plat_${Date.now()}`,
                  name: dName.trim(),
                  category: dCat,
                  description: dDesc.trim() || 'Préparation fraîche de saison.',
                  price: Number(dPrice),
                  imageUrl: editingDish?.imageUrl,
                  available: editingDish?.available ?? true,
                  featured: dFeatured,
                  prepMinutes: Number(dPrep),
                  tags: dTags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 8),
                  allergens: dAllergens
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 10),
                  hasCookingOption: editingDish?.hasCookingOption ?? false,
                  options: editingDish?.options ?? [],
                });
                resetDishForm();
              }}
              className="lg:col-span-5 bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-3 text-sm"
            >
              <h2 className="font-display text-xl font-semibold text-[#141416]">
                {editingDish ? 'Modifier le plat' : 'Ajouter un plat'}
              </h2>
              <input
                required
                value={dName}
                onChange={(e) => setDName(e.target.value)}
                placeholder="Nom du plat"
                className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
              />
              <select
                value={dCat}
                onChange={(e) => setDCat(e.target.value as DishCategory)}
                className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
              >
                {DISH_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-500">Prix</span>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={dPrice}
                    onChange={(e) => setDPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 font-mono tabular-nums"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-neutral-500">Préparation (min)</span>
                  <input
                    type="number"
                    min={1}
                    value={dPrep}
                    onChange={(e) => setDPrep(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 font-mono tabular-nums"
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={dDesc}
                onChange={(e) => setDDesc(e.target.value)}
                placeholder="Description appétissante du plat..."
                className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
              />
              <input
                value={dTags}
                onChange={(e) => setDTags(e.target.value)}
                placeholder="Tags (Végétarien, Halal, Épicé...)"
                className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-xs"
              />
              <input
                value={dAllergens}
                onChange={(e) => setDAllergens(e.target.value)}
                placeholder="Allergènes (Gluten, Lait...)"
                className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-xs"
              />
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={dFeatured}
                  onChange={(e) => setDFeatured(e.target.checked)}
                  className="accent-[#164E3B]"
                />
                Mettre en avant dans les plats signatures
              </label>
              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingDish ? 'Mettre à jour' : 'Ajouter au menu'}
                </button>
                {editingDish && (
                  <button
                    type="button"
                    onClick={resetDishForm}
                    className="px-4 py-2 text-xs text-neutral-600 cursor-pointer"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      )}

      {tab === 'zones' && isManager && (
        <ZonesPromosPanel
          zones={zones}
          promotions={promotions}
          currency={settings.currency}
          onSaveZone={onSaveZone}
          onDeleteZone={onDeleteZone}
          onSavePromo={onSavePromo}
          onDeletePromo={onDeletePromo}
        />
      )}

      {tab === 'stats' && isManager && (
        <StatsPanel orders={orders} currency={settings.currency} />
      )}

      {tab === 'admin' && isManager && (
        <AdminPanel
          settings={settings}
          staffRoles={staffRoles}
          auditLogs={auditLogs}
          messages={messages}
          orders={orders}
          isAdmin={isAdmin}
          onSaveSettings={onSaveSettings}
          onSaveStaffRole={onSaveStaffRole}
          onResolveMessage={onResolveMessage}
          onSeedFirestore={onSeedFirestore}
        />
      )}
    </div>
  );
};
