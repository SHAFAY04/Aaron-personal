import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';

export class LoginRequest {
  @ApiProperty()
  @IsString()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  password: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Length(0, 1000)
  deviceUUID: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Length(0, 1000)
  fcmToken: string;
}

export class RegisterRequest {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  fullname: string;

  @ApiProperty()
  @IsString()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(5)
  password: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  deviceUUID: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  fcmToken: string;
}

export class UpdateUserRequest {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @IsOptional()
  fullname: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  oldPassword: string;

  @ApiProperty()
  @MinLength(8)
  @IsOptional()
  newPassword: string;
}

export class ResetPasswordRequest {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  oldPassword: string;

  @ApiProperty()
  @MinLength(8)
  newPassword: string;
}
