export default function StatCard({ icon: Icon, label, value, hint, tone = 'blue', loading }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <span className="stat-card__icon" aria-hidden="true">
          {Icon ? <Icon size={21} /> : null}
        </span>
        <span className="stat-card__label">{label}</span>
      </div>
      {loading ? (
        <span className="skeleton skeleton--value" aria-label="Carregando indicador" />
      ) : (
        <strong className="stat-card__value">{value}</strong>
      )}
      {hint ? <span className="stat-card__hint">{hint}</span> : null}
    </article>
  );
}
