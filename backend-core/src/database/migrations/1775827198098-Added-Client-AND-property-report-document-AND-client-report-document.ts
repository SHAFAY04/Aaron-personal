import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedClientANDPropertyReportDocumentANDClientReportDocument1775827198098 implements MigrationInterface {
    name = 'AddedClientANDPropertyReportDocumentANDClientReportDocument1775827198098'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "property_report_document" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "property_report_id" integer NOT NULL,
                "media_id" integer NOT NULL,
                "version" integer NOT NULL,
                "property_address_snapshot" character varying(2000) NOT NULL,
                "report_type_snapshot" character varying(64) NOT NULL,
                "report_title_snapshot" character varying(500) NOT NULL,
                CONSTRAINT "REL_102bc2c790787cc4797e05dc2e" UNIQUE ("media_id"),
                CONSTRAINT "PK_95d70d45898ebb16c7dd003c92e" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_ee81817b274c27e562e18ef231" ON "property_report_document" ("property_report_id", "version")
        `);
        await queryRunner.query(`
            CREATE TABLE "client" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "email" character varying(320) NOT NULL,
                "name" character varying(500) NOT NULL,
                CONSTRAINT "PK_96da49381769303a6515a8785c7" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_6436cc6b79593760b9ef921ef1" ON "client" ("email")
        `);
        await queryRunner.query(`
            CREATE TABLE "client_report_document" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "client_id" integer NOT NULL,
                "property_report_document_id" integer NOT NULL,
                "sent_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "report_display_name" character varying(2000),
                CONSTRAINT "PK_05ed94d5714ae35bb1a490a3bc4" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_359c35d10039864794ea5b0389" ON "client_report_document" ("client_id", "property_report_document_id")
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report_document"
            ADD CONSTRAINT "FK_296d236df39ef58c31764e546ed" FOREIGN KEY ("property_report_id") REFERENCES "property_report"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report_document"
            ADD CONSTRAINT "FK_102bc2c790787cc4797e05dc2eb" FOREIGN KEY ("media_id") REFERENCES "media_model"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "client_report_document"
            ADD CONSTRAINT "FK_dda13fe0aecf40b0f88cddab963" FOREIGN KEY ("client_id") REFERENCES "client"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "client_report_document"
            ADD CONSTRAINT "FK_953b9c3aeda9eee1fb0c992df6c" FOREIGN KEY ("property_report_document_id") REFERENCES "property_report_document"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "client_report_document" DROP CONSTRAINT "FK_953b9c3aeda9eee1fb0c992df6c"
        `);
        await queryRunner.query(`
            ALTER TABLE "client_report_document" DROP CONSTRAINT "FK_dda13fe0aecf40b0f88cddab963"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report_document" DROP CONSTRAINT "FK_102bc2c790787cc4797e05dc2eb"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report_document" DROP CONSTRAINT "FK_296d236df39ef58c31764e546ed"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_359c35d10039864794ea5b0389"
        `);
        await queryRunner.query(`
            DROP TABLE "client_report_document"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_6436cc6b79593760b9ef921ef1"
        `);
        await queryRunner.query(`
            DROP TABLE "client"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_ee81817b274c27e562e18ef231"
        `);
        await queryRunner.query(`
            DROP TABLE "property_report_document"
        `);
    }

}
