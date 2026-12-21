import { CategoryType } from "@prisma/client";
import { IsEnum, IsOptional, IsString, Length, Matches } from "class-validator";

export class CreateCategoryDto {
  @IsString()
  @Length(2, 80)
  name!: string;

  @IsEnum(CategoryType)
  type!: CategoryType;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/)
  color?: string;
}
