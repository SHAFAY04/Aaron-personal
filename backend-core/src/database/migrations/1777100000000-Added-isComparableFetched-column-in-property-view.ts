import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddedIsComparableFetchedColumnInPropertyView1777100000000
  implements MigrationInterface
{
  name = 'AddedIsComparableFetchedColumnInPropertyView1777100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "property_view"
      ADD COLUMN "is_comparable_fetched" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "property_view"
      DROP COLUMN "is_comparable_fetched"
    `);
  }
}
