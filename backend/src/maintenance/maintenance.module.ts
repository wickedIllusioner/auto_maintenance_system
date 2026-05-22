import { Module } from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { MaintenanceController } from './maintenance.controller';
import { SchedulerService } from './scheduler.service';

@Module({
  controllers: [MaintenanceController],
  providers: [MaintenanceService, SchedulerService],
})
export class MaintenanceModule {}
