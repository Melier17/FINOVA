import { AccountType } from "@prisma/client";
import { IsEnum, IsOptional, IsString, Length, Matches, MaxLength } from "class-validator";

export class CreateAccountDto {
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsEnum(AccountType)
  type!: AccountType;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsOptional()
  @IsString()
  @Matches(/^-?\d{1,15}(\.\d{1,4})?$/)
  openingBalance?: string;
}
