import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedIsCustomPropertyInPropertyReportModel1765970444197 implements MigrationInterface {
    name = 'AddedIsCustomPropertyInPropertyReportModel1765970444197'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_report"
            ADD "is_custom" boolean NOT NULL DEFAULT false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_report" DROP COLUMN "is_custom"
        `);
    }

}
