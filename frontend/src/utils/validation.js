export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDate(value) {
  if (!DATE_RE.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function validateQuantity(value) {
  const raw = String(value ?? '').trim();
  if (raw === '') return 'Informe a quantidade.';
  if (!/^\d+$/.test(raw)) return 'Use apenas números inteiros não negativos.';
  if (Number(raw) < 0) return 'A quantidade não pode ser negativa.';
  return null;
}

export function validateCountForm({ regionId, logisticCenterId, cityId, countDate, responsible, materials, quantities }) {
  const errors = {};

  if (!regionId) errors.regionId = 'Selecione a região.';
  if (!logisticCenterId) errors.logisticCenterId = 'Selecione o centro logístico.';
  if (!cityId) errors.cityId = 'Selecione a cidade.';
  if (!countDate) errors.countDate = 'Informe a data da contagem.';
  else if (!isValidDate(countDate)) errors.countDate = 'Informe uma data válida.';
  if (!responsible || responsible.trim().length < 3) {
    errors.responsible = 'Informe o responsável pela contagem.';
  }

  for (const material of materials) {
    const message = validateQuantity(quantities[material.id]);
    if (message) errors[`quantity_${material.id}`] = message;
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
