import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { DateRangeDto } from './dto/date-range.dto';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('completed-tasks')
  @Roles(Role.ADMIN, Role.MANAGER)
  getCompletedTasks(@Query() query: DateRangeDto) {
    return this.reportsService.getCompletedTasksCount(query);
  }

  @Get('problematic-vehicles')
  @Roles(Role.ADMIN, Role.MANAGER)
  getProblematicVehicles(@Query() query: DateRangeDto) {
    return this.reportsService.getProblematicVehicles(query);
  }
}
