import { IsInt, Min } from 'class-validator';

export class UpdateMileageDto {
  @IsInt()
  @Min(0, { message: 'Пробег не может быть отрицательным' })
  mileage: number;
}
