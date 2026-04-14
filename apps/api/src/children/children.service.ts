import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChildDto } from './dto/create-child.dto';

@Injectable()
export class ChildrenService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateChildDto) {
    return this.prisma.child.create({
      data: {
        userId,
        name: dto.name,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
      },
    });
  }

  async findAllForUser(userId: string) {
    return this.prisma.child.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(userId: string, childId: string) {
    const child = await this.prisma.child.findFirst({
      where: { id: childId, userId },
    });
    if (!child) {
      throw new NotFoundException('孩子不存在');
    }
    return child;
  }
}
