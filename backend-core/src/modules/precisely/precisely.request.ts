import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ByAddressRequest {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  address: string;
}

// export class POIsByAddressRequest {
//   @ApiProperty()
//   @IsString()
//   @IsNotEmpty()
//   address: string;
// }

// export class ParcelBoundaryByAddressRequest {
//   @ApiProperty()
//   @IsString()
//   @IsNotEmpty()
//   address: string;
// }

export class ByLocationRequest {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  longitude: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  latitude: string;
}
