import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyAndItsRelatedModels1764691934455 implements MigrationInterface {
    name = 'AddedPropertyAndItsRelatedModels1764691934455'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "demographic" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "fmr_efficiency" character varying,
                "fmr_four_bedroom" character varying,
                "fmr_one_bedroom" character varying,
                "fmr_three_bedroom" character varying,
                "fmr_two_bedroom" character varying,
                "fmr_year" character varying,
                "hud_area_code" character varying,
                "hud_area_name" character varying,
                "median_income" character varying,
                "suggested_rent" character varying,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_c17df9e8056483bdd1a0c356ced" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "last_sale" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "book" character varying,
                "page" character varying,
                "document_number" character varying,
                "arms_length" boolean NOT NULL DEFAULT false,
                "buyer_names" character varying,
                "document_type" character varying,
                "document_type_code" character varying,
                "down_payment" double precision,
                "ltv" double precision,
                "owner_individual" boolean NOT NULL DEFAULT false,
                "prior_owner_individual" boolean,
                "prior_owner_months_owned" integer,
                "purchase_method" character varying,
                "recording_date" character varying,
                "sale_amount" double precision,
                "sale_date" TIMESTAMP WITH TIME ZONE,
                "seller_names" character varying,
                "seq_no" integer,
                "transaction_type" character varying,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_16ca2db77c83658caf4424af97f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "linked_property_info" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "ids" jsonb NOT NULL DEFAULT '[]',
                "purchased_last_12_mos" integer NOT NULL DEFAULT '0',
                "purchased_last_6_mos" integer NOT NULL DEFAULT '0',
                "total_equity" character varying,
                "total_mortgage_balance" character varying,
                "total_owned" character varying,
                "total_value" character varying,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_5c24bdf9025844a87543c7b6020" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "lot_info" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "apn" character varying,
                "apn_unformatted" character varying,
                "census_block" character varying,
                "census_block_group" character varying,
                "census_tract" character varying,
                "land_use" character varying,
                "legal_description" character varying,
                "legal_section" character varying,
                "lot_acres" character varying,
                "lot_number" character varying,
                "lot_square_feet" integer,
                "lot_depth_feet" double precision,
                "lot_width_feet" double precision,
                "property_class" character varying,
                "property_use" character varying,
                "subdivision" character varying,
                "zoning" character varying,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_bb859b697e9b50efb42e43bb6d6" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "property_info" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "air_conditioning_available" boolean NOT NULL DEFAULT false,
                "air_conditioning_type" character varying,
                "attic" boolean NOT NULL DEFAULT false,
                "basement_finished_percent" double precision,
                "basement_square_feet" integer NOT NULL DEFAULT '0',
                "basement_square_feet_finished" integer NOT NULL DEFAULT '0',
                "basement_square_feet_unfinished" integer NOT NULL DEFAULT '0',
                "basement_type" character varying,
                "bathrooms" integer,
                "bedrooms" integer,
                "breezeway" boolean NOT NULL DEFAULT false,
                "building_condition" character varying,
                "building_square_feet" integer NOT NULL DEFAULT '0',
                "buildings_count" integer NOT NULL DEFAULT '0',
                "carport" boolean NOT NULL DEFAULT false,
                "construction" character varying,
                "deck" boolean NOT NULL DEFAULT false,
                "deck_area" integer NOT NULL DEFAULT '0',
                "feature_balcony" boolean NOT NULL DEFAULT false,
                "fireplace" boolean NOT NULL DEFAULT false,
                "fireplaces" integer,
                "garage_square_feet" integer NOT NULL DEFAULT '0',
                "garage_type" character varying,
                "heating_fuel_type" character varying,
                "heating_type" character varying,
                "hoa" character varying,
                "interior_structure" character varying,
                "latitude" double precision,
                "living_square_feet" integer NOT NULL DEFAULT '0',
                "longitude" double precision,
                "lot_square_feet" integer NOT NULL DEFAULT '0',
                "parcel_account_number" character varying,
                "parking_spaces" integer NOT NULL DEFAULT '0',
                "partial_bathrooms" integer NOT NULL DEFAULT '0',
                "patio" boolean NOT NULL DEFAULT false,
                "patio_area" character varying,
                "plumbing_fixtures_count" integer NOT NULL DEFAULT '0',
                "pool" boolean NOT NULL DEFAULT false,
                "pool_area" integer NOT NULL DEFAULT '0',
                "porch_area" character varying,
                "porch_type" character varying,
                "price_per_square_foot" double precision NOT NULL DEFAULT '0',
                "property_use" character varying,
                "property_use_code" integer,
                "roof_construction" character varying,
                "roof_material" character varying,
                "rooms_count" integer NOT NULL DEFAULT '0',
                "rv_parking" boolean NOT NULL DEFAULT false,
                "safety_fire_sprinklers" boolean NOT NULL DEFAULT false,
                "stories" integer NOT NULL DEFAULT '1',
                "tax_exemption_homeowner_flag" boolean NOT NULL DEFAULT false,
                "units_count" integer NOT NULL DEFAULT '0',
                "utilities_sewage_usage" character varying,
                "utilities_water_source" character varying,
                "year_built" integer,
                "property_id" integer NOT NULL,
                "address_id" integer,
                CONSTRAINT "PK_30af90d4032e91e04fdafc5645c" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "address" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "address" character varying,
                "address_format" character varying,
                "carrier_route" character varying,
                "city" character varying,
                "county" character varying,
                "congressional_district" character varying,
                "fips" character varying,
                "house" character varying,
                "jurisdiction" character varying,
                "label" character varying,
                "pre_direction" character varying,
                "state" character varying,
                "street" character varying,
                "street_type" character varying,
                "unit" character varying,
                "unit_type" character varying,
                "zip" character varying,
                "zip4" character varying,
                CONSTRAINT "PK_d92de1f82754668b5f5f5dd4fd5" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "owner_info" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "absentee_owner" boolean NOT NULL DEFAULT false,
                "company_name" character varying,
                "corporate_owned" boolean NOT NULL DEFAULT false,
                "equity" double precision,
                "in_state_absentee_owner" boolean NOT NULL DEFAULT false,
                "out_of_state_absentee_owner" boolean NOT NULL DEFAULT false,
                "owner1_first_name" character varying,
                "owner1_full_name" character varying,
                "owner1_last_name" character varying,
                "owner1_type" character varying,
                "owner2_first_name" character varying,
                "owner2_full_name" character varying,
                "owner2_last_name" character varying,
                "owner2_type" character varying,
                "owner_occupied" boolean NOT NULL DEFAULT false,
                "ownership_length" integer,
                "property_id" integer NOT NULL,
                "mail_address_id" integer,
                CONSTRAINT "PK_7d27f652a08ed3aef2a366d1b4b" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "sale_history" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "book" character varying,
                "page" character varying,
                "document_number" character varying,
                "arms_length" boolean NOT NULL DEFAULT false,
                "buyer_names" character varying,
                "document_type" character varying,
                "document_type_code" character varying,
                "down_payment" double precision,
                "ltv" double precision,
                "owner_individual" boolean NOT NULL DEFAULT false,
                "purchase_method" character varying,
                "recording_date" TIMESTAMP WITH TIME ZONE,
                "sale_amount" double precision,
                "sale_date" TIMESTAMP WITH TIME ZONE,
                "seller_names" character varying,
                "seq_no" integer,
                "transaction_type" character varying,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_196a95c493aa951c3d687b6625c" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "property" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "real_estate_property_id" integer NOT NULL,
                "mfh_2_to_4" boolean NOT NULL DEFAULT false,
                "mfh_5_plus" boolean NOT NULL DEFAULT false,
                "absentee_owner" boolean NOT NULL DEFAULT false,
                "adjustable_rate" character varying,
                "assumable" boolean,
                "auction" boolean NOT NULL DEFAULT false,
                "equity" double precision,
                "bank_owned" boolean,
                "cash_buyer" boolean NOT NULL DEFAULT false,
                "cash_sale" boolean NOT NULL DEFAULT false,
                "corporate_owned" boolean NOT NULL DEFAULT false,
                "death" boolean NOT NULL DEFAULT false,
                "death_transfer" boolean NOT NULL DEFAULT false,
                "deed_in_lieu" boolean NOT NULL DEFAULT false,
                "equity_percent" double precision NOT NULL DEFAULT '0',
                "estimated_equity" double precision NOT NULL DEFAULT '0',
                "estimated_mortgage_balance" character varying NOT NULL DEFAULT '0',
                "estimated_mortgage_payment" character varying NOT NULL DEFAULT '0',
                "estimated_value" double precision NOT NULL DEFAULT '0',
                "flood_zone" boolean NOT NULL DEFAULT false,
                "flood_zone_description" character varying,
                "flood_zone_type" character varying,
                "free_clear" boolean NOT NULL DEFAULT false,
                "high_equity" boolean NOT NULL DEFAULT false,
                "in_state_absentee_owner" boolean NOT NULL DEFAULT false,
                "inherited" boolean NOT NULL DEFAULT false,
                "investor_buyer" boolean NOT NULL DEFAULT false,
                "judgment" boolean NOT NULL DEFAULT false,
                "last_sale_date" character varying,
                "last_sale_price" character varying,
                "last_update_date" TIMESTAMP WITH TIME ZONE,
                "lien" boolean NOT NULL DEFAULT false,
                "loan_type_code_first" character varying,
                "loan_type_code_second" character varying,
                "loan_type_code_third" character varying,
                "maturity_date_first" character varying,
                "mls_active" boolean NOT NULL DEFAULT false,
                "mls_cancelled" boolean NOT NULL DEFAULT false,
                "mls_days_on_market" integer,
                "mls_failed" boolean NOT NULL DEFAULT false,
                "mls_failed_date" character varying,
                "mls_has_photos" boolean NOT NULL DEFAULT false,
                "mls_last_sale_date" character varying,
                "mls_last_status_date" character varying,
                "mls_listing_date" character varying,
                "mls_listing_price" double precision,
                "mls_listing_price_per_square_foot" double precision,
                "mls_pending" boolean NOT NULL DEFAULT false,
                "mls_sold" boolean NOT NULL DEFAULT false,
                "mls_sold_price" double precision,
                "mls_status" character varying,
                "mls_total_updates" integer,
                "mls_type" character varying,
                "mobile_home" boolean NOT NULL DEFAULT false,
                "notice_type" character varying,
                "open_mortgage_balance" double precision NOT NULL DEFAULT '0',
                "out_of_state_absentee_owner" boolean NOT NULL DEFAULT false,
                "owner_occupied" boolean NOT NULL DEFAULT false,
                "pre_foreclosure" boolean NOT NULL DEFAULT false,
                "private_lender" boolean,
                "property_type" character varying NOT NULL,
                "quit_claim" boolean NOT NULL DEFAULT false,
                "reapi_loaded_at" character varying,
                "sheriffs_deed" boolean NOT NULL DEFAULT false,
                "spousal_death" boolean NOT NULL DEFAULT false,
                "tax_lien" boolean NOT NULL DEFAULT false,
                "trustee_sale" boolean NOT NULL DEFAULT false,
                "vacant" boolean NOT NULL DEFAULT false,
                "warranty_deed" boolean NOT NULL DEFAULT false,
                "auction_info" jsonb NOT NULL DEFAULT '{}',
                "current_mortgages" jsonb NOT NULL DEFAULT '[]',
                "foreclosure_info" jsonb NOT NULL DEFAULT '[]',
                "mls_history" jsonb NOT NULL DEFAULT '[]',
                "mls_keywords" jsonb NOT NULL DEFAULT '{}',
                "mortgage_history" jsonb NOT NULL DEFAULT '[]',
                "neighborhood" jsonb NOT NULL DEFAULT '{}',
                "schools" jsonb NOT NULL DEFAULT '[]',
                CONSTRAINT "PK_d80743e6191258a5003d5843b4f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "tax_info" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "assessed_improvement_value" double precision NOT NULL DEFAULT '0',
                "assessed_land_value" double precision NOT NULL DEFAULT '0',
                "assessed_value" double precision NOT NULL DEFAULT '0',
                "assessment_year" integer NOT NULL,
                "estimated_value" double precision,
                "market_improvement_value" double precision NOT NULL DEFAULT '0',
                "market_land_value" double precision NOT NULL DEFAULT '0',
                "market_value" double precision NOT NULL DEFAULT '0',
                "real_estate_property_id" integer NOT NULL,
                "tax_amount" character varying,
                "tax_delinquent_year" integer,
                "year" integer NOT NULL,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_1c8a42cfdb401a4a93b32129c35" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "demographic"
            ADD CONSTRAINT "FK_13fcc8ffd317ebd1c07da4fcb57" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "last_sale"
            ADD CONSTRAINT "FK_f04ddc395df11a8d2c95afc5a0c" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "linked_property_info"
            ADD CONSTRAINT "FK_56940ce8b886b650fd1c0644be7" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "lot_info"
            ADD CONSTRAINT "FK_99248e91df29fef516bb0ed9e6d" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "property_info"
            ADD CONSTRAINT "FK_1f89d8901ae48a056600876ba90" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "property_info"
            ADD CONSTRAINT "FK_52d51617eedc79b92fe3daca18b" FOREIGN KEY ("address_id") REFERENCES "address"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "owner_info"
            ADD CONSTRAINT "FK_eb208939e8146d681608326a642" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "owner_info"
            ADD CONSTRAINT "FK_4ad6017e115221afd7e9b057fc8" FOREIGN KEY ("mail_address_id") REFERENCES "address"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "sale_history"
            ADD CONSTRAINT "FK_b666b5c9171145a54687429f510" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tax_info"
            ADD CONSTRAINT "FK_8db5d0ac32f0fd44356fc742649" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tax_info" DROP CONSTRAINT "FK_8db5d0ac32f0fd44356fc742649"
        `);
        await queryRunner.query(`
            ALTER TABLE "sale_history" DROP CONSTRAINT "FK_b666b5c9171145a54687429f510"
        `);
        await queryRunner.query(`
            ALTER TABLE "owner_info" DROP CONSTRAINT "FK_4ad6017e115221afd7e9b057fc8"
        `);
        await queryRunner.query(`
            ALTER TABLE "owner_info" DROP CONSTRAINT "FK_eb208939e8146d681608326a642"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_info" DROP CONSTRAINT "FK_52d51617eedc79b92fe3daca18b"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_info" DROP CONSTRAINT "FK_1f89d8901ae48a056600876ba90"
        `);
        await queryRunner.query(`
            ALTER TABLE "lot_info" DROP CONSTRAINT "FK_99248e91df29fef516bb0ed9e6d"
        `);
        await queryRunner.query(`
            ALTER TABLE "linked_property_info" DROP CONSTRAINT "FK_56940ce8b886b650fd1c0644be7"
        `);
        await queryRunner.query(`
            ALTER TABLE "last_sale" DROP CONSTRAINT "FK_f04ddc395df11a8d2c95afc5a0c"
        `);
        await queryRunner.query(`
            ALTER TABLE "demographic" DROP CONSTRAINT "FK_13fcc8ffd317ebd1c07da4fcb57"
        `);
        await queryRunner.query(`
            DROP TABLE "tax_info"
        `);
        await queryRunner.query(`
            DROP TABLE "property"
        `);
        await queryRunner.query(`
            DROP TABLE "sale_history"
        `);
        await queryRunner.query(`
            DROP TABLE "owner_info"
        `);
        await queryRunner.query(`
            DROP TABLE "address"
        `);
        await queryRunner.query(`
            DROP TABLE "property_info"
        `);
        await queryRunner.query(`
            DROP TABLE "lot_info"
        `);
        await queryRunner.query(`
            DROP TABLE "linked_property_info"
        `);
        await queryRunner.query(`
            DROP TABLE "last_sale"
        `);
        await queryRunner.query(`
            DROP TABLE "demographic"
        `);
    }

}
