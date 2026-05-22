import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prismaService: PrismaService) {}

  async getAuditLog() {
    return this.prismaService.taskLog.findMany({
      orderBy: {
        changedAt: 'desc',
      },
      include: {
        task: {
          select: {
            scheduledDate: true,
            plan: {
              select: {
                name: true,
                vehicle: { select: { licensePlate: true } },
              },
            },
          },
        },
        changedBy: {
          select: {
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }
}
