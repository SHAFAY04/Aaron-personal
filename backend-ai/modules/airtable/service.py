from pyairtable import Table, Base
from core.config import settings


class AirtableService:
    def __init__(self):
        self.api_key = settings.AIRTABLE_API_KEY
        self.base_id = settings.AIRTABLE_BASE_ID

    def insert_record(self, table_name: str, record: dict):
        """Insert a single record into a specific Airtable table"""
        table = Table(self.api_key, self.base_id, table_name)
        return table.create(record)

    def insert_records(self, table_name: str, records: list[dict]):
        """Insert multiple records into a specific Airtable table"""
        table = Table(self.api_key, self.base_id, table_name)
        return table.batch_create(records)

    def create_table_parcel_raw_data(self):
        """Create Airtable table for all raw parcel fields"""
        table_name = 'Parcel Raw Data'
        base = Base(self.api_key, self.base_id)
        return base.create_table(
            table_name,
            [
                {"name": "Parcel Number", "type": "multilineText"},
                {"name": "Parcel Number (No Formatting)",
                 "type": "multilineText"},
                {"name": "Alternate Parcel Number 1", "type": "multilineText"},
                {"name": "Alternate Parcel Number 2", "type": "multilineText"},
                {"name": "Alternate Parcel Number 3", "type": "multilineText"},
                {"name": "GEOID", "type": "multilineText"},
                {"name": "Use Code", "type": "multilineText"},
                {"name": "Zoning", "type": "multilineText"},
                {"name": "Zoning Description", "type": "multilineText"},
                {"name": "Zoning Type", "type": "multilineText"},
                {"name": "Zoning Subtype", "type": "multilineText"},
                {"name": "Zoning Code Link", "type": "url"},
                {"name": "Zoning ID", "type": "number",
                    "options": {"precision": 2}},
                {"name": "Number of Stories", "type": "number",
                    "options": {"precision": 0}},
                {"name": "Valuation Type", "type": "multilineText"},
                {"name": "Improvement Value", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Land Value", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Parcel Value", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Sale Price", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Sale Date", "type": "date",
                    "options": {"dateFormat": {"format": "YYYY-MM-DD", "name": "iso"}}},
                {"name": "Tax Year", "type": "multilineText"},
                {"name": "Owner", "type": "multilineText"},
                {"name": "Mailing Address", "type": "multilineText"},
                {"name": "Mailing City", "type": "multilineText"},
                {"name": "Mailing State", "type": "multilineText"},
                {"name": "Mailing Zip", "type": "multilineText"},
                {"name": "Situs Address", "type": "multilineText"},
                {"name": "City", "type": "multilineText"},
                {"name": "County", "type": "multilineText"},
                {"name": "State", "type": "multilineText"},
                {"name": "Zip", "type": "multilineText"},
                {"name": "Subdivision", "type": "multilineText"},
                {"name": "Latitude", "type": "number", "options": {"precision": 6}},
                {"name": "Longitude", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Flood Zone", "type": "multilineText"},
                {"name": "Flood Zone Subtype", "type": "multilineText"},
                {"name": "Flood Zone Raw", "type": "multilineText"},
                {"name": "Flood Zone Data Date", "type": "date",
                 "options": {"dateFormat": {"format": "YYYY-MM-DD", "name": "iso"}}},
                {"name": "NRI Risk Rating", "type": "multilineText"},
                {"name": "Qualified Opportunity Zone", "type": "multilineText"},
                {"name": "Census Tract", "type": "multilineText"},
                {"name": "Census Block", "type": "multilineText"},
                {"name": "School District", "type": "multilineText"},
                {"name": "GIS Acreage", "type": "number",
                    "options": {"precision": 6}},
                {"name": "LL GIS Acreage", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Building Count", "type": "number",
                    "options": {"precision": 0}},
                {"name": "PLSS Township", "type": "multilineText"},
                {"name": "PLSS Section", "type": "multilineText"},
                {"name": "PLSS Range", "type": "multilineText"},
                {"name": "Revised Date", "type": "date",
                 "options": {"dateFormat": {"format": "YYYY-MM-DD", "name": "iso"}}},
                {"name": "UUID", "type": "multilineText"},
                {"name": "Precisely ID", "type": "multilineText"},
                {"name": "Placekey", "type": "multilineText"},
                {"name": "USPS Vacancy", "type": "multilineText"},
                {"name": "USPS Vacancy Date", "type": "date",
                 "options": {"dateFormat": {"format": "YYYY-MM-DD", "name": "iso"}}},
                {"name": "Housing Affordability Index",
                    "type": "number", "options": {"precision": 0}},
                {"name": "Median Household Income",
                    "type": "number", "options": {"precision": 6}},
                {"name": "Highest Elevation", "type": "number",
                    "options": {"precision": 6}},
                {"name": "Lowest Elevation", "type": "number",
                    "options": {"precision": 6}},
            ]
        )

    def create_table_parcel_data(self):
        """Insert multiple records into a specific Airtable table"""
        table_name = 'Parcel Data'
        base = Base(self.api_key, self.base_id)
        return base.create_table(
            table_name,
            [
                {"name": "Parcel ID", "type": "multilineText"},
                {"name": "Acreage", "type": "multilineText"},
                {"name": "City", "type": "multilineText"},
                {"name": "County", "type": "multilineText"},
                {"name": "Data Source", "type": "multilineText"},
                {"name": "Flood Zone", "type": "multilineText"},
                {"name": "Latitude", "type": "number", "options": {"precision": 4}},
                {"name": "Longitude", "type": "number",
                    "options": {"precision": 4}},
                {"name": "S-T-R", "type": "multilineText"},
                {"name": "State", "type": "multilineText"},
                {"name": "Street Address", "type": "multilineText"},
                {"name": "Zip", "type": "multilineText"},
                {"name": "Zoning", "type": "multilineText"},
                {"name": "Zoning Info", "type": "multilineText"},
                {"name": "Zoning Code (from Zoning Info)",
                 "type": "multilineText"},
                {"name": "Geocode", "type": "multilineText"},
                {"name": "Property Use Type (from Linked Property)",
                 "type": "multilineText"},
                {"name": "Property Label", "type": "multilineText"},
            ]
        )

    def create_table_zoning_code(self):
        """Create Airtable table for Zoning Info"""
        table_name = 'Zoning Info Data'
        base = Base(self.api_key, self.base_id)
        return base.create_table(
            table_name,
            [
                {"name": "Parcel Id", "type": "multilineText"},
                {"name": "Zoning Code", "type": "multilineText"},
                {"name": "Entitlement Notes", "type": "multilineText"},
                {"name": "Height Limit", "type": "multilineText"},
                {"name": "Lot Coverage", "type": "multilineText"},
                {"name": "Overlay Districts", "type": "multilineText"},
                {"name": "Setbacks", "type": "multilineText"},
                {"name": "Zoning Description", "type": "multilineText"},
            ]
        )

    def create_table_sale_data(self):
        """Create Airtable table for Sale Data"""
        table_name = 'Sale Data'
        base = Base(self.api_key, self.base_id)
        return base.create_table(
            table_name,
            [
                {"name": "Parcel Id", "type": "multilineText"},

                # Would need to create Sale Label manually in Airtable UI
                {"name": "Sale Label", "type": "formula",
                    "options": {
                        # "formula": "CONCATENATE({Sale Date}, ' - $', {Sale Price})",
                        "formula": '{Sale Date} & " - $" & {Sale Price}',
                        "isValid": True,
                        "referencedFieldIds": None,
                        "result": "multilineText"
                    }
                 },

                {"name": "Buyer", "type": "multilineText"},
                {"name": "Data Source", "type": "multilineText"},
                {"name": "Deed Type", "type": "multilineText"},
                {"name": "Recorded Docs", "type": "multilineText"},
                {"name": "Sale Date", "type": "multilineText"},
                {"name": "Sale Price", "type": "multilineText"},
                {"name": "Seller", "type": "multilineText"},
            ]
        )
