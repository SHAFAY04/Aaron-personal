import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedSummaryColumnInPropertySwotModel1775229155772 implements MigrationInterface {
    name = 'AddedSummaryColumnInPropertySwotModel1775229155772'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_swot"
            ADD "summary" text
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_swot" DROP COLUMN "summary"
        `);
    }

}
