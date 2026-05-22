import { Role } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class ChangeRoleDto {
  @IsEnum(Role, { message: 'Недопустимая роль' })
  role: Role;
}
