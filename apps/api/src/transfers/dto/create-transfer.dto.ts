import { IsDateString, IsOptional, IsString, IsUUID, Matches, MaxLength } from "class-validator";

export class CreateTransferDto {
  @IsUUID()
  fromAccountId!: string;

  @IsUUID()
  toAccountId!: string;

  @IsString()
  @Matches(/^\\d{1,15}(\\.\\d{1,4})?$/)
  amount!: string;

  @IsDateString()
  occurredAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
