import { MigrationInterface, QueryRunner } from "typeorm";

export class ModifiedRealEstatePropertyIdTypeInPropertyAndTaxInfoModels1765960972980 implements MigrationInterface {
    name = 'ModifiedRealEstatePropertyIdTypeInPropertyAndTaxInfoModels1765960972980'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property" DROP COLUMN "real_estate_property_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "property"
            ADD "real_estate_property_id" bigint NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "tax_info" DROP COLUMN "real_estate_property_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "tax_info"
            ADD "real_estate_property_id" bigint NOT NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "tax_info" DROP COLUMN "real_estate_property_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "tax_info"
            ADD "real_estate_property_id" integer NOT NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "property" DROP COLUMN "real_estate_property_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "property"
            ADD "real_estate_property_id" integer NOT NULL
        `);
    }

}
