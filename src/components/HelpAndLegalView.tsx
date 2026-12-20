import React, { useState } from 'react';
import { ChevronDown, MessageCircle, Phone } from 'lucide-react';
import { FAQ_ITEMS } from '../data/seedData';
import { RestaurantSettings } from '../types';

interface HelpAndLegalViewProps {
  settings: RestaurantSettings;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
  onSendMessage: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<void>;
}

export const HelpAndLegalView: React.FC<HelpAndLegalViewProps> = ({
  settings,
  isSignedIn,
  onSignIn,
  onSendMessage,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [legalTab, setLegalTab] = useState<'legal' | 'terms' | 'privacy'>('legal');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSendMessage({ name, email, subject, message });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div>
        <p className="text-xs text-neutral-500 mb-1">Assistance & informations</p>
        <h1 className="font-display text-3xl font-semibold text-[#141416]">
          Contact, FAQ & mentions légales
        </h1>
      </div>

      {/* Contact & Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#141416]">Nous joindre rapidement</h2>
            <p className="text-sm text-neutral-600">{settings.address}</p>
            <p className="text-xs text-neutral-500">{settings.openingHours}</p>
            <div className="pt-2 flex flex-col gap-2">
              <a
                href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#E4E4E1] rounded-lg hover:bg-[#F2F2F0] text-[#141416]"
              >
                <Phone className="w-4 h-4 text-[#164E3B]" aria-hidden="true" />
                {settings.phone}
              </a>
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Écrire sur WhatsApp
              </a>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-[#E4E4E1] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#141416]">Envoyer un message</h2>
          {sent && (
            <p className="text-xs text-[#164E3B] bg-[#164E3B]/5 border border-[#164E3B]/20 rounded-lg px-3 py-2">
              Merci, votre message a bien été transmis à notre équipe.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom complet"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2.5 text-sm focus:outline-none focus:border-[#164E3B]"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Adresse e-mail"
              className="rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2.5 text-sm focus:outline-none focus:border-[#164E3B]"
            />
          </div>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Objet (allergie, groupe, suivi...)"
            className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2.5 text-sm focus:outline-none focus:border-[#164E3B]"
          />
          <textarea
            required
            rows={3}
            minLength={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Comment pouvons-nous vous aider ?"
            className="w-full rounded-lg border border-[#E4E4E1] bg-[#FAFAFA] px-3 py-2 text-sm focus:outline-none focus:border-[#164E3B]"
          />
          <div className="flex items-center justify-between gap-4">
            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg cursor-pointer"
            >
              {sending ? 'Envoi...' : 'Envoyer'}
            </button>
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => onSignIn()}
                className="text-xs text-neutral-500 hover:text-[#164E3B] underline cursor-pointer"
              >
                Se connecter pour sauvegarder l’historique
              </button>
            )}
          </div>
        </form>
      </div>

      {/* FAQ */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#141416]">
          Questions fréquentes
        </h2>
        <div className="bg-white border border-[#E4E4E1] rounded-xl divide-y divide-[#ECECE9]">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-medium text-[#141416]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="px-6 pb-4 text-sm text-neutral-600 leading-relaxed">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Legal Tabs */}
      <section id="legal" className="space-y-4 scroll-mt-20">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F2F2F0] rounded-lg">
          {(
            [
              { id: 'legal', label: 'Mentions légales' },
              { id: 'terms', label: 'CGV & annulation' },
              { id: 'privacy', label: 'Confidentialité & RGPD' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLegalTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                legalTab === tab.id ? 'bg-white text-[#141416] shadow-xs' : 'text-neutral-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="bg-white border border-[#E4E4E1] rounded-xl p-6 text-sm text-neutral-600 leading-relaxed">
          {legalTab === 'legal' && settings.legalNotice}
          {legalTab === 'terms' && settings.termsText}
          {legalTab === 'privacy' && settings.privacyText}
        </div>
      </section>
    </div>
  );
};
