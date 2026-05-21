import { AppEnv } from 'src/helpers/env.helper';
import { DataSourceOptions } from 'typeorm';

const SSL_CONFIG: any = {};
export const DATABASE_CONFIG: DataSourceOptions = {
  // export const DATABASE_CONFIG: any = {
  type: AppEnv('DB_TYPE', 'postgres'),
  host: AppEnv('DB_HOST', 'localhost'),
  port: +AppEnv('DB_PORT', 5432),
  username: AppEnv('DB_USER', 'postgres'),
  password: AppEnv('DB_PASS', '123'),
  database: AppEnv('DB_NAME', 'DB_NAME'),
  synchronize: false,
  entities: ['dist/**/*.entity.{js,ts}'],
  migrations: ['dist/database/migrations/*.js'],
  // ssl: true,
  ssl: false,
  // ssl: {
  //   ca: AppEnv('DB_SSL', 'DB_SSL'),
  // },
  // sslValidateCertificate: false,

  logging: true,
  // logging: 'all',
  // logger: Logger.GetQueryLogger(),
  // bigNumberStrings: false,
};
