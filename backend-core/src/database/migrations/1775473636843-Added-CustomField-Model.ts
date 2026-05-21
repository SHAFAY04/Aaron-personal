import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedCustomFieldModel1775473636843 implements MigrationInterface {
    name = 'AddedCustomFieldModel1775473636843'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."custom_field_section_enum" AS ENUM('10', '20', '30', '40', '50', '60', '70', '80')
        `);
        await queryRunner.query(`
            CREATE TABLE "custom_field" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "key_name" text NOT NULL,
                "section" "public"."custom_field_section_enum" NOT NULL,
                CONSTRAINT "UQ_132cef22ebb6e12ec37e60191f6" UNIQUE ("key_name", "section"),
                CONSTRAINT "PK_70c7eb2dfb5b81c051a6ba3ace8" PRIMARY KEY ("id")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "custom_field"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."custom_field_section_enum"
        `);
    }

}
