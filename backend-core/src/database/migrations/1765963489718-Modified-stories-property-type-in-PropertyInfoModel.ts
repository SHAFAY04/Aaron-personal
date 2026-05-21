import { MigrationInterface, QueryRunner } from "typeorm";

export class ModifiedStoriesPropertyTypeInPropertyInfoModel1765963489718 implements MigrationInterface {
    name = 'ModifiedStoriesPropertyTypeInPropertyInfoModel1765963489718'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_info"
            ALTER COLUMN "stories" DROP NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "property_info"
            ALTER COLUMN "stories" DROP DEFAULT
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_info"
            ALTER COLUMN "stories"
            SET DEFAULT '1'
        `);
        await queryRunner.query(`
            ALTER TABLE "property_info"
            ALTER COLUMN "stories"
            SET NOT NULL
        `);
    }

}
