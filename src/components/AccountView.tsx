import React, { useState } from 'react';
import { Gift, LogOut, MapPin, Plus, Trash2 } from 'lucide-react';
import { AddressRecord, UserProfile, UserRole } from '../types';
import { ROLE_LABELS } from '../lib/format';

interface AccountViewProps {
  isSignedIn: boolean;
  authReady: boolean;
  profile: UserProfile | null;
  role: UserRole;
  addresses: AddressRecord[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUpdatePhone: (phone: string) => Promise<void>;
  onAddAddress: (addr: {
    label: string;
    street: string;
    district: string;
    city: string;
    instructions: string;
    isDefault: boolean;
  }) => Promise<void>;
  onDeleteAddress: (id: string) => Promise<void>;
}

export const AccountView: React.FC<AccountViewProps> = ({
  isSignedIn,
  authReady,
  profile,
  role,
  addresses,
  onSignIn,
  onSignOut,
  onUpdatePhone,
  onAddAddress,
  onDeleteAddress,
}) => {
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savedNotice, setSavedNotice] = useState('');
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [label, setLabel] = useState('Domicile');
  const [street, setStreet] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [instructions, setInstructions] = useState('');

  React.useEffect(() => {
    setPhone(profile?.phone || '');
  }, [profile]);

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-neutral-500">
        Chargement de votre espace...
      </div>
    );
  }

  if (!isSignedIn || !profile) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-8 sm:p-10 text-center space-y-5">
          <h1 className="font-display text-3xl font-semibold text-[#141416]">
            Votre compte client
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Connectez-vous pour retrouver vos adresses enregistrées, suivre vos commandes en temps réel sur tous vos appareils et cumuler vos points fidélité.
          </p>
          <button
            type="button"
            onClick={() => onSignIn()}
            className="w-full sm:w-auto px-6 py-3 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg transition-colors cursor-pointer"
          >
            Continuer avec Google
          </button>
          <p className="text-xs text-neutral-400">
            L’authentification Google est activée par défaut. Vous pouvez également commander en mode invité directement depuis le panier.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500 mb-1">
            {ROLE_LABELS[role]} · {profile.email}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#141416]">
            {profile.displayName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onSignOut()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E4E4E1] text-neutral-700 hover:bg-[#F2F2F0] rounded-lg cursor-pointer self-start"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Déconnexion
        </button>
      </div>

      {/* Loyalty & Referral */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#141416]">
            <Gift className="w-4 h-4 text-[#164E3B]" aria-hidden="true" />
            Programme fidélité
          </div>
          <p className="font-mono tabular-nums text-3xl font-semibold text-[#164E3B]">
            {profile.loyaltyPoints} pts
          </p>
          <p className="text-xs text-neutral-500">
            1 € dépensé = 1 point. Dès 50 points, bénéficiez de 5 € de remise immédiate dans le panier.
          </p>
        </div>

        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-3">
          <p className="text-sm font-semibold text-[#141416]">Parrainage</p>
          <p className="font-mono text-lg font-medium text-[#141416]">{profile.referralCode}</p>
          <p className="text-xs text-neutral-500">
            Partagez ce code à vos proches pour cumuler davantage de récompenses lors de leurs commandes directes.
          </p>
        </div>
      </div>

      {/* Profile phone */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#141416]">Coordonnées</h2>
        <div className="flex flex-col sm:flex-row gap-3 max-w-md">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Téléphone de contact"
            className="flex-1 rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm focus:outline-none focus:border-[#164E3B]"
          />
          <button
            type="button"
            onClick={async () => {
              await onUpdatePhone(phone.trim());
              setSavedNotice('Téléphone mis à jour.');
              setTimeout(() => setSavedNotice(''), 2500);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Enregistrer
          </button>
        </div>
        {savedNotice && <p className="text-xs text-[#164E3B]">{savedNotice}</p>}
      </div>

      {/* Saved Address Book */}
      <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#164E3B]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#141416]">Carnet d’adresses</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAddrForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#164E3B] border border-[#164E3B] rounded-lg hover:bg-[#164E3B] hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Ajouter
          </button>
        </div>

        {showAddrForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onAddAddress({
                label: label.trim() || 'Adresse',
                street: street.trim(),
                district: district.trim(),
                city: city.trim(),
                instructions: instructions.trim(),
                isDefault: addresses.length === 0,
              });
              setStreet('');
              setDistrict('');
              setCity('');
              setInstructions('');
              setShowAddrForm(false);
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[#ECECE9]"
          >
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Libellé (Domicile, Bureau...)"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
            />
            <input
              required
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              placeholder="Numéro et rue"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
            />
            <input
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Quartier"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
            />
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ville"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
            />
            <input
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Digicode, étage, instructions..."
              className="sm:col-span-2 rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm"
            />
            <div className="sm:col-span-2 flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#164E3B] rounded-lg cursor-pointer"
              >
                Enregistrer l’adresse
              </button>
              <button
                type="button"
                onClick={() => setShowAddrForm(false)}
                className="px-4 py-2 text-xs text-neutral-600 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <p className="text-sm text-neutral-500">Aucune adresse enregistrée pour le moment.</p>
        ) : (
          <div className="divide-y divide-[#ECECE9]">
            {addresses.map((addr) => (
              <div key={addr.id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#141416]">
                    {addr.label}{' '}
                    {addr.isDefault && (
                      <span className="text-xs text-[#164E3B] font-normal">· Par défaut</span>
                    )}
                  </p>
                  <p className="text-sm text-neutral-600">
                    {addr.street}, {addr.district}, {addr.city}
                  </p>
                  {addr.instructions && (
                    <p className="text-xs text-neutral-500 mt-0.5">{addr.instructions}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAddress(addr.id)}
                  aria-label={`Supprimer ${addr.label}`}
                  className="p-2 text-neutral-400 hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
