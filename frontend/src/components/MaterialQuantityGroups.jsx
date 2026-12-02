import { Layers3, Package } from 'lucide-react';
import { MATERIAL_GROUPS } from '../utils/constants.js';
import { formatNumber } from '../utils/format.js';

export default function MaterialQuantityGroups({
  materials,
  values,
  errors,
  onChange,
  disabled = false,
}) {
  return (
    <div className="material-groups">
      {MATERIAL_GROUPS.map((group) => {
        const groupMaterials = materials.filter(
          (material) =>
            material.type === group.type && material.category === group.category,
        );
        const filled = groupMaterials.filter(
          (material) => String(values[material.id] ?? '').trim() !== '',
        ).length;
        const subtotal = groupMaterials.reduce(
          (sum, material) => sum + (Number(values[material.id]) || 0),
          0,
        );

        return (
          <section className="material-group card" key={group.key}>
            <header className="material-group__header">
              <span className={`material-group__icon material-group__icon--${group.type.toLowerCase()}`}>
                {group.category === 'POSTE' ? (
                  <Layers3 size={20} aria-hidden="true" />
                ) : (
                  <Package size={20} aria-hidden="true" />
                )}
              </span>
              <div>
                <span className="material-group__type">{group.typeLabel}</span>
                <h3>{group.categoryLabel}</h3>
              </div>
              <span className="material-group__count">
                {groupMaterials.length}{' '}
                {groupMaterials.length === 1 ? 'material' : 'materiais'}
              </span>
            </header>

            {groupMaterials.length === 0 ? (
              <p className="material-group__empty">
                Nenhum material ativo nesta categoria.
              </p>
            ) : (
              <>
                <div className="material-row material-row--header" aria-hidden="true">
                  <span>Código</span>
                  <span>Descrição</span>
                  <span>Quantidade</span>
                </div>
                {groupMaterials.map((material) => {
                  const error = errors[`quantity_${material.id}`];
                  const inputId = `qty-${material.id}`;
                  return (
                    <div
                      className={`material-row ${error ? 'material-row--error' : ''}`}
                      key={material.id}
                    >
                      <span className="material-row__code">{material.code}</span>
                      <span className="material-row__description">
                        {material.description}
                      </span>
                      <div className="material-row__qty">
                        <label className="sr-only" htmlFor={inputId}>
                          Quantidade de {material.description}, código {material.code}
                        </label>
                        <input
                          id={inputId}
                          className="qty-input"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          autoComplete="off"
                          maxLength={10}
                          placeholder="—"
                          value={values[material.id] ?? ''}
                          disabled={disabled}
                          aria-invalid={error ? 'true' : undefined}
                          aria-describedby={error ? `${inputId}-error` : undefined}
                          onChange={(event) => {
                            const raw = event.target.value;
                            if (raw === '' || /^\d+$/.test(raw)) {
                              onChange(material.id, raw);
                            }
                          }}
                          onFocus={(event) => event.target.select()}
                        />
                        <span className="material-row__unit">un.</span>
                      </div>
                      {error ? (
                        <p className="material-row__error" id={`${inputId}-error`}>
                          {error}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
                <footer className="material-group__footer">
                  <span>
                    {filled} de {groupMaterials.length} preenchidos
                  </span>
                  <strong>{formatNumber(subtotal)} un.</strong>
                </footer>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
