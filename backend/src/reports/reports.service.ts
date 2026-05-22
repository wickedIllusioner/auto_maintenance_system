import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { DateRangeDto } from './dto/date-range.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly prismaService: PrismaService) {}

  async getCompletedTasksCount(dto: DateRangeDto) {
    const result: any[] = await this.prismaService.$queryRaw`
      SELECT count_completed_tasks(${dto.startDate}::timestamp, ${dto.endDate}::timestamp) AS count
    `;

    return {
      startDate: dto.startDate,
      endDate: dto.endDate,
      completedTasks: Number(result[0]?.count || 0),
    };
  }

  async getProblematicVehicles(dto: DateRangeDto) {
    const result: any[] = await this.prismaService.$queryRaw`
      SELECT * FROM analyze_problematic_vehicles(${dto.startDate}::timestamp, ${dto.endDate}::timestamp)
    `;

    return result.map((row) => ({
      vehicleId: row.vehicle_id,
      licensePlate: row.license_plate,
      overdueCount: Number(row.overdue_count),
    }));
  }
}
