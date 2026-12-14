import { PartialType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PaymentPurpose, PropertyStatus } from '@prisma/client';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Length(2, 80)
  name!: string;

  @IsString()
  @MinLength(10)
  password!: string;

  @IsOptional()
  @IsString()
  @Length(7, 24)
  phone?: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class PropertyImageDto {
  @IsUrl({ require_protocol: true })
  url!: string;

  @IsString()
  @Length(3, 140)
  alt!: string;
}

export class CreatePropertyDto {
  @IsString()
  @Length(8, 120)
  title!: string;

  @IsString()
  @Length(30, 5000)
  description!: string;

  @IsString()
  @Length(3, 160)
  address!: string;

  @IsString()
  @Length(2, 100)
  area!: string;

  @IsString()
  @Length(2, 100)
  city!: string;

  @IsInt()
  @Min(100)
  @Max(10000000)
  monthlyRent!: number;

  @IsInt()
  @Min(0)
  @Max(10000000)
  depositAmount!: number;

  @IsInt()
  @Min(0)
  @Max(20)
  bedrooms!: number;

  @IsInt()
  @Min(1)
  @Max(20)
  bathrooms!: number;

  @IsBoolean()
  furnished!: boolean;

  @IsBoolean()
  petsAllowed!: boolean;

  @IsISO8601()
  availableFrom!: string;

  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  amenities!: string[];

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => PropertyImageDto)
  images!: PropertyImageDto[];
}

export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {
  @IsOptional()
  @IsEnum(PropertyStatus)
  status?: PropertyStatus;
}

export class CreateBookingDto {
  @IsString()
  @Length(10, 1200)
  message!: string;

  @IsISO8601()
  requestedMoveIn!: string;
}

export class BookingDecisionDto {
  @IsIn(['ACCEPTED', 'DECLINED'])
  decision!: 'ACCEPTED' | 'DECLINED';
}

export class CheckoutDto {
  @IsEnum(PaymentPurpose)
  purpose!: PaymentPurpose;
}

export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 12;
}

export class SearchPropertiesDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @Length(1, 100)
  location?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  minRent?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxRent?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  bedrooms?: number;

  @IsOptional()
  @IsISO8601()
  availableFrom?: string;

  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  furnished?: boolean;

  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  petsAllowed?: boolean;
}
