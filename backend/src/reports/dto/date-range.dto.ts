import { IsDate, IsNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class DateRangeDto {
  @Type(() => Date)
  @IsDate({ message: 'Некорректный формат начальной даты' })
  @IsNotEmpty()
  startDate: Date;

  @Type(() => Date)
  @IsDate({ message: 'Некорректный формат конечной даты' })
  @IsNotEmpty()
  endDate: Date;
}
