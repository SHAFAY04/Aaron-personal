import { MigrationInterface, QueryRunner } from "typeorm";

export class ModifiedDocumentStatusColumnNameToStatus1775211841186 implements MigrationInterface {
    name = 'ModifiedDocumentStatusColumnNameToStatus1775211841186'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_document"
                RENAME COLUMN "document_status" TO "status"
        `);
        await queryRunner.query(`
            ALTER TYPE "public"."property_document_document_status_enum"
            RENAME TO "property_document_status_enum"
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TYPE "public"."property_document_status_enum"
            RENAME TO "property_document_document_status_enum"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_document"
                RENAME COLUMN "status" TO "document_status"
        `);
    }

}
