import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class ChangeRoleDto {
  @ApiProperty({
    enum: Role,
    example: Role.OPERATOR,
    description: 'Роль сотрудника в системе',
  })
  @IsEnum(Role, { message: 'Недопустимая роль' })
  role: Role;
}
