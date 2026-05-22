import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { UpdateTaskStatusDto } from './dto/update-status.dto';
import { CompleteTaskDto } from './dto/complete-status.dto';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Задачи на ТО (Tasks)')
@ApiCookieAuth('accessToken')
@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  // Список задач (доступен всем)
  @Get()
  @ApiOperation({
    summary: 'Список задач',
    description:
      'Возвращает задачи в зависимости от роли (Оператор видит только активные).',
  })
  findAll(@CurrentUser() user: any) {
    return this.tasksService.findAll(user);
  }

  // Смена статуса
  @Put(':id/status')
  @Roles(Role.ADMIN, Role.MANAGER, Role.OPERATOR)
  @ApiOperation({
    summary: 'Изменить статус',
    description: 'Перевод задачи в работу (IN_PROGRESS) и т.д.',
  })
  @ApiParam({ name: 'id', description: 'UUID задачи' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTaskStatusDto) {
    return this.tasksService.updateStatus(id, dto);
  }

  // Завершение задачи, создание WorkOrder
  @Post(':id/complete')
  @Roles(Role.OPERATOR, Role.ADMIN)
  @ApiOperation({
    summary: 'Завершить задачу',
    description: 'Выполняет задачу и создает Заказ-наряд (WorkOrder).',
  })
  @ApiParam({ name: 'id', description: 'UUID задачи' })
  @ApiResponse({
    status: 201,
    description: 'Задача закрыта, заказ-наряд создан.',
  })
  completeTask(
    @Param('id') id: string,
    @Body() dto: CompleteTaskDto,
    @CurrentUser() user: any,
  ) {
    return this.tasksService.completeTask(id, dto, user.id);
  }
}
