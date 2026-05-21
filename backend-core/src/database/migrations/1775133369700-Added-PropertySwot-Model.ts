import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertySwotModel1775133369700 implements MigrationInterface {
    name = 'AddedPropertySwotModel1775133369700'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "property_swot" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "property_id" integer NOT NULL,
                "strengths" text array NOT NULL DEFAULT '{}',
                "weaknesses" text array NOT NULL DEFAULT '{}',
                "opportunities" text array NOT NULL DEFAULT '{}',
                "threats" text array NOT NULL DEFAULT '{}',
                "instructions" text,
                "is_custom" boolean NOT NULL DEFAULT false,
                CONSTRAINT "PK_b3ce22df90ae7285d2f8b871772" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "property_swot"
            ADD CONSTRAINT "FK_a1efee5bda53e9d9747990821a7" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_swot" DROP CONSTRAINT "FK_a1efee5bda53e9d9747990821a7"
        `);
        await queryRunner.query(`
            DROP TABLE "property_swot"
        `);
    }

}
