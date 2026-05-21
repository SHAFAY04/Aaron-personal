from dataclasses import dataclass, field
from typing import Dict, List


@dataclass
class LandAndBuildingValuesDTO:
    estimated_market_value: str = ""
    full_accessed_20_percent_market_value: str = ""
    taxable_value: str = ""


@dataclass
class PropertyOwnerDTO:
    name: str = ""
    mailing_address: str = ""
    owner_type: str = ""
    tax_district: str = ""
    millage_rate: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class PropertyInfoDTO:
    physical_address: str = ""
    subdivision: str = ""
    block_lot: str = ""
    s_t_r: str = ""
    size_acres: str = ""
    legal: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class MarketAndAssessedValuesDTO:
    land: LandAndBuildingValuesDTO = field(default_factory=LandAndBuildingValuesDTO)
    building: LandAndBuildingValuesDTO = field(default_factory=LandAndBuildingValuesDTO)
    total: LandAndBuildingValuesDTO = field(default_factory=LandAndBuildingValuesDTO)


@dataclass
class TaxesDTO:
    note: str = ""
    homestead_credit: str = ""
    estimated_taxes: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class StructureDetailsDTO:
    business_name: str = ""
    number_of_units: str = ""
    total_floor_area: str = ""
    site_work: str = ""
    floor_cover: str = ""
    foundation: str = ""
    ceilings: str = ""
    floor_structure: str = ""
    interior_finish: str = ""
    structure_frame: str = ""
    insulation: str = ""
    exterior_walls: str = ""
    appliances: str = ""
    ext_wall_load: str = ""
    plumbing: str = ""
    roof_structure: str = ""
    electrical: str = ""
    roof_cover: str = ""
    misc: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class BuildingDataDTO:
    age_yc: str = ""
    condition: str = ""
    effective_age: str = ""
    stories: str = ""
    grade: str = ""
    avg_floor_area: str = ""
    common_wall: str = ""
    avg_perimeter: str = ""
    total_floor_area: str = ""
    no_floors: str = ""
    total_height: str = ""
    avg_floor_height: str = ""
    unit_multiplier: str = ""
    primary_occupancy: str = ""
    primary_heating_cooling: str = ""
    secondary_occupancy: str = ""
    secondary_heating_cooling: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class LandDTO:
    land_use: str = ""
    size: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class DeedTransferDTO:
    deed_date: str = ""
    book: str = ""
    page: str = ""
    deed_type: str = ""
    stamps: str = ""
    est_sale: str = ""
    grantee: str = ""
    code: str = ""
    type: str = ""


@dataclass
class OutbuildingItemDTO:
    item: str = ""
    type: str = ""
    size_dim: str = ""
    unit_multi: str = ""
    quality: str = ""
    age: str = ""


@dataclass
class ReappraisalValueDTO:
    tax_year: str = ""
    total_value: str = ""
    total_assessed: str = ""


@dataclass
class WashingtonScrapedDataDTO:
    property_owner: PropertyOwnerDTO = field(default_factory=PropertyOwnerDTO)
    property_info: PropertyInfoDTO = field(default_factory=PropertyInfoDTO)
    market_and_assessed_values: MarketAndAssessedValuesDTO = field(
        default_factory=MarketAndAssessedValuesDTO
    )
    taxes: TaxesDTO = field(default_factory=TaxesDTO)
    land: LandDTO = field(default_factory=LandDTO)
    deed_transfers: List["DeedTransferDTO"] = field(default_factory=list)
    structure_details: StructureDetailsDTO = field(default_factory=StructureDetailsDTO)
    building_data: BuildingDataDTO = field(default_factory=BuildingDataDTO)
    outbuildings_and_yard_improvements: List["OutbuildingItemDTO"] = field(
        default_factory=list
    )
    reappraisal_value_history: List["ReappraisalValueDTO"] = field(default_factory=list)
