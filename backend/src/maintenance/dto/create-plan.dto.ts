import {
  IsString,
  IsEnum,
  IsInt,
  Min,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsUUID,
} from 'class-validator';
import { IntervalType, Priority } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePlanDto {
  @ApiProperty({
    example: 'Замена моторного масла',
    description: 'Название регламента',
  })
  @IsString()
  name: string;

  @ApiPropertyOptional({
    example: 'Замена масла и масляного фильтра',
    description: 'Описание работ',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    enum: IntervalType,
    example: IntervalType.MILEAGE,
    description: 'Тип интервала (Пробег/Время)',
  })
  @IsEnum(IntervalType)
  intervalType: IntervalType;

  @ApiProperty({
    example: 10000,
    description: 'Значение интервала (км или дни)',
  })
  @IsInt()
  @Min(1, { message: 'Интервал должен быть больше нуля' })
  intervalValue: number;

  @ApiProperty({
    enum: Priority,
    example: Priority.HIGH,
    description: 'Приоритет задачи',
  })
  @IsEnum(Priority)
  priority: Priority;

  @ApiPropertyOptional({
    example: 5500.5,
    description: 'Ожидаемая стоимость (руб)',
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedCost?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Повторяющийся регламент?',
  })
  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;

  @ApiProperty({ example: 'uuid-автомобиля', description: 'UUID ТС' })
  @IsUUID(4, { message: 'Некорректный ID транспортного средства' })
  vehicleId: string;
}
