import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedParcelBoundaryModel1764759187905 implements MigrationInterface {
    name = 'AddedParcelBoundaryModel1764759187905'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "parcel_boundary" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "parcel_apn" character varying NOT NULL,
                "center" jsonb,
                "parcel_area_sq_ft" character varying,
                "geometry" jsonb,
                "raw_data" jsonb NOT NULL,
                "property_id" integer NOT NULL,
                CONSTRAINT "PK_4a2ab2aa180b2b9086996f7e688" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "parcel_boundary"
            ADD CONSTRAINT "FK_5a03c4b5334e987879eaba3f4b6" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "parcel_boundary" DROP CONSTRAINT "FK_5a03c4b5334e987879eaba3f4b6"
        `);
        await queryRunner.query(`
            DROP TABLE "parcel_boundary"
        `);
    }

}
