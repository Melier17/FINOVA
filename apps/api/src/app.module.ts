import { Controller, Get, HttpException, HttpStatus, Module } from "@nestjs/common";
import { AccountsModule } from "./accounts/accounts.module";
import { CategoriesModule } from "./categories/categories.module";
import { AuthModule } from "./auth/auth.module";
import { FinanceSpacesModule } from "./finance-spaces/finance-spaces.module";
import { PrismaModule } from "./database/prisma.module";
import { PrismaService } from "./database/prisma.service";
import { TransactionsModule } from "./transactions/transactions.module";
import { TransfersModule } from "./transfers/transfers.module";
import { BudgetsModule } from "./budgets/budgets.module";
import { ReportsModule } from "./reports/reports.module";
import { AlertsModule } from "./alerts/alerts.module";
import { RecommendationsModule } from "./recommendations/recommendations.module";

@Controller("health")
class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  getHealth(): { status: string; service: string } {
    return { status: "ok", service: "finova-api" };
  }

  @Get("ready")
  async getReadiness(): Promise<{ status: string; database: string }> {
    const ready = await this.prisma.isDatabaseReady();
    if (!ready) {
      throw new HttpException(
        { status: "error", database: "unavailable" },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return { status: "ready", database: "connected" };
  }
}

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    FinanceSpacesModule,
    AccountsModule,
    CategoriesModule,
    TransactionsModule,
    TransfersModule,
    BudgetsModule,
    ReportsModule,
    AlertsModule,
    RecommendationsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
