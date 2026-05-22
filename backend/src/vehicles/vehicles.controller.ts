import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { CurrentUser } from 'src/core/decorators/current-user.decorator';
import { UpdateMileageDto } from './dto/update-mileage.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Транспортные средства (Vehicles)')
@ApiCookieAuth('accessToken')
@Controller('vehicles')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  // Создание ТС
  @Post()
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Добавить ТС',
    description: 'Регистрация нового автомобиля в автопарке.',
  })
  create(@Body() createVehicleDto: CreateVehicleDto) {
    return this.vehiclesService.create(createVehicleDto);
  }

  // Список ТС
  @Get()
  @ApiOperation({
    summary: 'Список ТС',
    description:
      'Возвращает ТС в зависимости от роли (Водитель видит только свои).',
  })
  findAll(@CurrentUser() user: any) {
    return this.vehiclesService.findAll(user);
  }

  // Детальная информация о ТС
  @Get(':id')
  @ApiOperation({
    summary: 'Карточка ТС',
    description: 'Подробная информация об автомобиле.',
  })
  @ApiParam({ name: 'id', description: 'UUID автомобиля' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.vehiclesService.findOne(id, user);
  }

  // Редактировать ТС
  @Put(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Редактировать ТС',
    description: 'Изменение параметров автомобиля (VIN, год, модель).',
  })
  update(@Param('id') id: string, @Body() updateVehicleDto: UpdateVehicleDto) {
    return this.vehiclesService.update(id, updateVehicleDto);
  }

  // Обновить пробег
  @Put(':id/mileage')
  @Roles(Role.DRIVER, Role.OPERATOR, Role.ADMIN)
  @ApiOperation({
    summary: 'Обновить пробег',
    description:
      'Установка нового значения одометра (не может быть меньше текущего).',
  })
  updateMileage(
    @Param('id') id: string,
    @Body() updateMileageDto: UpdateMileageDto,
    @CurrentUser() user: any,
  ) {
    return this.vehiclesService.updateMileage(id, updateMileageDto, user);
  }

  // Списание ТС
  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Списать ТС',
    description: 'Переводит автомобиль в неактивный статус (Soft Delete).',
  })
  deactivate(@Param('id') id: string) {
    return this.vehiclesService.deactivate(id);
  }
}
