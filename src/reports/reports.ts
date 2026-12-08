import { Controller, Get, Injectable, Module, Query, UseGuards } from '@nestjs/common';
import { Currency, TransactionType } from '@prisma/client';
import { AuthModule } from '../auth/auth.module';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';
import { RangeQueryDto } from '../transactions/dto';
import { dateRange } from '../transactions/transactions.service';

/**
 * Cada total trae los bolívares y su equivalente en la moneda de referencia
 * de cada registro (USD o EUR), calculado con la tasa del día en que se registró.
 */
interface Totals {
  ves: number;
  usd: number;
  eur: number;
  count: number;
}

interface CategoryTotals extends Totals {
  categoryId: string;
  name: string;
}

const emptyTotals = (): Totals => ({ ves: 0, usd: 0, eur: 0, count: 0 });
const round = (value: number) => Math.round(value * 100) / 100;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(userId: string, query: RangeQueryDto) {
    const [groups, categories] = await Promise.all([
      this.prisma.transaction.groupBy({
        by: ['type', 'categoryId', 'refCurrency'],
        where: { userId, date: dateRange(query) },
        _sum: { amountVes: true, amountRef: true },
        _count: { _all: true },
      }),
      this.prisma.category.findMany({ where: { userId }, select: { id: true, name: true } }),
    ]);

    const names = new Map(categories.map((c) => [c.id, c.name]));
    const totals = { income: emptyTotals(), expense: emptyTotals() };
    const byCategory = {
      income: new Map<string, CategoryTotals>(),
      expense: new Map<string, CategoryTotals>(),
    };

    for (const group of groups) {
      const side = group.type === TransactionType.INCOME ? 'income' : 'expense';
      const ves = group._sum.amountVes?.toNumber() ?? 0;
      const ref = group._sum.amountRef?.toNumber() ?? 0;
      const count = group._count._all;

      let category = byCategory[side].get(group.categoryId);
      if (!category) {
        category = {
          categoryId: group.categoryId,
          name: names.get(group.categoryId) ?? 'Sin categoría',
          ...emptyTotals(),
        };
        byCategory[side].set(group.categoryId, category);
      }

      for (const target of [totals[side], category]) {
        target.ves = round(target.ves + ves);
        target.count += count;
        if (group.refCurrency === Currency.EUR) target.eur = round(target.eur + ref);
        else target.usd = round(target.usd + ref);
      }
    }

    const sorted = (map: Map<string, CategoryTotals>) =>
      [...map.values()].sort((a, b) => b.ves - a.ves);

    return {
      from: query.from ?? null,
      to: query.to ?? null,
      income: totals.income,
      expense: totals.expense,
      balance: {
        ves: round(totals.income.ves - totals.expense.ves),
        usd: round(totals.income.usd - totals.expense.usd),
        eur: round(totals.income.eur - totals.expense.eur),
      },
      expensesByCategory: sorted(byCategory.expense),
      incomeByCategory: sorted(byCategory.income),
    };
  }
}

@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('summary')
  summary(@CurrentUser() user: AuthUser, @Query() query: RangeQueryDto) {
    return this.reports.summary(user.id, query);
  }
}

@Module({
  imports: [AuthModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
