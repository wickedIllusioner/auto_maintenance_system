import { Body, Controller, Get, Post, UseGuards, Query } from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CreatePlanDto } from './dto/create-plan.dto';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Регламенты ТО (Maintenance Plans)')
@ApiCookieAuth('accessToken')
@Controller('maintenance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Post()
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Создать регламент ТО',
    description: 'Доступно Администратору и Менеджеру.',
  })
  @ApiResponse({ status: 201, description: 'Регламент успешно создан.' })
  create(@Body() dto: CreatePlanDto, @CurrentUser() user: { id: string }) {
    return this.maintenanceService.create(dto, user.id);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string; role: Role },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.maintenanceService.findAll(
      user,
      page ? +page : 1,
      limit ? +limit : 10,
      search,
    );
  }
}
