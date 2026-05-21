import { MigrationInterface, QueryRunner } from "typeorm";

export class AddedPropertyViewModel1774353690347 implements MigrationInterface {
    name = 'AddedPropertyViewModel1774353690347'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "property_view" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "property_id" integer NOT NULL,
                "data" jsonb NOT NULL,
                CONSTRAINT "PK_acba6e53c4101eff9b84b7d40bf" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "property_view"
            ADD CONSTRAINT "FK_5c808ad2ee2a53c76b9234d7bec" FOREIGN KEY ("property_id") REFERENCES "property"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "property_view" DROP CONSTRAINT "FK_5c808ad2ee2a53c76b9234d7bec"
        `);
        await queryRunner.query(`
            DROP TABLE "property_view"
        `);
    }

}
