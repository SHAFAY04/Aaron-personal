import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyComparableModel1774366601985 implements MigrationInterface {
    name = 'AddedPropertyComparableModel1774366601985'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "property_comparable" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "property_id" integer NOT NULL,
                "comparable_id" integer NOT NULL,
                "is_active" boolean NOT NULL DEFAULT true,
                CONSTRAINT "PK_0c9a217c5f3398f0a0833442a22" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "property_comparable"
            ADD CONSTRAINT "FK_14b6e775bbf30b4b1e3f34f4903" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_comparable" DROP CONSTRAINT "FK_14b6e775bbf30b4b1e3f34f4903"
        `);
        await queryRunner.query(`
            DROP TABLE "property_comparable"
        `);
    }

}
