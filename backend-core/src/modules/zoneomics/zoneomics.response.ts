import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsArray,
    IsBoolean,
    IsNumber,
    IsOptional,
    IsString,
    ValidateNested,
    IsObject,
} from 'class-validator';

export class ZoneDetailsDto {
    @ApiProperty({ example: "RMD" })
    zone_code: string;

    @ApiProperty({ example: "Medium Density Multiple Family Residential" })
    zone_name: string;

    @ApiProperty({ example: "Residential" })
    zone_type: string;

    @ApiProperty({ example: "Multi Family" })
    zone_sub_type: string;

    @ApiProperty({ example: "The intent of the RMD zone is to provide appropriately located areas for medium-density multiple-family residential development, including attached or detached units such as condominiums, duplexes, and apartments, with standards appropriate for medium-density development, conveying a distinctive residential neighborhood quality and ensuring adequate light, air, privacy, open space, and complementary public uses." })
    zone_guide: string;

    @ApiProperty({ example: "https://ecode360.com/42653683#42653683" })
    link: string;
}

export class ParcelDto {

    @ApiProperty({ example: "MULTIPOLYGON(((-118.3885946779748 33.81572775521742,-118.38877154531187 33.8156540921624,-118.38899230434183 33.81602274217243,-118.38888292423349 33.81606829719374,-118.38881540362907 33.816096433139116,-118.3885946779748 33.81572775521742)))" })
    boundary: string;
}

export class PermittedLandUseDto {
    @ApiProperty({
        example: [
            "2 to 15 residential units on a lot",
            "Employee housing",
            "Home occupations",
            "Large family day care home",
            "Limited residential care facilities",
            "Second units",
            "Single family residential",
            "Small family day care home",
            "Supportive housing",
            "Transitional housing",
        ],
        required: false,
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    as_of_right?: string[];

    @ApiProperty({
        example: [
            "16 or more residential units on a lot",
            "Adult day care centers",
            "Child day care centers",
            "Churches",
            "Convalescent facilities",
            "Non profits",
            "Parking lots",
            "Private schools",
            "Public utility facilities",
            "Senior housing",
        ],
        required: false,
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    conditional_uses?: string[];

    @ApiProperty({
        example: ['Billboards', 'Junkyards'],
        required: false,
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    prohibited?: string[];

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    single_family_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    two_family_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    multi_family_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    commercial_uses_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    industrial_uses_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    adu_local_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    adu_state_permitted?: boolean;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    short_term_rentals_permitted?: boolean;
}

export class StandardValueDto {
    @ApiProperty({ example: "1.5" })
    @IsOptional()
    @IsString()
    max_far?: string;

    @ApiProperty({ example: "15" })
    @IsOptional()
    @IsString()
    minimum_setback_feet?: string;
}

export class FarStandardDto {
    @ApiProperty({ type: StandardValueDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => StandardValueDto)
    standard?: StandardValueDto;

    @ApiProperty({ type: StandardValueDto })
    @IsOptional()
    @ValidateNested()
    @Type(() => StandardValueDto)
    'non-standard'?: StandardValueDto;
}

export class ControlsDto {
    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    max_far?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    max_coverage?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    max_impervious_coverage_percentage?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    min_side_yard_at_least_one_ft?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    min_side_yard_both_ft?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    min_landscaped_space_percentage?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    open_space_percentage?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    private_open_space_percentage?: string;

    @ApiProperty({ example: '24', required: false })
    @IsOptional()
    @IsString()
    max_density_du_per_acre?: string;

    @ApiProperty({ example: 'On any lot, the area occupied by all buildings shall not exceed 60 percent of the total area of the lot.', required: false })
    @IsOptional()
    @IsString()
    minimum_building_area_sq_ft?: string;

    @ApiProperty({ example: 'Single family: 6000', required: false })
    @IsOptional()
    @IsString()
    minimum_lot_area_sq_ft?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    hillside_overlay_district_lot_area_minimum_sq_ft?: string;

    @ApiProperty({ example: 'Single family: 60', required: false })
    @IsOptional()
    @IsString()
    minimum_lot_width_ft?: string;

    @ApiProperty({ example: '50 percent of the width', required: false })
    @IsOptional()
    @IsString()
    minimum_buildable_street_frontage?: string;

    @ApiProperty({ example: 'NA', required: false })
    @IsOptional()
    @IsString()
    hillside_overlay_district_lot_minimum_width_ft?: string;

    @ApiProperty({ example: '25', required: false })
    @IsOptional()
    @IsString()
    minimum_rear_setback_ft?: string;

    @ApiProperty({ example: '10', required: false })
    @IsOptional()
    @IsString()
    minimum_side_setback_ft?: string;

    @ApiProperty({ example: '15', required: false })
    @IsOptional()
    @IsString()
    minimum_front_setback_ft?: string;

    @ApiProperty({ example: '5 stories', required: false })
    @IsOptional()
    @IsString()
    maximum_building_height_ft?: string;
}

 export class ZoneDetailsResponseDto {
    @ApiProperty({ example: 33.81587526120813 })
    lat: number

    @ApiProperty({ example: -118.38879348551833 })
    lng: number

    @ApiProperty({ type: ZoneDetailsDto })
    @IsObject()
    @ValidateNested()
    @Type(() => ZoneDetailsDto)
    zone_details: ZoneDetailsDto;

    @ApiProperty({ type: PermittedLandUseDto })
    @IsObject()
    @ValidateNested()
    @Type(() => PermittedLandUseDto)
    permitted_land_uses: PermittedLandUseDto;

    @ApiProperty({ type: ControlsDto })
    @IsObject()
    @ValidateNested()
    @Type(() => ControlsDto)
    controls: ControlsDto;

    @ApiProperty({ type: [ParcelDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ParcelDto)
    parcels: ParcelDto[];
 }