import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyReportModel1765875383316 implements MigrationInterface {
    name = 'AddedPropertyReportModel1765875383316'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "property_report" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "html_content" character varying,
                "version" integer NOT NULL,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_11505a180dc033cf675ddca9689" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "property"
            ADD "nearby_landmarks" character varying
        `);
        await queryRunner.query(`
            ALTER TABLE "property_report"
            ADD CONSTRAINT "FK_301a038251a6520d5e2da8aa454" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_report" DROP CONSTRAINT "FK_301a038251a6520d5e2da8aa454"
        `);
        await queryRunner.query(`
            ALTER TABLE "property" DROP COLUMN "nearby_landmarks"
        `);
        await queryRunner.query(`
            DROP TABLE "property_report"
        `);
    }

}
