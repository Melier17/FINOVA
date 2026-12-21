import { Module } from "@nestjs/common";
import { FinanceSpacesService } from "./finance-spaces.service";

@Module({
  providers: [FinanceSpacesService],
  exports: [FinanceSpacesService],
})
export class FinanceSpacesModule {}
