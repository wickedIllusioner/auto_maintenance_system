import { IsDate, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class DateRangeDto {
  @ApiProperty({ example: '2025-01-01', description: 'Начальная дата периода' })
  @Type(() => Date)
  @IsDate({ message: 'Некорректный формат начальной даты' })
  @IsNotEmpty()
  startDate: Date;

  @ApiProperty({ example: '2025-12-31', description: 'Конечная дата периода' })
  @Type(() => Date)
  @IsDate({ message: 'Некорректный формат конечной даты' })
  @IsNotEmpty()
  endDate: Date;
}
