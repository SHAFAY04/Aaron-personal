import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyTypeColumnInPropertyViewModel1776089554658 implements MigrationInterface {
    name = 'AddedPropertyTypeColumnInPropertyViewModel1776089554658'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_view"
            ADD "property_type" character varying
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_view" DROP COLUMN "property_type"
        `);
    }

}
