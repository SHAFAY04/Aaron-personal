import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyDocumentModel1774945164094 implements MigrationInterface {
    name = 'AddedPropertyDocumentModel1774945164094'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."property_document_document_status_enum" AS ENUM('10', '20')
        `);
        await queryRunner.query(`
            CREATE TABLE "property_document" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "document_status" "public"."property_document_document_status_enum" NOT NULL DEFAULT '10',
                "media_id" integer NOT NULL,
                "property_id" integer NOT NULL,
                CONSTRAINT "REL_b0640897012cfc5ab62bd1975c" UNIQUE ("media_id"),
                CONSTRAINT "PK_33e70b774ab93a00e822f95db80" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ADD CONSTRAINT "FK_6025dc215a6c3ae54fb4550af52" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ADD CONSTRAINT "FK_b0640897012cfc5ab62bd1975c1" FOREIGN KEY ("media_id") REFERENCES "media_model"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_document" DROP CONSTRAINT "FK_b0640897012cfc5ab62bd1975c1"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document" DROP CONSTRAINT "FK_6025dc215a6c3ae54fb4550af52"
        `);
        await queryRunner.query(`
            DROP TABLE "property_document"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."property_document_document_status_enum"
        `);
    }

}
