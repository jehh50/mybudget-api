import { BadRequestException } from '@nestjs/common';
import { Currency, Prisma, RateType } from '@prisma/client';

/**
 * Reglas de conversión.
 *
 * La tasa siempre se expresa en bolívares por 1 unidad de la moneda de referencia:
 *   - OFICIAL_USD   -> Bs por dólar
 *   - OFICIAL_EUR   -> Bs por euro
 *   - PERSONALIZADA -> Bs por la moneda del monto (o por dólar si el monto está en Bs)
 */
const ALLOWED_RATES: Record<Currency, RateType[]> = {
  VES: [RateType.OFICIAL_USD, RateType.OFICIAL_EUR, RateType.PERSONALIZADA],
  USD: [RateType.OFICIAL_USD, RateType.PERSONALIZADA],
  EUR: [RateType.OFICIAL_EUR, RateType.PERSONALIZADA],
};

const MAX_VES = new Prisma.Decimal('9999999999999999.99');

export function computeAmounts(amount: number, currency: Currency, rateType: RateType, rate: number) {
  if (!ALLOWED_RATES[currency].includes(rateType)) {
    throw new BadRequestException('Ese tipo de tasa no corresponde a la moneda del monto');
  }

  const amountDec = new Prisma.Decimal(amount);
  const rateDec = new Prisma.Decimal(rate);

  let refCurrency: Currency;
  let amountVes: Prisma.Decimal;
  let amountRef: Prisma.Decimal;

  if (currency === Currency.VES) {
    refCurrency = rateType === RateType.OFICIAL_EUR ? Currency.EUR : Currency.USD;
    amountVes = amountDec;
    amountRef = amountDec.div(rateDec).toDecimalPlaces(2);
  } else {
    refCurrency = currency;
    amountVes = amountDec.mul(rateDec).toDecimalPlaces(2);
    amountRef = amountDec;
  }

  if (amountVes.greaterThan(MAX_VES)) {
    throw new BadRequestException('El monto en bolívares es demasiado grande');
  }

  return { amount: amountDec, rate: rateDec, amountVes, amountRef, refCurrency };
}
