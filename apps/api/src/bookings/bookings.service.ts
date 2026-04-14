import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BookingStatus,
  LedgerEntryType,
  LessonPackageStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChildrenService } from '../children/children.service';
import { LessonPackagesService } from '../lesson-packages/lesson-packages.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import type { LessonPackage } from '@prisma/client';

export function countOccupiedSeats(
  capacity: number,
  currentBookings: number,
): { ok: boolean; remaining: number } {
  const remaining = capacity - currentBookings;
  return { ok: remaining > 0, remaining };
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly childrenService: ChildrenService,
    private readonly lessonPackagesService: LessonPackagesService,
  ) {}

  private assertPackageBookable(pkg: LessonPackage, now: Date) {
    if (pkg.status !== LessonPackageStatus.ACTIVE) {
      throw new BadRequestException('课时包不可用');
    }
    if (pkg.remainingCredits < 1) {
      throw new BadRequestException('课时不足');
    }
    if (pkg.validFrom && now < pkg.validFrom) {
      throw new BadRequestException('课时包尚未生效');
    }
    if (pkg.validUntil && now > pkg.validUntil) {
      throw new BadRequestException('课时包已过期');
    }
  }

  async create(userId: string, dto: CreateBookingDto) {
    await this.childrenService.findOneForUser(userId, dto.childId);
    const pkg = await this.lessonPackagesService.findOneForUser(
      userId,
      dto.packageId,
    );
    const now = new Date();
    this.assertPackageBookable(pkg, now);

    const session = await this.prisma.courseSession.findUnique({
      where: { id: dto.sessionId },
    });
    if (!session) {
      throw new NotFoundException('课节不存在');
    }

    const occupied = await this.prisma.booking.count({
      where: {
        sessionId: dto.sessionId,
        status: { not: BookingStatus.CANCELLED },
      },
    });
    const cap = countOccupiedSeats(session.capacity, occupied);
    if (!cap.ok) {
      throw new ConflictException('名额已满');
    }

    try {
      return await this.prisma.booking.create({
        data: {
          sessionId: dto.sessionId,
          userId,
          childId: dto.childId,
          packageId: dto.packageId,
          status: BookingStatus.PENDING,
        },
      });
    } catch (e: unknown) {
      const err = e as { code?: string };
      if (err.code === 'P2002') {
        throw new ConflictException('该孩子已预约该课节');
      }
      throw e;
    }
  }

  async findAllForUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        session: true,
        child: true,
        lessonPackage: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(userId: string, bookingId: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, userId },
      include: { session: true, child: true, lessonPackage: true },
    });
    if (!booking) {
      throw new NotFoundException('预约不存在');
    }
    return booking;
  }

  async cancel(userId: string, bookingId: string) {
    const booking = await this.findOneForUser(userId, bookingId);
    if (booking.status !== BookingStatus.PENDING) {
      throw new BadRequestException('仅待上课状态可取消');
    }
    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED },
    });
  }

  async complete(
    userId: string,
    bookingId: string,
    idempotencyKey?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({
        where: { id: bookingId, userId },
        include: { lessonPackage: true },
      });
      if (!booking) {
        throw new NotFoundException('预约不存在');
      }

      if (idempotencyKey) {
        const existing = await tx.ledgerEntry.findUnique({
          where: { idempotencyKey },
        });
        if (existing) {
          if (
            existing.bookingId !== bookingId ||
            existing.packageId !== booking.lessonPackage.id
          ) {
            throw new ConflictException('幂等键已被使用');
          }
          return tx.booking.findUniqueOrThrow({
            where: { id: bookingId },
            include: { session: true, lessonPackage: true, child: true },
          });
        }
      }

      if (booking.status !== BookingStatus.PENDING) {
        throw new BadRequestException('仅待上课状态可核销');
      }

      const pkg = booking.lessonPackage;
      if (pkg.userId !== userId) {
        throw new BadRequestException('课时包归属异常');
      }

      const now = new Date();
      if (pkg.status !== LessonPackageStatus.ACTIVE) {
        throw new BadRequestException('课时包不可用');
      }
      if (pkg.validFrom && now < pkg.validFrom) {
        throw new BadRequestException('课时包尚未生效');
      }
      if (pkg.validUntil && now > pkg.validUntil) {
        throw new BadRequestException('课时包已过期');
      }

      const updated = await tx.lessonPackage.updateMany({
        where: {
          id: pkg.id,
          remainingCredits: { gte: 1 },
          status: LessonPackageStatus.ACTIVE,
        },
        data: {
          remainingCredits: { decrement: 1 },
        },
      });
      if (updated.count === 0) {
        throw new BadRequestException('课时不足或包状态异常');
      }

      const fresh = await tx.lessonPackage.findUniqueOrThrow({
        where: { id: pkg.id },
      });
      const nextStatus =
        fresh.remainingCredits <= 0
          ? LessonPackageStatus.DEPLETED
          : fresh.status;

      await tx.lessonPackage.update({
        where: { id: pkg.id },
        data: { status: nextStatus },
      });

      await tx.ledgerEntry.create({
        data: {
          packageId: pkg.id,
          userId,
          type: LedgerEntryType.CONSUME,
          delta: -1,
          balanceAfter: fresh.remainingCredits,
          bookingId: booking.id,
          idempotencyKey: idempotencyKey ?? null,
          note: '上课核销',
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.COMPLETED },
        include: { session: true, lessonPackage: true, child: true },
      });
    });
  }
}
