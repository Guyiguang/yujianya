import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LedgerEntryType, LessonPackageStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChildrenService } from '../children/children.service';
import { CreateLessonPackageDto } from './dto/create-lesson-package.dto';

@Injectable()
export class LessonPackagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly childrenService: ChildrenService,
  ) {}

  async create(userId: string, dto: CreateLessonPackageDto) {
    if (dto.childId) {
      await this.childrenService.findOneForUser(userId, dto.childId);
    }

    const validFrom = dto.validFrom ? new Date(dto.validFrom) : null;
    const validUntil = dto.validUntil ? new Date(dto.validUntil) : null;
    if (validFrom && validUntil && validFrom > validUntil) {
      throw new BadRequestException('validFrom 不能晚于 validUntil');
    }

    return this.prisma.$transaction(async (tx) => {
      const pkg = await tx.lessonPackage.create({
        data: {
          userId,
          childId: dto.childId ?? null,
          totalCredits: dto.totalCredits,
          remainingCredits: dto.totalCredits,
          validFrom,
          validUntil,
          status: LessonPackageStatus.ACTIVE,
        },
      });
      await tx.ledgerEntry.create({
        data: {
          packageId: pkg.id,
          userId,
          type: LedgerEntryType.PURCHASE,
          delta: dto.totalCredits,
          balanceAfter: dto.totalCredits,
          note: '购买课时',
        },
      });
      return pkg;
    });
  }

  async findAllForUser(userId: string) {
    return this.prisma.lessonPackage.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(userId: string, packageId: string) {
    const pkg = await this.prisma.lessonPackage.findFirst({
      where: { id: packageId, userId },
    });
    if (!pkg) {
      throw new NotFoundException('课时包不存在');
    }
    return pkg;
  }
}
