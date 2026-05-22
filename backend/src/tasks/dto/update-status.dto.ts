import { IsEnum } from 'class-validator';
import { TaskStatus } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateTaskStatusDto {
  @ApiProperty({
    enum: TaskStatus,
    example: TaskStatus.IN_PROGRESS,
    description: 'Новый статус задачи',
  })
  @IsEnum(TaskStatus, { message: 'Недопустимый статус задачи' })
  status: TaskStatus;
}
