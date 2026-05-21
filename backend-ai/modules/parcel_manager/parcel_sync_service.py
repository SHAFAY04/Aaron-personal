# services/parcel_sync_service.py
import json
import os
from pathlib import Path

from modules.airtable.service import AirtableService
from modules.regrid.service import RegridService


class ParcelSyncService:
    def __init__(self):
        self.regrid_service = RegridService()
        self.airtable_service = AirtableService()

    async def sync_from_regrid(self, params: dict, table_name: str):
        """Fetch from Regrid API and dump into Airtable"""
        data = await self.regrid_service.fetch_parcels(params)
        transformed = self._transform(data)
        return self.airtable_service.insert_records(table_name, transformed)

    def sync_from_dummy(self, file_path: str):
        project_root = Path(os.getcwd())
        full_path = project_root / file_path
        print(f"Loading dummy data from {full_path}")
        data = json.loads(Path(full_path).read_text())

        # Raw Parcel Data
        rawTableData = self._map_to_parcel_raw(data)
        self.airtable_service.insert_records('Parcel Raw Data', rawTableData)

        # Parcel
        # parcelTableData = self._map_to_parcel(data)
        # self.airtable_service.insert_records('Parcel Data', parcelTableData)

        # Zoning
        # zoningTableData = self._map_to_zoning_code(data)
        # self.airtable_service.insert_records(
        #     'Zoning Info Data', zoningTableData)

        # Sale
        # saleTableData = self._map_to_sale_data(data)
        # self.airtable_service.insert_records('Sale Data', saleTableData)

        return True

    def _map_to_parcel_raw(self, regrid_data: dict) -> list[dict]:
        """
        Transform Regrid data into Airtable schema for 'Parcel Raw Data' table.
        Includes all fields with prettified names.
        """
        records = []
        for feature in regrid_data.get("parcels", {}).get("features", []):
            props = feature.get("properties", {})
            fields = props.get("fields", {})

            record = {
                "Parcel Number": fields.get("parcelnumb"),
                "Parcel Number (No Formatting)": fields.get("parcelnumb_no_formatting"),
                "Alternate Parcel Number 1": fields.get("alt_parcelnumb1"),
                "Alternate Parcel Number 2": fields.get("alt_parcelnumb2"),
                "Alternate Parcel Number 3": fields.get("alt_parcelnumb3"),
                "GEOID": fields.get("geoid"),
                "Use Code": fields.get("usecode"),
                "Zoning": fields.get("zoning"),
                "Zoning Description": fields.get("zoning_description"),
                "Zoning Type": fields.get("zoning_type"),
                "Zoning Subtype": fields.get("zoning_subtype"),
                "Zoning Code Link": fields.get("zoning_code_link"),
                "Zoning ID": fields.get("zoning_id"),
                "Number of Stories": fields.get("numstories"),
                "Valuation Type": fields.get("parvaltype"),
                "Improvement Value": fields.get("improvval"),
                "Land Value": fields.get("landval"),
                "Parcel Value": fields.get("parval"),
                "Sale Price": fields.get("saleprice"),
                "Sale Date": fields.get("saledate"),
                "Tax Year": fields.get("taxyear"),
                "Owner": fields.get("owner"),
                "Mailing Address": fields.get("mailadd"),
                "Mailing Address Number": fields.get("mail_addno"),
                "Mailing Street": fields.get("mail_addstr"),
                "Mailing Street Type": fields.get("mail_addsttyp"),
                "Mailing City": fields.get("mail_city"),
                "Mailing State": fields.get("mail_state2"),
                "Mailing Zip": fields.get("mail_zip"),
                "Original Mailing Address": fields.get("original_mailing_address"),
                "Situs Address": fields.get("address"),
                "Situs Number": fields.get("saddno"),
                "Situs Street": fields.get("saddstr"),
                "Situs Street Type": fields.get("saddsttyp"),
                "Situs City": fields.get("scity"),
                "Original Address": fields.get("original_address"),
                "City": fields.get("city"),
                "County": fields.get("county"),
                "State": fields.get("state2"),
                "Zip": fields.get("szip"),
                "Zip 5": fields.get("szip5"),
                "Subdivision": fields.get("subdivision"),
                "Latitude": fields.get("lat"),
                "Longitude": fields.get("lon"),
                "Flood Zone": fields.get("fema_flood_zone"),
                "Flood Zone Subtype": fields.get("fema_flood_zone_subtype"),
                "Flood Zone Raw": fields.get("fema_flood_zone_raw"),
                "Flood Zone Data Date": fields.get("fema_flood_zone_data_date"),
                "NRI Risk Rating": fields.get("fema_nri_risk_rating"),
                "Qualified Opportunity Zone": fields.get("qoz"),
                "QOZ Tract": fields.get("qoz_tract"),
                "Census Tract": fields.get("census_tract"),
                "Census Block": fields.get("census_block"),
                "Census Block Group": fields.get("census_blockgroup"),
                "Census ZCTA": fields.get("census_zcta"),
                "School District": fields.get("census_unified_school_district"),
                "GIS Acreage": fields.get("gisacre"),
                "LL GIS Acreage": fields.get("ll_gisacre"),
                "LL GIS SqFt": fields.get("ll_gissqft"),
                "Building Footprint SqFt": fields.get("ll_bldg_footprint_sqft"),
                "Building Count": fields.get("ll_bldg_count"),
                "PLSS Township": fields.get("plss_township"),
                "PLSS Section": fields.get("plss_section"),
                "PLSS Range": fields.get("plss_range"),
                "Revised Date": fields.get("reviseddate"),
                "Stable ID": fields.get("ll_stable_id"),
                "UUID": fields.get("ll_uuid"),
                "Updated At": fields.get("ll_updated_at"),
                "Precisely ID": fields.get("precisely_id"),
                "Placekey": fields.get("placekey"),
                "DPV Status": fields.get("dpv_status"),
                "DPV Codes": fields.get("dpv_codes"),
                "DPV Notes": fields.get("dpv_notes"),
                "DPV Type": fields.get("dpv_type"),
                "CASS Error Number": fields.get("cass_errorno"),
                "RDI": fields.get("rdi"),
                "USPS Vacancy": fields.get("usps_vacancy"),
                "USPS Vacancy Date": fields.get("usps_vacancy_date"),
                "LBCS Activity": fields.get("lbcs_activity_desc"),
                "LBCS Function": fields.get("lbcs_function_desc"),
                "LBCS Structure": fields.get("lbcs_structure_desc"),
                "LBCS Site": fields.get("lbcs_site_desc"),
                "LBCS Ownership": fields.get("lbcs_ownership_desc"),
                "Housing Affordability Index": fields.get("housing_affordability_index"),
                "Population Density": fields.get("population_density"),
                "Population Growth Past 5 Years": fields.get("population_growth_past_5_years"),
                "Population Growth Next 5 Years": fields.get("population_growth_next_5_years"),
                "Housing Growth Past 5 Years": fields.get("housing_growth_past_5_years"),
                "Housing Growth Next 5 Years": fields.get("housing_growth_next_5_years"),
                "Household Income Growth Next 5 Years": fields.get("household_income_growth_next_5_years"),
                "Median Household Income": fields.get("median_household_income"),
                "Transmission Line Distance": fields.get("transmission_line_distance"),
                "Roughness Rating": fields.get("roughness_rating"),
                "Highest Elevation": fields.get("highest_parcel_elevation"),
                "Lowest Elevation": fields.get("lowest_parcel_elevation"),
            }

            records.append(record)
        return records

    def _map_to_parcel(self, regrid_data: dict) -> list[dict]:
        """
        Transform Regrid data into Airtable schema for 'Parcel' table.
        """
        records = []
        for feature in regrid_data.get("parcels", {}).get("features", []):
            props = feature.get("properties", {})
            fields = props.get("fields", {})

            record = {
                # Primary field
                "Parcel ID": fields.get("parcelnumb"),  # Long text

                # Direct mappings
                "Acreage": str(fields.get("ll_gisacre") or ""),  # Long text
                "City": fields.get("city"),
                "County": fields.get("county"),
                "Data Source": fields.get("address_source"),
                "Flood Zone": fields.get("fema_flood_zone"),
                "Latitude": float(fields.get("lat")) if fields.get("lat") else None,
                "Longitude": float(fields.get("lon")) if fields.get("lon") else None,
                "S-T-R": f"{fields.get('plss_section', '')}-{fields.get('plss_township', '')}-{fields.get('plss_range', '')}",
                "State": fields.get("state2"),
                "Street Address": fields.get("address") or fields.get("mailadd"),
                "Zip": fields.get("szip5") or fields.get("szip"),

                # Zoning-related
                "Zoning": fields.get("zoning"),
                "Zoning Info": fields.get("zoning_description"),
                "Zoning Code (from Zoning Info)": fields.get("zoning_code_link"),

                # Additional mappings
                "Geocode": fields.get("geoid"),
                # property desc
                "Property Use Type (from Linked Property)": fields.get("zoning_type"),
                "Property Label": fields.get("lbcs_function_desc"),
            }

            records.append(record)
            # break  # For testing, only process the first record

        return records

    def _map_to_zoning_code(self, regrid_data: dict) -> list[dict]:
        """
        Transform Regrid data into Airtable schema for 'Zoning Info' table.
        """
        records = []
        for feature in regrid_data.get("parcels", {}).get("features", []):
            props = feature.get("properties", {})
            fields = props.get("fields", {})

            record = {
                "Zoning Code": fields.get("zoning"),
                "Parcel Id": fields.get("parcelnumb"),
                "Overlay Districts": fields.get("census_unified_school_district"),
                "Zoning Description": fields.get("zoning_description"),

                # Other fields
                "Entitlement Notes": "",  # no source in sample data
                "Height Limit": "",       # no source in sample data
                "Lot Coverage": "",       # no source in sample data
                "Setbacks": "",           # no source in sample data
            }

            records.append(record)
            # break  # For testing, only process the first record

        return records

    def _map_to_sale_data(self, regrid_data: dict) -> list[dict]:
        """
        Transform Regrid data into Airtable schema for 'Sale Data' table.
        """
        records = []
        for feature in regrid_data.get("parcels", {}).get("features", []):
            props = feature.get("properties", {})
            fields = props.get("fields", {})

            record = {
                "Parcel Id": fields.get("parcelnumb"),
                "Buyer": fields.get("owner"),
                "Data Source": fields.get("address_source"),
                "Deed Type": "",  # no deed type in sample
                "Recorded Docs": "",  # no recorded docs in sample
                "Sale Date": fields.get("saledate"),
                "Sale Price": str(fields.get("saleprice") or "0.0"),
                "Seller": fields.get("owner"),
                # Sale Label will be formula-generated in Airtable
            }
            records.append(record)
            # break  # for testing, only first record

        return records

    def create_tables(self):
        try:
            self.airtable_service.create_table_parcel_raw_data()
        except Exception as e:
            print(f"Error in create_table_parcel_data: {e}")

        try:
            self.airtable_service.create_table_parcel_data()
        except Exception as e:
            print(f"Error in create_table_parcel_data: {e}")

        try:
            self.airtable_service.create_table_zoning_code()
        except Exception as e:
            print(f"Error in create_table_zoning_code: {e}")

        try:
            self.airtable_service.create_table_sale_data()
        except Exception as e:
            print(f"Error in create_table_sale_data: {e}")

        try:
            return True
        except Exception as e:
            print(f"Error in returning value: {e}")
            return False
