import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedRawDataPropertyInExternalInfoModel1774456121978 implements MigrationInterface {
    name = 'AddedRawDataPropertyInExternalInfoModel1774456121978'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "external_info"
            ADD "raw_data" jsonb
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "external_info" DROP COLUMN "raw_data"
        `);
    }

}
