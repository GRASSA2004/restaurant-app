import React, { useMemo, useState } from 'react';
import {
  Database,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  AuditLogRecord,
  ContactMessageRecord,
  DeliveryZone,
  OrderRecord,
  Promotion,
  RestaurantSettings,
  StaffRoleRecord,
  UserRole,
} from '../types';
import {
  downloadTextFile,
  exportToCsv,
  formatDateTime,
  formatMoney,
  ORDER_STATUS_LABELS,
  ROLE_LABELS,
  timestampToMs,
} from '../lib/format';

interface ZonesPromosPanelProps {
  zones: DeliveryZone[];
  promotions: Promotion[];
  currency: RestaurantSettings['currency'];
  onSaveZone: (zone: DeliveryZone) => Promise<void>;
  onDeleteZone: (id: string) => Promise<void>;
  onSavePromo: (promo: Promotion) => Promise<void>;
  onDeletePromo: (code: string) => Promise<void>;
}

export const ZonesPromosPanel: React.FC<ZonesPromosPanelProps> = ({
  zones,
  promotions,
  currency,
  onSaveZone,
  onDeleteZone,
  onSavePromo,
  onDeletePromo,
}) => {
  const [zName, setZName] = useState('');
  const [zRadius, setZRadius] = useState(3);
  const [zMin, setZMin] = useState(15);
  const [zFee, setZFee] = useState(3);
  const [zEta, setZEta] = useState(30);

  const [pCode, setPCode] = useState('');
  const [pLabel, setPLabel] = useState('');
  const [pType, setPType] = useState<'percent' | 'fixed'>('percent');
  const [pValue, setPValue] = useState(10);
  const [pMin, setPMin] = useState(20);
  const [pExp, setPExp] = useState('2027-12-31');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      {/* Zones */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-5">
        <h2 className="font-display text-xl font-semibold text-[#141416]">
          Zones et frais de livraison
        </h2>
        <div className="divide-y divide-[#ECECE9]">
          {zones.map((z) => (
            <div key={z.id} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium text-[#141416]">
                  {z.name}{' '}
                  <span className="text-xs text-neutral-500">
                    ({z.radiusKm} km · {z.estimatedMinutes} min)
                  </span>
                </p>
                <p className="text-xs text-neutral-500 tabular-nums">
                  Min {formatMoney(z.minOrder, currency)} · Frais {formatMoney(z.fee, currency)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSaveZone({ ...z, active: !z.active })}
                  className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                    z.active
                      ? 'border-[#164E3B] text-[#164E3B]'
                      : 'border-neutral-300 text-neutral-500'
                  }`}
                >
                  {z.active ? 'Active' : 'Suspendue'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteZone(z.id)}
                  aria-label={`Supprimer ${z.name}`}
                  className="p-1.5 text-neutral-400 hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!zName.trim()) return;
            await onSaveZone({
              id: `zone_${Date.now()}`,
              name: zName.trim(),
              radiusKm: Number(zRadius),
              minOrder: Number(zMin),
              fee: Number(zFee),
              estimatedMinutes: Number(zEta),
              active: true,
            });
            setZName('');
          }}
          className="pt-4 border-t border-[#ECECE9] grid grid-cols-2 gap-2.5 text-xs"
        >
          <input
            required
            value={zName}
            onChange={(e) => setZName(e.target.value)}
            placeholder="Nom du quartier / zone"
            className="col-span-2 rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
          />
          <label className="space-y-1">
            <span className="text-neutral-500">Rayon (km)</span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={zRadius}
              onChange={(e) => setZRadius(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-neutral-500">Délai (min)</span>
            <input
              type="number"
              min={10}
              value={zEta}
              onChange={(e) => setZEta(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-neutral-500">Minimum</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={zMin}
              onChange={(e) => setZMin(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-neutral-500">Frais livraison</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={zFee}
              onChange={(e) => setZFee(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono tabular-nums"
            />
          </label>
          <button
            type="submit"
            className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter la zone
          </button>
        </form>
      </div>

      {/* Promotions */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-5">
        <h2 className="font-display text-xl font-semibold text-[#141416]">
          Codes promotionnels
        </h2>
        <div className="divide-y divide-[#ECECE9]">
          {promotions.map((p) => (
            <div key={p.code} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-mono font-semibold text-[#141416]">
                  {p.code}{' '}
                  <span className="font-sans font-normal text-xs text-neutral-500">
                    · {p.type === 'percent' ? `-${p.value}%` : `-${formatMoney(p.value, currency)}`}
                  </span>
                </p>
                <p className="text-xs text-neutral-500">
                  {p.label} · Min {formatMoney(p.minOrder, currency)} · Exp. {p.expiresAt}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSavePromo({ ...p, active: !p.active })}
                  className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                    p.active
                      ? 'border-[#164E3B] text-[#164E3B]'
                      : 'border-neutral-300 text-neutral-500'
                  }`}
                >
                  {p.active ? 'Actif' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePromo(p.code)}
                  aria-label={`Supprimer ${p.code}`}
                  className="p-1.5 text-neutral-400 hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const code = pCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
            if (code.length < 2) return;
            await onSavePromo({
              code,
              label: pLabel.trim() || `Remise ${code}`,
              type: pType,
              value: Number(pValue),
              minOrder: Number(pMin),
              active: true,
              expiresAt: pExp,
            });
            setPCode('');
            setPLabel('');
          }}
          className="pt-4 border-t border-[#ECECE9] grid grid-cols-2 gap-2.5 text-xs"
        >
          <input
            required
            value={pCode}
            onChange={(e) => setPCode(e.target.value.toUpperCase())}
            placeholder="CODE (ex. MIDI15)"
            className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 font-mono uppercase"
          />
          <select
            value={pType}
            onChange={(e) => setPType(e.target.value as 'percent' | 'fixed')}
            className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
          >
            <option value="percent">Pourcentage (%)</option>
            <option value="fixed">Montant fixe</option>
          </select>
          <input
            required
            value={pLabel}
            onChange={(e) => setPLabel(e.target.value)}
            placeholder="Description courte"
            className="col-span-2 rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
          />
          <label className="space-y-1">
            <span className="text-neutral-500">Valeur</span>
            <input
              type="number"
              min={1}
              value={pValue}
              onChange={(e) => setPValue(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-neutral-500">Min commande</span>
            <input
              type="number"
              min={0}
              value={pMin}
              onChange={(e) => setPMin(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono tabular-nums"
            />
          </label>
          <label className="col-span-2 space-y-1">
            <span className="text-neutral-500">Date d’expiration</span>
            <input
              type="date"
              value={pExp}
              onChange={(e) => setPExp(e.target.value)}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-1.5 font-mono"
            />
          </label>
          <button
            type="submit"
            className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer la promotion
          </button>
        </form>
      </div>
    </div>
  );
};

interface StatsPanelProps {
  orders: OrderRecord[];
  currency: RestaurantSettings['currency'];
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ orders, currency }) => {
  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled'),
    [orders]
  );

  const revenue = useMemo(
    () => validOrders.reduce((s, o) => s + o.total - o.refundAmount, 0),
    [validOrders]
  );

  const avgBasket = validOrders.length > 0 ? revenue / validOrders.length : 0;

  const topDishes = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; rev: number }>();
    validOrders.forEach((o) => {
      o.items.forEach((line) => {
        const cur = map.get(line.itemId) || { name: line.name, qty: 0, rev: 0 };
        cur.qty += line.quantity;
        cur.rev += line.totalPrice;
        map.set(line.itemId, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [validOrders]);

  const peakHours = useMemo(() => {
    const buckets = [11, 12, 13, 14, 18, 19, 20, 21, 22].map((h) => ({ hour: h, count: 0 }));
    validOrders.forEach((o) => {
      const h = new Date(timestampToMs(o.createdAt, o.createdAtMs)).getHours();
      const target = buckets.find((b) => b.hour === h);
      if (target) target.count += 1;
    });
    return buckets;
  }, [validOrders]);

  const maxCount = Math.max(1, ...peakHours.map((b) => b.count));

  const handleCsvExport = () => {
    exportToCsv(
      'commandes_maison_solaire.csv',
      ['Numéro', 'Date', 'Client', 'Mode', 'Statut', 'Sous-total', 'Remise', 'Livraison', 'TVA', 'Total', 'Remboursé'],
      orders.map((o) => [
        o.orderNumber,
        formatDateTime(timestampToMs(o.createdAt, o.createdAtMs)),
        o.customerName,
        o.mode,
        ORDER_STATUS_LABELS[o.status],
        o.subtotal.toFixed(2),
        o.discount.toFixed(2),
        o.deliveryFee.toFixed(2),
        o.taxAmount.toFixed(2),
        o.total.toFixed(2),
        o.refundAmount.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold text-[#141416]">
          Statistiques & exports
        </h2>
        <button
          type="button"
          onClick={handleCsvExport}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Exporter CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-5">
          <p className="text-xs text-neutral-500">Chiffre d’affaires net</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#141416] mt-1">
            {formatMoney(revenue, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-5">
          <p className="text-xs text-neutral-500">Commandes valides</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#141416] mt-1">
            {validOrders.length}
          </p>
        </div>
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-5">
          <p className="text-xs text-neutral-500">Panier moyen</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#141416] mt-1">
            {formatMoney(avgBasket, currency)}
          </p>
        </div>
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-5">
          <p className="text-xs text-neutral-500">Annulations</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#141416] mt-1">
            {orders.length - validOrders.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Peak hours chart */}
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#141416]">Heures de pointe</h3>
          <div className="flex items-end justify-between gap-2 h-40 pt-4">
            {peakHours.map((b) => {
              const pct = Math.max(6, Math.round((b.count / maxCount) * 100));
              return (
                <div key={b.hour} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono tabular-nums text-[10px] text-neutral-500">
                    {b.count}
                  </span>
                  <div
                    className="w-full rounded-t bg-[#164E3B]/85 transition-all"
                    style={{ height: `${b.count === 0 ? 4 : pct}%` }}
                  />
                  <span className="font-mono text-[10px] text-neutral-500">{b.hour}h</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Best sellers */}
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#141416]">Plats les plus vendus</h3>
          {topDishes.length === 0 ? (
            <p className="text-sm text-neutral-500">Les ventes apparaîtront dès la première commande.</p>
          ) : (
            <div className="divide-y divide-[#ECECE9] text-sm">
              {topDishes.map((d) => (
                <div key={d.name} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[#141416] truncate">{d.name}</span>
                  <span className="font-mono tabular-nums text-xs text-neutral-600 shrink-0">
                    {d.qty} vendus · {formatMoney(d.rev, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface AdminPanelProps {
  settings: RestaurantSettings;
  staffRoles: StaffRoleRecord[];
  auditLogs: AuditLogRecord[];
  messages: ContactMessageRecord[];
  orders: OrderRecord[];
  isAdmin: boolean;
  onSaveSettings: (s: RestaurantSettings) => Promise<void>;
  onSaveStaffRole: (record: { uid: string; displayName: string; role: UserRole; active: boolean }) => Promise<void>;
  onResolveMessage: (id: string, resolved: boolean) => Promise<void>;
  onSeedFirestore: () => Promise<void>;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  settings,
  staffRoles,
  auditLogs,
  messages,
  orders,
  isAdmin,
  onSaveSettings,
  onSaveStaffRole,
  onResolveMessage,
  onSeedFirestore,
}) => {
  const [draft, setDraft] = useState<RestaurantSettings>(settings);
  const [savedMsg, setSavedMsg] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('employe');

  React.useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleJsonBackup = () => {
    downloadTextFile(
      'sauvegarde_maison_solaire.json',
      JSON.stringify({ exportedAt: new Date().toISOString(), settings, orders, staffRoles, auditLogs }, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-8">
      {/* Database seed & backup toolbar */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#141416]">Sauvegardes & initialisation</p>
          <p className="text-xs text-neutral-500">
            Synchronisez le catalogue de démonstration dans Firestore ou exportez vos données.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedFirestore();
                  setSavedMsg('Catalogue, zones, promotions et paramètres enregistrés dans Firestore.');
                } finally {
                  setSeeding(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Initialisation...' : 'Initialiser Firestore'}
            </button>
          )}
          <button
            type="button"
            onClick={handleJsonBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E4E4E1] text-[#141416] rounded-lg hover:bg-[#F2F2F0] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Sauvegarde JSON
          </button>
        </div>
      </div>

      {savedMsg && (
        <p className="text-xs text-[#164E3B] bg-[#164E3B]/5 border border-[#164E3B]/20 rounded-lg px-4 py-2.5">
          {savedMsg}
        </p>
      )}

      {/* General Settings & Content (A-02, A-03) */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSaveSettings(draft);
          setSavedMsg('Paramètres et contenus enregistrés.');
          setTimeout(() => setSavedMsg(''), 3000);
        }}
        className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-5"
      >
        <h2 className="font-display text-xl font-semibold text-[#141416]">
          Paramètres généraux & contenus
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <label className="space-y-1">
            <span className="text-xs text-neutral-500">Nom de l’enseigne</span>
            <input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-neutral-500">Devise</span>
            <select
              value={draft.currency}
              onChange={(e) => setDraft({ ...draft, currency: e.target.value as RestaurantSettings['currency'] })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
            >
              <option value="EUR">EUR (€)</option>
              <option value="XOF">XOF (FCFA)</option>
              <option value="USD">USD ($)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-neutral-500">Taux de TVA (%)</span>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={draft.taxRate}
              onChange={(e) => setDraft({ ...draft, taxRate: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 font-mono tabular-nums"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-xs text-neutral-500">Horaires d’ouverture</span>
            <input
              value={draft.openingHours}
              onChange={(e) => setDraft({ ...draft, openingHours: e.target.value })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-neutral-500">WhatsApp (chiffres)</span>
            <input
              value={draft.whatsapp}
              onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 font-mono"
            />
          </label>
          <label className="space-y-1 sm:col-span-3">
            <span className="text-xs text-neutral-500">Bannière promotionnelle</span>
            <input
              value={draft.promoBanner}
              onChange={(e) => setDraft({ ...draft, promoBanner: e.target.value })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm pt-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isClosedExceptionally}
              onChange={(e) => setDraft({ ...draft, isClosedExceptionally: e.target.checked })}
              className="accent-[#B91C1C]"
            />
            <span className="text-[#B91C1C] font-medium">Fermeture exceptionnelle</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enableCard}
              onChange={(e) => setDraft({ ...draft, enableCard: e.target.checked })}
              className="accent-[#164E3B]"
            />
            Carte bancaire
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enableMobileMoney}
              onChange={(e) => setDraft({ ...draft, enableMobileMoney: e.target.checked })}
              className="accent-[#164E3B]"
            />
            Mobile Money
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enableCash}
              onChange={(e) => setDraft({ ...draft, enableCash: e.target.checked })}
              className="accent-[#164E3B]"
            />
            Espèces
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enableWallet}
              onChange={(e) => setDraft({ ...draft, enableWallet: e.target.checked })}
              className="accent-[#164E3B]"
            />
            Portefeuille fidélité
          </label>
        </div>

        {draft.isClosedExceptionally && (
          <input
            value={draft.closureReason}
            onChange={(e) => setDraft({ ...draft, closureReason: e.target.value })}
            placeholder="Motif de la fermeture exceptionnelle..."
            className="w-full rounded-lg border border-[#B91C1C]/40 bg-[#FAFAFA] px-3 py-2 text-sm"
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
          <label className="space-y-1">
            <span className="text-xs text-neutral-500">Mentions légales</span>
            <textarea
              rows={2}
              value={draft.legalNotice}
              onChange={(e) => setDraft({ ...draft, legalNotice: e.target.value })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-neutral-500">CGV & politique d’annulation</span>
            <textarea
              rows={2}
              value={draft.termsText}
              onChange={(e) => setDraft({ ...draft, termsText: e.target.value })}
              className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-xs"
            />
          </label>
        </div>

        {isAdmin && (
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
          >
            Enregistrer les paramètres
          </button>
        )}
      </form>

      {/* Staff & Roles (A-01) */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#141416]">
          Équipe & rôles (RBAC)
        </h2>
        <div className="divide-y divide-[#ECECE9] text-sm">
          {staffRoles.length === 0 ? (
            <p className="text-neutral-500 py-2">
              Aucun compte supplémentaire configuré. L’administrateur principal a tous les droits.
            </p>
          ) : (
            staffRoles.map((sr) => (
              <div key={sr.uid} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-[#141416]">{sr.displayName}</p>
                  <p className="text-xs font-mono text-neutral-500">
                    {sr.uid} · {ROLE_LABELS[sr.role]}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() =>
                      onSaveStaffRole({
                        uid: sr.uid,
                        displayName: sr.displayName,
                        role: sr.role,
                        active: !sr.active,
                      })
                    }
                    className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                      sr.active ? 'border-[#164E3B] text-[#164E3B]' : 'border-neutral-300 text-neutral-500'
                    }`}
                  >
                    {sr.active ? 'Actif' : 'Inactif'}
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {isAdmin && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newUid.trim() || !newName.trim()) return;
              await onSaveStaffRole({
                uid: newUid.trim(),
                displayName: newName.trim(),
                role: newRole,
                active: true,
              });
              setNewUid('');
              setNewName('');
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-3 border-t border-[#ECECE9] text-xs"
          >
            <input
              required
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="UID utilisateur Firebase"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 font-mono"
            />
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nom complet"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2"
            >
              <option value="livreur">Livreur</option>
              <option value="employe">Employé cuisine</option>
              <option value="gerant">Gérant / Restaurateur</option>
              <option value="admin">Administrateur</option>
            </select>
            <button
              type="submit"
              className="py-2 font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
            >
              Attribuer le rôle
            </button>
          </form>
        )}
      </div>

      {/* Contact Messages & Audit Logs (A-04) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-[#141416]">Messages clients</h3>
          {messages.length === 0 ? (
            <p className="text-xs text-neutral-500">Aucun message en attente.</p>
          ) : (
            <div className="divide-y divide-[#ECECE9] text-xs">
              {messages.slice(0, 8).map((m) => (
                <div key={m.id} className="py-3 space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-[#141416]">{m.subject}</span>
                    <button
                      type="button"
                      onClick={() => onResolveMessage(m.id, !m.resolved)}
                      className="text-[#164E3B] underline cursor-pointer"
                    >
                      {m.resolved ? 'Réouvrir' : 'Traité'}
                    </button>
                  </div>
                  <p className="text-neutral-600">{m.message}</p>
                  <p className="text-neutral-400">
                    {m.name} · {m.email}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-[#141416]">Journal d’activité</h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-neutral-500">Les actions sensibles seront tracées ici.</p>
          ) : (
            <div className="divide-y divide-[#ECECE9] text-xs max-h-72 overflow-y-auto">
              {auditLogs.slice(0, 20).map((log) => (
                <div key={log.id} className="py-2.5">
                  <p className="font-medium text-[#141416]">
                    {log.action}{' '}
                    <span className="font-normal text-neutral-500">· {log.actorName}</span>
                  </p>
                  <p className="text-neutral-500">
                    {log.details} · {formatDateTime(timestampToMs(log.createdAt, log.createdAtMs))}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
