import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedMediaModelAndAlsoAddedReportStatusFieldInPropertyReportModel1773395950826 implements MigrationInterface {
    name = 'AddedMediaModelAndAlsoAddedReportStatusFieldInPropertyReportModel1773395950826'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TYPE "public"."media_model_media_status_enum" AS ENUM(
                '10',
                '20',
                '30',
                '50',
                '60',
                '70',
                '100',
                '150',
                '200'
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."media_model_media_type_enum" AS ENUM(
                '0',
                '10',
                '20',
                '30',
                '40',
                '50',
                '51',
                '52',
                '53',
                '100'
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "media_model" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "file_path" character varying NOT NULL,
                "file_path_url" character varying,
                "thumbnail_file_path" character varying,
                "thumbnail_file_path_url" character varying,
                "media_status" "public"."media_model_media_status_enum" NOT NULL,
                "media_type" "public"."media_model_media_type_enum" NOT NULL DEFAULT '0',
                "meta" jsonb,
                "user_id" integer NOT NULL,
                CONSTRAINT "PK_6e566d8506960f859596f49c173" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."property_report_status_enum" AS ENUM('10', '20', '30', '40')
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report"
            ADD "status" "public"."property_report_status_enum" NOT NULL DEFAULT '40'
        `);
        await queryRunner.query(`
            ALTER TABLE "media_model"
            ADD CONSTRAINT "FK_dc8cfe83f8a4bccf3561c90b3dd" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "media_model" DROP CONSTRAINT "FK_dc8cfe83f8a4bccf3561c90b3dd"
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report" DROP COLUMN "status"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."property_report_status_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "media_model"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."media_model_media_type_enum"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."media_model_media_status_enum"
        `);
    }

}
