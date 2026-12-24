import { Module } from "@nestjs/common";
import { FinanceSpacesModule } from "../finance-spaces/finance-spaces.module";
import { AlertsController } from "./alerts.controller";
import { AlertsService } from "./alerts.service";

@Module({
  imports: [FinanceSpacesModule],
  controllers: [AlertsController],
  providers: [AlertsService],
})
export class AlertsModule {}
