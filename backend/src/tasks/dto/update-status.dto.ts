import { IsEnum } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class UpdateTaskStatusDto {
  @IsEnum(TaskStatus, { message: 'Недопустимый статус задачи' })
  status: TaskStatus;
}
