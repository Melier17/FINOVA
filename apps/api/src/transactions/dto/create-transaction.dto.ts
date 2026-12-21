import { TransactionType } from "@prisma/client";
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length, Matches, MaxLength } from "class-validator";

export class CreateTransactionDto {
  @IsEnum(TransactionType)
  type!: TransactionType;

  @IsString()
  @Matches(/^\d{1,15}(\.\d{1,4})?$/)
  amount!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsDateString()
  occurredAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
