import { Controller, Get, Module } from "@nestjs/common";

@Controller("health")
class HealthController {
  @Get()
  getHealth(): { status: string; service: string } {
    return { status: "ok", service: "finova-api" };
  }
}

@Module({ controllers: [HealthController] })
export class AppModule {}
