import { ApiProperty } from "@nestjs/swagger";
import type { PropertyViewData } from "src/modules/property/entities/property-view.entity";

export class DashboardStatsResponse{
    @ApiProperty()
    clientCount: number
    
    @ApiProperty()
    propertyCount: number
    
    @ApiProperty()
    reportsCount: number
    
}
