import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Prisma, TransactionType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RenameCategoryDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Escribe un nombre para la categoría' })
  @MaxLength(60)
  name: string;
}

export class CreateCategoryDto extends RenameCategoryDto {
  @IsEnum(TransactionType)
  kind: TransactionType;
}

const SELECT = { id: true, name: true, kind: true } as const;

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.category.findMany({
      where: { userId },
      select: SELECT,
      orderBy: [{ kind: 'asc' }, { name: 'asc' }],
    });
  }

  async create(userId: string, dto: CreateCategoryDto) {
    try {
      return await this.prisma.category.create({ data: { ...dto, userId }, select: SELECT });
    } catch (error) {
      throw this.translate(error);
    }
  }

  async rename(userId: string, id: string, dto: RenameCategoryDto) {
    await this.findOwned(userId, id);
    try {
      return await this.prisma.category.update({
        where: { id },
        data: { name: dto.name },
        select: SELECT,
      });
    } catch (error) {
      throw this.translate(error);
    }
  }

  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    const inUse = await this.prisma.transaction.count({ where: { categoryId: id } });
    if (inUse > 0) {
      throw new ConflictException(
        `No se puede eliminar: ${inUse} movimiento(s) usan esta categoría. Cámbiale el nombre o reasigna esos movimientos.`,
      );
    }
    await this.prisma.category.delete({ where: { id } });
  }

  private async findOwned(userId: string, id: string) {
    const category = await this.prisma.category.findFirst({ where: { id, userId } });
    if (!category) throw new NotFoundException('La categoría no existe');
    return category;
  }

  private translate(error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return new ConflictException('Ya tienes una categoría con ese nombre');
    }
    return error;
  }
}

@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.categories.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCategoryDto) {
    return this.categories.create(user.id, dto);
  }

  @Patch(':id')
  rename(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RenameCategoryDto,
  ) {
    return this.categories.rename(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.categories.remove(user.id, id);
  }
}
