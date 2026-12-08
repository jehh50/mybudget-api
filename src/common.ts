import { BadRequestException } from '@nestjs/common';

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Convierte "YYYY-MM-DD" en una fecha UTC a medianoche, validando que exista. */
export function parseDate(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(`La fecha ${value} no es válida`);
  }
  return date;
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
