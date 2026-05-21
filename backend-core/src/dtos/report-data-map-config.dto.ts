import { GeoJsonPolygonCoordinates } from './parcel-boundary-map.dto';

export class ReportDataMapConfig {
  // all
  apn_ph: string;
  address_base_ph: string;
  city_ph: string;
  state_ph: string;
  county_ph: string;
  zip_ph: string;
  zoning_ph: string;
  lot_area_ph: string;
  latitude_ph: string;
  longitude_ph: string;

  // cover page
  cover_pg_address_base_ph: string; // map with address_base_ph
  cover_pg_city_ph: string; // map with city_ph
  cover_pg_state_ph: string; // map with state_ph
  cover_pg_zip_ph: string; // map with zip_ph
  report_gen_date_ph: string;

  // toc
  // <<< none >>>

  // property summary
  property_type_ph: string;
  parcel_id_ph: string; // map with apn_ph
  owner_ph: string;
  occupancy_ph: string;
  site_area_ph: string; // map with lot_area_ph
  building_area_ph: string;
  zoning_code_ph: string; // map with zoning_ph
  year_built_ph: string;
  liens_ph: string;
  judgements_ph: string;
  summary_county_ph: string; // map with county_ph
  current_mls_status_ph: string;

  // highlights
  highlights_ph: string;

  // sale information
  sale_section_ph: string;

  // location profile
  location_address_base_ph: string; // map with address_base_ph
  location_city_ph: string; // map with city_ph
  location_state_ph: string; // map with state_ph
  location_zip_ph: string; // map with zip_ph
  location_county_ph: string; // map with county_ph
  census_tract_ph: string;
  census_block_ph: string;
  legal_description_ph: string;
  nearby_landmarks_ph: string;

  // land profile
  lot_size_ph: string;
  lot_square_feet_ph: string; // map with area_ph
  lot_width_feet_ph: string;
  lot_depth_feet_ph: string;
  frontage_feet_ph: string;
  elevation_feet_ph: string;
  floodplain_ph: string;

  // zoning
  zoning_district_ph: string; // map with zoning_ph
  land_use_ph: string;
  property_use_ph: string;
  front_setback_ph: string;
  parking_ph: string;
  zoning_apn_ph: string; // map with apn_ph
  property_class_ph: string;

  // assessed value
  assessment_year_ph: string;
  land_value_ph: string;
  building_value_ph: string;
  total_assessed_ph: string;
  market_value_ph: string;
  taxes_due_ph: string;
  tax_year_ph: string;
  market_land_value_ph: string;
  market_improvement_value_ph: string;

  // mortgage information
  current_mortgage_balance_ph: string;
  mortgage_holder_ph: string;
  monthly_payment_ph: string;
  loan_type_ph: string;
  equity_position_pct_ph: string;
  estimated_equity_ph: string;

  // intelligence summary
  analysis_ph: string;
  landwise_score_ph: string; // not in use
  landwise_summary_ph: string;

  // others
  swot_section_ph: string | null;
  comparable_section_ph: string | null;
  /** Full HTML page(s) for Zoneomics PLU — built in PropertyReportService; empty when omitted. */
  permitted_land_uses_section_ph: string;
  /** Full HTML page for Zoneomics development controls — built in PropertyReportService; empty when omitted. */
  development_controls_section_ph: string;
  /** True when `core.permittedLandUses` exists on the normalized property view (Zoneomics merged PLU). */
  zoneomics_plu_present: boolean;
  /** True when `core.developmentControls` exists (Zoneomics merged development controls). */
  zoneomics_dev_present: boolean;
  copyright_year_ph: string;
  coordinates: GeoJsonPolygonCoordinates;
  center_coordinates: number[];

  /** Zoneomics / property view — permitted land uses (Handlebars #each over string rows). */
  plu_as_of_right_items: string[];
  plu_conditional_uses_items: string[];
  plu_prohibited_items: string[];
  plu_has_prohibited: boolean;
  plu_permission_pills: {
    label: string;
    cssClass: string;
    statusText: string;
  }[];

  /** Zoneomics — development controls (plain or HTML with &lt;br&gt; for multi-line cells). */
  dev_max_far_ph: string;
  dev_max_density_ph: string;
  dev_max_coverage_ph: string;
  dev_max_height_ph: string;
  dev_impervious_coverage_ph: string;
  dev_landscaped_open_space_ph: string;
  dev_minimum_lot_area_ph: string;
  dev_minimum_lot_width_ph: string;
  dev_front_setback_ph: string;
  dev_side_setback_ph: string;
  dev_rear_setback_ph: string;
  dev_street_frontage_ph: string;
  dev_building_coverage_rule_ph: string;
}
