import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Erreur inattendue' };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Une erreur technique est survenue. Veuillez recharger la page.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error?.includes('Missing or insufficient permissions')) {
          friendly =
            'Accès refusé par les règles de sécurité Firestore. Vérifiez votre connexion ou vos droits utilisateur.';
        } else if (parsed?.error?.toLowerCase().includes('quota exceeded')) {
          friendly =
            'Le quota quotidien de base de données est temporairement atteint. Il sera réinitialisé demain.';
        }
      } catch {
        // non-JSON error
      }
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-[#E4E4E1] rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#141416] mb-3">
              Interruption momentanée
            </h1>
            <p className="text-sm text-neutral-600 mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#164E3B] hover:bg-[#103B2C] rounded-lg transition-colors whitespace-nowrap"
            >
              Recharger la page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
