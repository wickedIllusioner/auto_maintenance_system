import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class UpdateMileageDto {
  @ApiProperty({ example: 16500, description: 'Новое значение одометра' })
  @IsInt()
  @Min(0, { message: 'Пробег не может быть отрицательным' })
  mileage: number;
}
