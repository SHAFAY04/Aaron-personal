import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyMarketContextDocumentModel1776784338952 implements MigrationInterface {
    name = 'AddedPropertyMarketContextDocumentModel1776784338952'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."property_market_context_document_status_enum" AS ENUM('10', '15', '20')
        `);
        await queryRunner.query(`
            CREATE TABLE "property_market_context_document" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "status" "public"."property_market_context_document_status_enum" NOT NULL DEFAULT '10',
                "key" character varying,
                "media_id" integer NOT NULL,
                "property_id" integer,
                CONSTRAINT "REL_4e2c218c3a0ca2818f65c89fe7" UNIQUE ("media_id"),
                CONSTRAINT "PK_0430454fb4943b4c1bfb2a330d0" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ADD CONSTRAINT "FK_8a60057f2d5907f96e4c05720f2" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ADD CONSTRAINT "FK_4e2c218c3a0ca2818f65c89fe71" FOREIGN KEY ("media_id") REFERENCES "media_model"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_market_context_document" DROP CONSTRAINT "FK_4e2c218c3a0ca2818f65c89fe71"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_market_context_document" DROP CONSTRAINT "FK_8a60057f2d5907f96e4c05720f2"
        `);
        await queryRunner.query(`
            DROP TABLE "property_market_context_document"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."property_market_context_document_status_enum"
        `);
    }

}
