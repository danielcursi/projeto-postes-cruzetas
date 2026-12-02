import { z } from 'zod';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const name = z.string().trim().min(2, 'Informe pelo menos 2 caracteres.').max(120);
const optionalUuid = z.string().uuid('Identificador inválido.').optional();
const booleanFromQuery = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((value) => value === true || value === 'true')
  .optional();

export const passwordSchema = z
  .string()
  .min(10, 'A senha deve ter pelo menos 10 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
    message: 'A senha deve conter letras e números.',
  });

export const idParamSchema = z.object({
  id: z.string().uuid('Identificador inválido.'),
});

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
    password: z.string().min(1, 'Informe a senha.'),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual.'),
    newPassword: passwordSchema,
  })
  .strict();

export const createUserSchema = z
  .object({
    name,
    email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
    password: passwordSchema,
    role: z.enum(['ADMIN', 'USER']).default('USER'),
    active: z.boolean().default(true),
    canViewReports: z.boolean().default(true),
    canExportReports: z.boolean().default(true),
  })
  .strict();

export const updateUserSchema = z
  .object({
    name: name.optional(),
    email: z.string().trim().toLowerCase().email('Informe um e-mail válido.').optional(),
    password: passwordSchema.optional(),
    role: z.enum(['ADMIN', 'USER']).optional(),
    active: z.boolean().optional(),
    canViewReports: z.boolean().optional(),
    canExportReports: z.boolean().optional(),
  })
  .strict();

export const statusSchema = z.object({ active: z.boolean() }).strict();

export const regionSchema = z.object({ name }).strict();
export const regionUpdateSchema = regionSchema.partial().strict();

export const logisticCenterSchema = z
  .object({
    name,
    regionId: z.string().uuid('Selecione uma região válida.'),
  })
  .strict();

export const logisticCenterUpdateSchema = logisticCenterSchema.partial().strict();

export const citySchema = z
  .object({
    name,
    logisticCenterId: z.string().uuid('Selecione um centro logístico válido.'),
  })
  .strict();

export const cityUpdateSchema = citySchema.partial().strict();

export const materialSchema = z
  .object({
    code: z.string().trim().min(1, 'Informe o código.').max(30, 'Código muito longo.'),
    description: z.string().trim().min(2, 'Informe a descrição.').max(160),
    type: z.enum(['CONCRETO', 'FIBRA'], {
      error: 'Selecione Concreto ou Fibra.',
    }),
    category: z.enum(['POSTE', 'CRUZETA'], {
      error: 'Selecione Poste ou Cruzeta.',
    }),
  })
  .strict();

export const materialUpdateSchema = materialSchema.partial().strict();

export const listQuerySchema = z.object({
  includeInactive: booleanFromQuery,
  search: z.string().trim().max(120).optional(),
});

export const userListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
});

export const centerListQuerySchema = listQuerySchema.extend({ regionId: optionalUuid });
export const cityListQuerySchema = listQuerySchema.extend({
  logisticCenterId: optionalUuid,
  regionId: optionalUuid,
});
export const materialListQuerySchema = listQuerySchema.extend({
  type: z.enum(['CONCRETO', 'FIBRA']).optional(),
  category: z.enum(['POSTE', 'CRUZETA']).optional(),
});

export const countItemSchema = z
  .object({
    materialId: z.string().uuid('Material inválido.'),
    quantity: z
      .number({ error: 'A quantidade deve ser um número inteiro.' })
      .int('A quantidade deve ser um número inteiro.')
      .min(0, 'A quantidade não pode ser negativa.')
      .max(1_000_000_000, 'Quantidade acima do limite permitido.'),
  })
  .strict();

export const createCountSchema = z
  .object({
    clientRequestId: z.string().uuid('Identificador de envio inválido.'),
    regionId: z.string().uuid('Selecione uma região válida.'),
    logisticCenterId: z.string().uuid('Selecione um centro logístico válido.'),
    cityId: z.string().uuid('Selecione uma cidade válida.'),
    countDate: z.string().regex(DATE_RE, 'Informe a data no formato AAAA-MM-DD.'),
    responsible: z
      .string()
      .trim()
      .min(3, 'Informe o responsável pela contagem.')
      .max(160, 'Nome do responsável muito longo.'),
    items: z
      .array(countItemSchema)
      .min(1, 'Informe as quantidades dos materiais.')
      .max(500)
      .refine(
        (items) => new Set(items.map((item) => item.materialId)).size === items.length,
        'Há materiais repetidos na contagem.',
      ),
  })
  .strict();

const dateFilter = z.string().regex(DATE_RE, 'Data inválida.').optional();

export const countListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  date: dateFilter,
  startDate: dateFilter,
  endDate: dateFilter,
  regionId: optionalUuid,
  logisticCenterId: optionalUuid,
  cityId: optionalUuid,
  responsible: z.string().trim().max(160).optional(),
});

export const reportQuerySchema = z.object({
  startDate: dateFilter,
  endDate: dateFilter,
  regionId: optionalUuid,
  logisticCenterId: optionalUuid,
  cityId: optionalUuid,
});
