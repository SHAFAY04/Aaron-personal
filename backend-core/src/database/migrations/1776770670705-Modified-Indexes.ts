import { MigrationInterface, QueryRunner } from "typeorm";

export class ModifiedIndexes1776770670705 implements MigrationInterface {
    name = 'ModifiedIndexes1776770670705'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_40f5ff97620b6f527ea4ec5a28"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_14f8f07e92fe105daffe67cfff"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_15b23487dbd29ac412f66cbfdc"
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_property_report_document_report_version_active" ON "property_report_document" ("property_report_id", "version")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_client_email_active" ON "client" ("email")
            WHERE "deleted_at" IS NULL
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_client_report_document_client_property_active" ON "client_report_document" ("client_id", "property_report_document_id")
            WHERE "deleted_at" IS NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."UQ_client_report_document_client_property_active"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."UQ_client_email_active"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."UQ_property_report_document_report_version_active"
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_15b23487dbd29ac412f66cbfdc" ON "client_report_document" (
                "client_id",
                "deleted_at",
                "property_report_document_id"
            )
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_14f8f07e92fe105daffe67cfff" ON "client" ("deleted_at", "email")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_40f5ff97620b6f527ea4ec5a28" ON "property_report_document" ("deleted_at", "property_report_id", "version")
        `);
    }

}
