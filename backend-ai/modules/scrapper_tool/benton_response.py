from dataclasses import dataclass, field
from typing import Dict, List


@dataclass
class AdditiveItemsDTO:
    additive_item: str = ""
    quantity: str = ""
    size: str = ""
    description: str = ""


@dataclass
class OutbuildingsAndYardImprovementsDTO:
    obyi_item: str = ""
    quantity: str = ""
    size: str = ""
    description: str = ""


@dataclass
class BasicInfoDTO:
    parcel_number: str = ""
    county_name: str = ""
    property_address: str = ""
    mailing_address: str = ""
    collecter_mailing_address: str = ""
    total_acres: str = ""
    timber_acres: str = ""
    sec_twp_rng: str = ""
    lot_block: str = ""
    subdivision: str = ""
    legal_description: str = ""
    school_district: str = ""
    homestead_parcel: str = ""
    tax_status: str = ""
    over_65: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class LandDivisionsDTO:
    land_type: str = ""
    quantity: str = ""
    front_width: str = ""
    rear_width: str = ""
    depth_1: str = ""
    depth_2: str = ""
    quarter: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class SalesHistoryDTO:
    filed: str = ""
    sold: str = ""
    price: str = ""
    grantor: str = ""
    grantee: str = ""
    book: str = ""
    page: str = ""
    deed_type: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class ValuationInformationDTO:
    land_appraised: str = ""
    land_assessed: str = ""

    improvements_appraised: str = ""
    improvements_assessed: str = ""

    total_value_appraised: str = ""
    total_value_assessed: str = ""

    taxable_value_appraised: str = ""
    taxable_value_assessed: str = ""

    millage_appraised: str = ""
    millage_assessed: str = ""

    estimated_taxes_appraised: str = ""
    estimated_taxes_assessed: str = ""

    assessment_year: str = ""
    extra_fields: Dict[str, str] = field(default_factory=dict)


@dataclass
class ResidentialImprovementDTO:
    living_area_1st_floor: str = ""
    living_area_2nd_floor: str = ""
    living_area_total_square_feet: str = ""

    basement_unfinished: str = ""
    basement_finished_with_partitions: str = ""
    basement_finished_without_partitions: str = ""
    basement_total_square_feet: str = ""

    occupancy_type: str = ""
    grade: str = ""
    story_height: str = ""
    year_built: str = ""
    effective_age: str = ""
    construction_type: str = ""
    roof_type: str = ""
    heat_ac: str = ""
    fireplace: str = ""
    bathrooms: str = ""
    foundation_type: str = ""
    floor_type: str = ""

    floor_covering_carpet: str = ""
    floor_covering_hardwood_sheath: str = ""
    floor_covering_ceramic: str = ""

    extra_fields: Dict[str, str] = field(default_factory=dict)
    additive_items: List[AdditiveItemsDTO] = field(default_factory=list)
    outbuildings_and_yards_improvements: List[OutbuildingsAndYardImprovementsDTO] = (
        field(default_factory=list)
    )
    obyi_abbreviations: Dict[str, str] = field(default_factory=dict)


@dataclass
class BentonScrapedDataDTO:
    basic_info: BasicInfoDTO = field(default_factory=BasicInfoDTO)
    land_divisions: List[LandDivisionsDTO] = field(default_factory=list)
    sales_history: List[SalesHistoryDTO] = field(default_factory=list)
    valuation_information: ValuationInformationDTO = field(
        default_factory=ValuationInformationDTO
    )
    residential_improvements: ResidentialImprovementDTO = field(
        default_factory=ResidentialImprovementDTO
    )
