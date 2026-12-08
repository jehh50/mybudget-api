import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { formatDate, parseDate } from '../common';
import { PrismaService } from '../prisma/prisma.service';
import { ListTransactionsDto, RangeQueryDto, TransactionDto } from './dto';
import { computeAmounts } from './money';

const INCLUDE = { category: { select: { id: true, name: true } } } as const;
type TransactionWithCategory = Prisma.TransactionGetPayload<{ include: typeof INCLUDE }>;

export function dateRange(query: RangeQueryDto): Prisma.DateTimeFilter | undefined {
  const from = query.from ? parseDate(query.from) : undefined;
  const to = query.to ? parseDate(query.to) : undefined;
  if (from && to && from > to) {
    throw new BadRequestException('La fecha inicial no puede ser posterior a la final');
  }
  return from || to ? { gte: from, lte: to } : undefined;
}

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: ListTransactionsDto) {
    const rows = await this.prisma.transaction.findMany({
      where: { userId, type: query.type, date: dateRange(query) },
      include: INCLUDE,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(serialize);
  }

  async create(userId: string, dto: TransactionDto) {
    const data = await this.buildData(userId, dto);
    const row = await this.prisma.transaction.create({
      data: { ...data, userId },
      include: INCLUDE,
    });
    return serialize(row);
  }

  async update(userId: string, id: string, dto: TransactionDto) {
    await this.findOwned(userId, id);
    const data = await this.buildData(userId, dto);
    const row = await this.prisma.transaction.update({ where: { id }, data, include: INCLUDE });
    return serialize(row);
  }

  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    await this.prisma.transaction.delete({ where: { id } });
  }

  private async findOwned(userId: string, id: string) {
    const row = await this.prisma.transaction.findFirst({ where: { id, userId } });
    if (!row) throw new NotFoundException('El movimiento no existe');
    return row;
  }

  private async buildData(userId: string, dto: TransactionDto) {
    const category = await this.prisma.category.findFirst({
      where: { id: dto.categoryId, userId },
    });
    if (!category) throw new BadRequestException('La categoría no existe');
    if (category.kind !== dto.type) {
      throw new BadRequestException('La categoría no corresponde al tipo de movimiento');
    }

    return {
      type: dto.type,
      date: parseDate(dto.date),
      currency: dto.currency,
      rateType: dto.rateType,
      categoryId: dto.categoryId,
      description: dto.description ?? '',
      ...computeAmounts(dto.amount, dto.currency, dto.rateType, dto.rate),
    };
  }
}

function serialize(row: TransactionWithCategory) {
  return {
    id: row.id,
    type: row.type,
    date: formatDate(row.date),
    amount: row.amount.toNumber(),
    currency: row.currency,
    rateType: row.rateType,
    rate: row.rate.toNumber(),
    amountVes: row.amountVes.toNumber(),
    refCurrency: row.refCurrency,
    amountRef: row.amountRef.toNumber(),
    category: row.category,
    description: row.description,
  };
}
