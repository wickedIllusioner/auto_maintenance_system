import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators/roles.decorator';
import { Role } from '@prisma/client';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('Журнал аудита (Audit)')
@ApiCookieAuth('accessToken')
@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Получить журнал действий',
    description: 'Доступно только Администратору.',
  })
  @ApiResponse({ status: 200, description: 'Успешное получение логов.' })
  @ApiResponse({
    status: 403,
    description: 'Доступ запрещен (недостаточно прав).',
  })
  getLogs() {
    return this.auditService.getAuditLog();
  }
}
