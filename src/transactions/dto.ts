import { Currency, RateType, TransactionType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
} from 'class-validator';
import { DATE_REGEX } from '../common';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class TransactionDto {
  @IsEnum(TransactionType)
  type: TransactionType;

  @Matches(DATE_REGEX, { message: 'La fecha debe tener el formato AAAA-MM-DD' })
  date: string;

  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El monto admite hasta 2 decimales' })
  @IsPositive({ message: 'El monto debe ser mayor que cero' })
  @Max(9_999_999_999.99)
  amount: number;

  @IsEnum(Currency)
  currency: Currency;

  @IsEnum(RateType)
  rateType: RateType;

  @IsNumber({ maxDecimalPlaces: 4 }, { message: 'La tasa admite hasta 4 decimales' })
  @IsPositive({ message: 'La tasa debe ser mayor que cero' })
  @Max(999_999.9999)
  rate: number;

  @IsUUID()
  categoryId: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(280, { message: 'La descripción no puede pasar de 280 caracteres' })
  description?: string;
}

export class RangeQueryDto {
  @IsOptional()
  @Matches(DATE_REGEX, { message: 'La fecha "from" debe tener el formato AAAA-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'La fecha "to" debe tener el formato AAAA-MM-DD' })
  to?: string;
}

export class ListTransactionsDto extends RangeQueryDto {
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;
}
