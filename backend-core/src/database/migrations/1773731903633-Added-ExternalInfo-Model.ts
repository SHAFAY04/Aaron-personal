import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedExternalInfoModel1773731903633 implements MigrationInterface {
    name = 'AddedExternalInfoModel1773731903633'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."external_info_source_type_enum" AS ENUM('10', '20')
        `);
        await queryRunner.query(`
            CREATE TABLE "external_info" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "data" jsonb,
                "source_type" "public"."external_info_source_type_enum" NOT NULL,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_4f458fff7da351fb3ef7ca01d74" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "external_info"
            ADD CONSTRAINT "FK_ae6fe211e6238882d143b5e74e6" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "external_info" DROP CONSTRAINT "FK_ae6fe211e6238882d143b5e74e6"
        `);
        await queryRunner.query(`
            DROP TABLE "external_info"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."external_info_source_type_enum"
        `);
    }

}
