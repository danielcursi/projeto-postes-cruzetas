export const MATERIAL_TYPE_OPTIONS = [
  { value: 'CONCRETO', label: 'Concreto' },
  { value: 'FIBRA', label: 'Fibra' },
];

export const MATERIAL_CATEGORY_OPTIONS = [
  { value: 'POSTE', label: 'Poste' },
  { value: 'CRUZETA', label: 'Cruzeta' },
];

export const ROLE_OPTIONS = [
  { value: 'USER', label: 'Usuário comum' },
  { value: 'ADMIN', label: 'Administrador' },
];

export const MATERIAL_GROUPS = [
  {
    key: 'CONCRETO-POSTE',
    type: 'CONCRETO',
    category: 'POSTE',
    typeLabel: 'Concreto',
    categoryLabel: 'Postes',
  },
  {
    key: 'CONCRETO-CRUZETA',
    type: 'CONCRETO',
    category: 'CRUZETA',
    typeLabel: 'Concreto',
    categoryLabel: 'Cruzetas',
  },
  {
    key: 'FIBRA-POSTE',
    type: 'FIBRA',
    category: 'POSTE',
    typeLabel: 'Fibra',
    categoryLabel: 'Postes',
  },
  {
    key: 'FIBRA-CRUZETA',
    type: 'FIBRA',
    category: 'CRUZETA',
    typeLabel: 'Fibra',
    categoryLabel: 'Cruzetas',
  },
];
