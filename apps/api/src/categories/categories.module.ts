import { Module } from "@nestjs/common";
import { FinanceSpacesModule } from "../finance-spaces/finance-spaces.module";
import { CategoriesController } from "./categories.controller";
import { CategoriesService } from "./categories.service";

@Module({
  imports: [FinanceSpacesModule],
  controllers: [CategoriesController],
  providers: [CategoriesService],
  exports: [CategoriesService],
})
export class CategoriesModule {}
