import { Loader2 } from 'lucide-react';

export function Loader({ label = 'Carregando...', inline = false }) {
  return (
    <div className={inline ? 'loader loader--inline' : 'loader'} role="status">
      <Loader2 size={22} className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function LoadingScreen({ label = 'Carregando o sistema...' }) {
  return (
    <div className="loading-screen">
      <div className="loading-screen__brand">
        <img src="/favicon.svg" alt="" width="48" height="48" />
        <div>
          <strong>Controle de Postes e Cruzetas</strong>
          <span>Gestão logística</span>
        </div>
      </div>
      <Loader label={label} />
    </div>
  );
}

export default Loader;
