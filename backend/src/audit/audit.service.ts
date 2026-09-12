import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { decryptField, maskLicensePlate } from 'src/core/utils/crypto.util';

@Injectable()
export class AuditService {
  constructor(private readonly prismaService: PrismaService) {}

  async getAuditLog(page: number = 1, limit: number = 15, search?: string) {
    const skip = (page - 1) * limit;

    const where: Prisma.TaskLogWhereInput = search
      ? {
          OR: [
            {
              changedBy: {
                fullName: { contains: search, mode: 'insensitive' },
              },
            },
            { changedBy: { email: { contains: search, mode: 'insensitive' } } },
            {
              task: {
                plan: { name: { contains: search, mode: 'insensitive' } },
              },
            },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prismaService.taskLog.findMany({
        where,
        skip,
        take: limit,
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
      }),
      this.prismaService.taskLog.count({ where }),
    ]);

    const formattedData = data.map((log) => ({
      ...log,
      changedBy: log.changedBy
        ? {
            fullName: decryptField(log.changedBy.fullName),
            email: decryptField(log.changedBy.email),
          }
        : null,
      task: log.task
        ? {
            ...log.task,
            plan: log.task.plan
              ? {
                  ...log.task.plan,
                  vehicle: log.task.plan.vehicle
                    ? {
                        ...log.task.plan.vehicle,
                        licensePlate: maskLicensePlate(
                          decryptField(log.task.plan.vehicle.licensePlate),
                        ),
                      }
                    : null,
                }
              : null,
          }
        : null,
    }));

    return {
      data: formattedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
