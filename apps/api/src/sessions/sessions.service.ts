import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSessionDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (startsAt >= endsAt) {
      throw new BadRequestException('结束时间必须晚于开始时间');
    }
    return this.prisma.courseSession.create({
      data: {
        title: dto.title,
        startsAt,
        endsAt,
        capacity: dto.capacity,
        teacherName: dto.teacherName,
        locationLabel: dto.locationLabel ?? null,
      },
    });
  }

  async findUpcoming() {
    return this.prisma.courseSession.findMany({
      where: { startsAt: { gte: new Date() } },
      orderBy: { startsAt: 'asc' },
    });
  }
}
