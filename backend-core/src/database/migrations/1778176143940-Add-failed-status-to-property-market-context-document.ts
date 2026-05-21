import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFailedStatusToPropertyMarketContextDocument1778176143940 implements MigrationInterface {
  name = 'AddFailedStatusToPropertyMarketContextDocument1778176143940';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TYPE "public"."property_market_context_document_status_enum"
            RENAME TO "property_market_context_document_status_enum_old"
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."property_market_context_document_status_enum" AS ENUM('10', '15', '20', '30')
        `);
    await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ALTER COLUMN "status" DROP DEFAULT
        `);
    await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ALTER COLUMN "status" TYPE "public"."property_market_context_document_status_enum" USING "status"::"text"::"public"."property_market_context_document_status_enum"
        `);
    await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ALTER COLUMN "status"
            SET DEFAULT '10'
        `);
    await queryRunner.query(`
            DROP TYPE "public"."property_market_context_document_status_enum_old"
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TYPE "public"."property_market_context_document_status_enum_old" AS ENUM('10', '15', '20')
        `);
    await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ALTER COLUMN "status" DROP DEFAULT
        `);
    await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ALTER COLUMN "status" TYPE "public"."property_market_context_document_status_enum_old" USING "status"::"text"::"public"."property_market_context_document_status_enum_old"
        `);
    await queryRunner.query(`
            ALTER TABLE "property_market_context_document"
            ALTER COLUMN "status"
            SET DEFAULT '10'
        `);
    await queryRunner.query(`
            DROP TYPE "public"."property_market_context_document_status_enum"
        `);
    await queryRunner.query(`
            ALTER TYPE "public"."property_market_context_document_status_enum_old"
            RENAME TO "property_market_context_document_status_enum"
        `);
  }
}
