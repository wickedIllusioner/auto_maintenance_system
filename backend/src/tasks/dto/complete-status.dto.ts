import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CompleteTaskDto {
  @ApiProperty({ example: 6500.0, description: 'Итоговая стоимость работ' })
  @IsNumber()
  @Min(0, { message: 'Стоимость не может быть отрицательной' })
  totalCost: number;

  @ApiPropertyOptional({
    example: 'Заменены передние колодки. Износ дисков 40%',
    description: 'Заметки механика',
  })
  @IsString()
  @IsOptional()
  notes?: string;
}
