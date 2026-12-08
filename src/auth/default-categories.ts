import { TransactionType } from '@prisma/client';

const EXPENSES = [
  'Alimentos',
  'Ropa',
  'Calzado',
  'Internet',
  'Condominio',
  'Servicios (luz, agua, gas)',
  'Telefonía',
  'Transporte',
  'Salud',
  'Educación',
  'Hogar',
  'Entretenimiento',
  'Otros',
];

const INCOMES = ['Salario', 'Honorarios', 'Remesas', 'Ventas', 'Otros ingresos'];

export const DEFAULT_CATEGORIES = [
  ...EXPENSES.map((name) => ({ name, kind: TransactionType.EXPENSE })),
  ...INCOMES.map((name) => ({ name, kind: TransactionType.INCOME })),
];
