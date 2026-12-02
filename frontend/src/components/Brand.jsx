export default function Brand({ light = false, subtitle = 'Gestão logística' }) {
  return (
    <div className={`brand ${light ? 'brand--light' : ''}`}>
      <img src="/favicon.svg" alt="" width="40" height="40" className="brand__mark" />
      <div className="brand__text">
        <strong>Controle de Postes</strong>
        <span>e Cruzetas · {subtitle}</span>
      </div>
    </div>
  );
}
