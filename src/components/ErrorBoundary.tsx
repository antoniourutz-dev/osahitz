import { Component, type ErrorInfo, type ReactNode } from 'react';
import type { UILang } from '../types/osasun';

interface Props {
  children: ReactNode;
  lang?: UILang;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
}

/**
 * Top-level safety net so unexpected rendering faults show a calm bilingual recovery screen
 * without touching saved progress, favorites, or drafts in localStorage.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Keep error handling silent in production UI; recovery action is offered below.
  }

  private handleRecover = () => {
    this.setState({ hasError: false });
    if (this.props.onReset) {
      this.props.onReset();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    const eu = this.props.lang !== 'es';
    return (
      <div
        role="alert"
        className="max-w-lg mx-auto my-12 rounded-2xl border-2 border-[#1B2A32] bg-white p-6 space-y-4 shadow-[0_4px_0_0_#1B2A32]"
      >
        <p className="text-xs font-mono font-bold uppercase tracking-wider text-[#B42318]">
          {eu ? 'Ustekabeko errorea' : 'Error inesperado'}
        </p>
        <h1 className="font-display text-2xl font-extrabold text-[#1B2A32]">
          {eu ? 'Ezin izan da pantaila hau erakutsi' : 'No se ha podido mostrar esta pantalla'}
        </h1>
        <p className="text-sm text-[#51646F]">
          {eu
            ? 'Zure partidak, gogokoak eta aurrerapena nabigatzailean gordeta daude. Saiatu berriro kargatzen.'
            : 'Tus partidas, favoritos y progreso siguen guardados en el navegador. Puedes volver a intentarlo.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={this.handleRecover}
            className="tile-btn min-h-11 px-4 py-2 bg-[#0D7A82] text-white text-sm font-bold cursor-pointer"
          >
            {eu ? 'Saiatu berriro' : 'Volver a intentar'}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-11 px-4 py-2 rounded-xl border border-[#D6DDE0] bg-white text-sm font-bold text-[#1B2A32] cursor-pointer"
          >
            {eu ? 'Orria berritu' : 'Recargar página'}
          </button>
        </div>
      </div>
    );
  }
}
