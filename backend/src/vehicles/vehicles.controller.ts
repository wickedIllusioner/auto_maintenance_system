import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { UpdateMileageDto } from './dto/update-mileage.dto';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Транспортные средства (Vehicles)')
@ApiCookieAuth('accessToken')
@UseGuards(JwtAuthGuard) // Защита всех маршрутов контроллера
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Post()
  @ApiOperation({
    summary: 'Создать транспортное средство',
    description: 'Добавляет новый автомобиль в автопарк.',
  })
  create(@Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Список транспортных средств',
    description: 'Получение всех ТС с пагинацией и поиском.',
  })
  findAll(
    @CurrentUser() user: { id: string; role: Role },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.vehiclesService.findAll(
      user,
      page ? +page : 1,
      limit ? +limit : 10,
      search,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Детали ТС',
    description: 'Получение подробной информации о конкретном автомобиле.',
  })
  @ApiParam({ name: 'id', description: 'UUID транспортного средства' })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.vehiclesService.findOne(id, user);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Обновить ТС',
    description: 'Изменение данных транспортного средства.',
  })
  @ApiParam({ name: 'id', description: 'UUID транспортного средства' })
  update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, dto);
  }

  @Put(':id/mileage')
  @ApiOperation({
    summary: 'Обновить пробег',
    description: 'Изменение текущего пробега автомобиля.',
  })
  @ApiParam({ name: 'id', description: 'UUID транспортного средства' })
  updateMileage(
    @Param('id') id: string,
    @Body() dto: UpdateMileageDto,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.vehiclesService.updateMileage(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Списать ТС',
    description: 'Изменение статуса на "неактивен" (не удаляет из базы).',
  })
  @ApiParam({ name: 'id', description: 'UUID транспортного средства' })
  remove(@Param('id') id: string) {
    return this.vehiclesService.remove(id);
  }

  @Patch(':id/restore')
  @ApiOperation({
    summary: 'Восстановить ТС',
    description: 'Возврат списанного автомобиля в активное состояние.',
  })
  @ApiParam({ name: 'id', description: 'UUID транспортного средства' })
  restore(@Param('id') id: string) {
    return this.vehiclesService.restore(id);
  }
}
