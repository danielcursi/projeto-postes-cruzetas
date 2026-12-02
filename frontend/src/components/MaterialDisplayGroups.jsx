import { formatNumber } from '../utils/format.js';

const TYPES = [
  {
    key: 'CONCRETO',
    label: 'Concreto',
    categories: [
      { key: 'POSTE', label: 'Postes' },
      { key: 'CRUZETA', label: 'Cruzetas' },
    ],
  },
  {
    key: 'FIBRA',
    label: 'Fibra',
    categories: [
      { key: 'POSTE', label: 'Postes' },
      { key: 'CRUZETA', label: 'Cruzetas' },
    ],
  },
];

function MaterialTable({ type, category, items = [] }) {
  const total = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="material-display__group">
      <div className="material-display__group-header">
        <h4>{category.label}</h4>
        <span>
          {formatNumber(total)} un. · {items.length}{' '}
          {items.length === 1 ? 'item' : 'itens'}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="material-display__empty">
          Nenhum material desta categoria foi registrado.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="table table--compact material-display__table">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Descrição</th>
                <th scope="col" className="text-right">
                  Quantidade
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={`${type.key}-${category.key}-${item.materialId || item.code}`}>
                  <td data-label="Código">
                    <span className="mono">{item.code}</span>
                  </td>
                  <td data-label="Descrição">{item.description}</td>
                  <td data-label="Quantidade" className="text-right">
                    <strong>{formatNumber(item.quantity)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Total de {category.label.toLowerCase()}</td>
                <td className="text-right">{formatNumber(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

export default function MaterialDisplayGroups({ items, compact = false }) {
  return (
    <div className={`material-display ${compact ? 'material-display--compact' : ''}`}>
      {TYPES.map((type) => (
        <section className={`material-type-block material-type-block--${type.key.toLowerCase()}`} key={type.key}>
          <div className="material-type-block__heading">
            <span className="material-type-block__bar" aria-hidden="true" />
            <h3>{type.label}</h3>
          </div>
          {type.categories.map((category) => (
            <MaterialTable
              key={`${type.key}-${category.key}`}
              type={type}
              category={category}
              items={items?.[type.key]?.[category.key] || []}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
