import { ApiProperty } from "@nestjs/swagger";
import { ParcelBoundaryMapDetailsDto } from "src/dtos/parcel-boundary-map.dto";

export class PropertyMapResponse{


  @ApiProperty()
  propertyId: number
  
    @ApiProperty()
    polygon: ParcelBoundaryMapDetailsDto
    
    @ApiProperty({ example: '2100 W New Hope Rd, Rogers, AR 72758' })
    address: string;
  
    @ApiProperty({ example: '13-4124-1232' })
    apn: string;
  
    @ApiProperty()
    longitude: number;
  
    @ApiProperty()
    latitude: number;
  
    @ApiProperty({ example: 'C-2' })
    zoning: string;
  
  }