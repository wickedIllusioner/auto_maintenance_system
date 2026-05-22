import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { DateRangeDto } from './dto/date-range.dto';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Отчеты и Аналитика (Reports)')
@ApiCookieAuth('accessToken')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('completed-tasks')
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Количество выполненных ТО',
    description: 'Подсчет выполненных задач за период.',
  })
  @ApiResponse({ status: 200, description: 'Успешный подсчет.' })
  getCompletedTasks(@Query() query: DateRangeDto) {
    return this.reportsService.getCompletedTasksCount(query);
  }

  @Get('problematic-vehicles')
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Проблемные ТС',
    description: 'Список автомобилей с наибольшим числом просроченных задач.',
  })
  @ApiResponse({ status: 200, description: 'Успешное формирование отчета.' })
  getProblematicVehicles(@Query() query: DateRangeDto) {
    return this.reportsService.getProblematicVehicles(query);
  }
}
