import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedHasConflictsColumnInPropertyViewModel1776155799681 implements MigrationInterface {
    name = 'AddedHasConflictsColumnInPropertyViewModel1776155799681'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_view"
            ADD "has_conflicts" boolean NOT NULL DEFAULT false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_view" DROP COLUMN "has_conflicts"
        `);
    }

}
