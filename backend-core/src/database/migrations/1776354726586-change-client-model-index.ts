import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangeClientModelIndex1776354726586 implements MigrationInterface {
    name = 'ChangeClientModelIndex1776354726586'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_6436cc6b79593760b9ef921ef1"
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_14f8f07e92fe105daffe67cfff" ON "client" ("email", "deleted_at")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "public"."IDX_14f8f07e92fe105daffe67cfff"
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_6436cc6b79593760b9ef921ef1" ON "client" ("email")
        `);
    }

}
