import { Role } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail({}, { message: 'Некорректный email' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Минимальная длина пароля — 8 символов' })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message: 'Пароль должен содержать заглавные, строчные буквы и цифры',
  })
  password: string;

  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const cleaned = value.trim().replace(/\s+/g, ' ');
    return cleaned
      .toLowerCase()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  })
  @Matches(/^[а-яёa-z\-']+(\s+[а-яёa-z\-']+)+$/i, {
    message:
      'ФИО должно содержать как минимум Фамилию и Имя и не содержать цифр',
  })
  @Length(5, 100, { message: 'ФИО должно содержать от 5 до 100 символов' })
  @IsString({ message: 'ФИО должно быть строкой' })
  @IsNotEmpty({ message: 'Введите ФИО' })
  fullName: string;

  @IsEnum(Role, { message: 'Недопустимая роль' })
  role: Role;
}
