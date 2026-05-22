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

export class CreatePlanDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsEnum(IntervalType)
  intervalType: IntervalType;

  @IsInt()
  @Min(1, { message: 'Интервал должен быть больше нуля' })
  intervalValue: number;

  @IsEnum(Priority)
  priority: Priority;

  @IsNumber()
  @Min(0)
  @IsOptional()
  estimatedCost?: number;

  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;

  @IsUUID(4, { message: 'Некорректный ID транспортного средства' })
  vehicleId: string;
}
