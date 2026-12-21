import { IsDateString, IsOptional, IsString, Matches } from "class-validator";

export class ReportRangeDto {
  @IsDateString()
  from!: string;
  @IsDateString()
  to!: string;
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;
}
