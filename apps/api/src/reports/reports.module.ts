import { Module } from "@nestjs/common";
import { FinanceSpacesModule } from "../finance-spaces/finance-spaces.module";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({ imports: [FinanceSpacesModule], controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}
