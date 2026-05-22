import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CompleteTaskDto {
  @IsNumber()
  @Min(0, { message: 'Стоимость не может быть отрицательной' })
  totalCost: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
