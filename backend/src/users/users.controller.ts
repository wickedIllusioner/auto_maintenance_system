import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { ChangeRoleDto } from './dto/change-role.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Пользователи (Users)')
@ApiCookieAuth('accessToken')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Создать сотрудника',
    description: 'Доступно только Администратору.',
  })
  create(@Body() CreateUserDto: CreateUserDto) {
    return this.usersService.createUser(CreateUserDto);
  }

  @Get('pending')
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Заявки на регистрацию',
    description: 'Список водителей, ожидающих подтверждения.',
  })
  getPending() {
    return this.usersService.getPendingUsers();
  }

  @Patch(':id/approve')
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Одобрить заявку',
    description: 'Активация аккаунта водителя.',
  })
  @ApiParam({ name: 'id', description: 'UUID пользователя' })
  approve(@Param('id') id: string) {
    return this.usersService.approveUser(id);
  }

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER)
  @ApiOperation({
    summary: 'Список пользователей',
    description: 'Получение всех зарегистрированных сотрудников.',
  })
  findAll() {
    return this.usersService.findAll();
  }

  @Patch(':id/role')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Изменить роль',
    description: 'Смена должности сотрудника (завершает его текущую сессию).',
  })
  changeRole(@Param('id') id: string, @Body() dto: ChangeRoleDto) {
    return this.usersService.changeRole(id, dto);
  }

  @Patch(':id/password-reset')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Сброс пароля',
    description: 'Принудительная установка нового пароля администратором.',
  })
  resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto) {
    return this.usersService.resetPassword(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Удалить пользователя',
    description: 'Полное удаление учетной записи.',
  })
  deleteUser(@Param('id') id: string) {
    return this.usersService.deleteUser(id);
  }
}
