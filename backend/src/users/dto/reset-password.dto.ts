import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ example: 'NewStrongPass456!', description: 'Новый пароль' })
  @IsString()
  @MinLength(8, { message: 'Минимальная длина пароля — 8 символов' })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message: 'Пароль должен содержать заглавные, строчные буквы и цифры',
  })
  newPassword: string;
}
