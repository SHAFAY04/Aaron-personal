import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedZoneomicsModel1776075890542 implements MigrationInterface {
    name = 'AddedZoneomicsModel1776075890542'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "zoneomics" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "address" character varying NOT NULL,
                "latitude" double precision NOT NULL,
                "longitude" double precision NOT NULL,
                "raw_data" jsonb NOT NULL,
                "data" jsonb NOT NULL,
                CONSTRAINT "PK_b6d772633a9eb3b8457deb9f99a" PRIMARY KEY ("id")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "zoneomics"
        `);
    }

}
