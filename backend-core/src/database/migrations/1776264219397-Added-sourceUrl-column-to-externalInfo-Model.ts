import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedSourceUrlColumnToExternalInfoModel1776264219397 implements MigrationInterface {
    name = 'AddedSourceUrlColumnToExternalInfoModel1776264219397'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "external_info"
            ADD "source_url" character varying
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "external_info" DROP COLUMN "source_url"
        `);
    }

}
