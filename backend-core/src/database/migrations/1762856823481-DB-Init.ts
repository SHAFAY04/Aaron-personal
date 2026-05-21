import { MigrationInterface, QueryRunner } from "typeorm";

export class DBInit1762856823481 implements MigrationInterface {
    name = 'DBInit1762856823481'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "user_device" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "access_token" character varying NOT NULL,
                "access_token_expiry" TIMESTAMP WITH TIME ZONE NOT NULL,
                "refresh_token" character varying NOT NULL,
                "refresh_token_expiry" TIMESTAMP WITH TIME ZONE NOT NULL,
                "device_code" character varying,
                "fcm_token" character varying,
                "user_id" integer NOT NULL,
                CONSTRAINT "PK_0232591a0b48e1eb92f3ec5d0d1" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TYPE "public"."user_role_type_enum" AS ENUM(
                'Admin',
                'Maintenance_Supervisor',
                'Maintenance_Team_Member',
                'Customer',
                'Guest'
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "user_role" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "type" "public"."user_role_type_enum" NOT NULL DEFAULT 'Customer',
                "user_id" integer NOT NULL,
                CONSTRAINT "PK_fb2e442d14add3cefbdf33c4561" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "user" (
                "id" SERIAL NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "fullname" character varying NOT NULL,
                "email" character varying NOT NULL,
                "password" character varying NOT NULL,
                "is_active" boolean NOT NULL DEFAULT true,
                "last_active" TIMESTAMP WITH TIME ZONE,
                "is_email_verified" character varying NOT NULL DEFAULT false,
                "email_verification_otp" character varying,
                "email_verification_otp_expiry" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_cace4a159ff9f2512dd42373760" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "user_device"
            ADD CONSTRAINT "FK_4875276d131a82b6792e73b9b1a" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "user_role"
            ADD CONSTRAINT "FK_d0e5815877f7395a198a4cb0a46" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "user_role" DROP CONSTRAINT "FK_d0e5815877f7395a198a4cb0a46"
        `);
        await queryRunner.query(`
            ALTER TABLE "user_device" DROP CONSTRAINT "FK_4875276d131a82b6792e73b9b1a"
        `);
        await queryRunner.query(`
            DROP TABLE "user"
        `);
        await queryRunner.query(`
            DROP TABLE "user_role"
        `);
        await queryRunner.query(`
            DROP TYPE "public"."user_role_type_enum"
        `);
        await queryRunner.query(`
            DROP TABLE "user_device"
        `);
    }

}
