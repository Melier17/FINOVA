import { Module } from "@nestjs/common";
import { FinanceSpacesModule } from "../finance-spaces/finance-spaces.module";
import { BudgetsController } from "./budgets.controller";
import { BudgetsService } from "./budgets.service";

@Module({ imports: [FinanceSpacesModule], controllers: [BudgetsController], providers: [BudgetsService] })
export class BudgetsModule {}
