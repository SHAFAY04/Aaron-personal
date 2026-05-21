from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CreateEmbeddingsAndKagRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    preSignedUrl: str = Field(..., description="S3 presigned GET URL for the document")
    fileName: Optional[str] = Field(
        default=None,
        description="Original filename for metadata (optional)",
    )


PROPERTY_SCHEMA = {
    "entities": [
        "Property",
        "Amenity",
        "Location",
        "Developer",
        "PointOfInterest",
        "SaleProcess",
        "PaymentPlan",
    ],
    "attributes": {
        "Property": [
            "name",
            "reference_number",       # e.g. "01", "02"
            "area_kanal_marla",       # e.g. "64 Kanal, 18 Marla"
            "area_sq_yards",          # numeric
            "frontage_feet",          # numeric or string
            "total_units",
            "completion_date",
            "price_starting",
            "earnest_money_amount",   # e.g. "Rs 5 Million"
        ],
        "Location": [
            "city",
            "district",
            "address_site_name",      # full readable address
            "latitude",               # numeric
            "longitude",              # numeric
            "proximity_to_transport",
        ],
        "SaleProcess": [
            "eligibility",
            "bid_submission_address",
            "bid_deadline",
            "bid_documents_required",
            "earnest_money_refund_policy",
            "right_to_reject",
        ],
        "PaymentPlan": [
            "down_payment_percent",
            "down_payment_deadline_days",
            "installment_1_percent",
            "installment_1_deadline_months",
            "final_payment_percent",
            "final_payment_deadline_months",
            "early_payment_discount_percent",
            "early_payment_deadline_days",
            "transfer_condition",
        ],
    },
    "relationships": [
        ("Property", "located_in", "Location"),
        ("Property", "has_amenity", "Amenity"),
        ("Property", "developed_by", "Developer"),
        ("Property", "near_to", "PointOfInterest"),   # <<< FIXED: near_to is on Property, not Location
        ("Property", "governed_by", "SaleProcess"),   # links property to bidding rules
        ("Property", "has_payment_plan", "PaymentPlan"),
        ("SaleProcess", "governed_by", "PaymentPlan"),
    ],
}