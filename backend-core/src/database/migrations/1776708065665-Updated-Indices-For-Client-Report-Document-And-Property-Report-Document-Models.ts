import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatedIndicesForClientReportDocumentAndPropertyReportDocumentModels1776708065665 implements MigrationInterface {
    name = 'UpdatedIndicesForClientReportDocumentAndPropertyReportDocumentModels1776708065665'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_ee81817b274c27e562e18ef231"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_359c35d10039864794ea5b0389"
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_40f5ff97620b6f527ea4ec5a28" ON "property_report_document" ("property_report_id", "version", "deleted_at")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_15b23487dbd29ac412f66cbfdc" ON "client_report_document" (
                "client_id",
                "property_report_document_id",
                "deleted_at"
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_15b23487dbd29ac412f66cbfdc"
        `);
        await queryRunner.query(`
            DROP INDEX "public"."IDX_40f5ff97620b6f527ea4ec5a28"
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_359c35d10039864794ea5b0389" ON "client_report_document" ("client_id", "property_report_document_id")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_ee81817b274c27e562e18ef231" ON "property_report_document" ("property_report_id", "version")
        `);
    }

}
