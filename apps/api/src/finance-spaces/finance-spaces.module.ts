import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { FinanceSpacesController } from "./finance-spaces.controller";
import { FinanceSpacesService } from "./finance-spaces.service";

@Module({
  imports: [AuthModule],
  controllers: [FinanceSpacesController],
  providers: [FinanceSpacesService],
  exports: [FinanceSpacesService, AuthModule],
})
export class FinanceSpacesModule {}
