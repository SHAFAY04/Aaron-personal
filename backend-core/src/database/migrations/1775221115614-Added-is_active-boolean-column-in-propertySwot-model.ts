import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedIsActiveBooleanColumnInPropertySwotModel1775221115614 implements MigrationInterface {
    name = 'AddedIsActiveBooleanColumnInPropertySwotModel1775221115614'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_swot"
            ADD "is_active" boolean NOT NULL DEFAULT false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_swot" DROP COLUMN "is_active"
        `);
    }

}
