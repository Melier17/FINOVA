import { Module } from "@nestjs/common";
import { FinanceSpacesModule } from "../finance-spaces/finance-spaces.module";
import { RecommendationsController } from "./recommendations.controller";
import { RecommendationsService } from "./recommendations.service";

@Module({
  imports: [FinanceSpacesModule],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
})
export class RecommendationsModule {}
