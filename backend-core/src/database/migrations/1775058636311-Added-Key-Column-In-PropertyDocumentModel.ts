import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedKeyColumnInPropertyDocumentModel1775058636311 implements MigrationInterface {
    name = 'AddedKeyColumnInPropertyDocumentModel1775058636311'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ADD "key" character varying
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."property_document_document_status_enum"
            RENAME TO "property_document_document_status_enum_old"
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."property_document_document_status_enum" AS ENUM('10', '15', '20')
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ALTER COLUMN "document_status" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ALTER COLUMN "document_status" TYPE "public"."property_document_document_status_enum" USING "document_status"::"text"::"public"."property_document_document_status_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ALTER COLUMN "document_status"
            SET DEFAULT '10'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."property_document_document_status_enum_old"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."property_document_document_status_enum_old" AS ENUM('10', '20')
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ALTER COLUMN "document_status" DROP DEFAULT
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ALTER COLUMN "document_status" TYPE "public"."property_document_document_status_enum_old" USING "document_status"::"text"::"public"."property_document_document_status_enum_old"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
            ALTER COLUMN "document_status"
            SET DEFAULT '10'
        `);
        await queryRunner.query(`
            DROP TYPE "public"."property_document_document_status_enum"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."property_document_document_status_enum_old"
            RENAME TO "property_document_document_status_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document" DROP COLUMN "key"
        `);
    }

}
