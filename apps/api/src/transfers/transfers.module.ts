import { Module } from "@nestjs/common";
import { FinanceSpacesModule } from "../finance-spaces/finance-spaces.module";
import { TransfersController } from "./transfers.controller";
import { TransfersService } from "./transfers.service";

@Module({ imports: [FinanceSpacesModule], controllers: [TransfersController], providers: [TransfersService] })
export class TransfersModule {}
