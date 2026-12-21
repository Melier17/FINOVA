import { BudgetPeriod } from "@prisma/client";
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length, Matches } from "class-validator";

export class CreateBudgetDto {
  @IsUUID()
  categoryId!: string;
  @IsString()
  @Length(2, 100)
  name!: string;
  @IsString()
  @Matches(/^\\d{1,15}(\\.\\d{1,4})?$/)
  amount!: string;
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;
  @IsEnum(BudgetPeriod)
  period!: BudgetPeriod;
  @IsDateString()
  startsAt!: string;
  @IsDateString()
  endsAt!: string;
}
