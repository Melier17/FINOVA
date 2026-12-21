import { FinanceSpaceType } from "@prisma/client";
import { IsEnum, IsOptional, IsString, Length, Matches } from "class-validator";

export class CreateFinanceSpaceDto {
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsEnum(FinanceSpaceType)
  type!: FinanceSpaceType;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  defaultCurrency?: string;
}
