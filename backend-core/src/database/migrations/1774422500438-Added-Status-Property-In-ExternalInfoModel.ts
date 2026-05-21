import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedStatusPropertyInExternalInfoModel1774422500438 implements MigrationInterface {
    name = 'AddedStatusPropertyInExternalInfoModel1774422500438'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."external_info_status_enum" AS ENUM('10', '20', '30', '40')
        `);
        await queryRunner.query(`
            ALTER TABLE "external_info"
            ADD "status" "public"."external_info_status_enum" NOT NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "external_info" DROP COLUMN "status"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."external_info_status_enum"
        `);
    }

}
