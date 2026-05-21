import { DataSource, DataSourceOptions } from 'typeorm';
import { DATABASE_CONFIG } from './database.config';

export const DATA_SOURCE_OPTIONS: DataSourceOptions = {
  ...DATABASE_CONFIG,
};

const DATA_SOURCE = new DataSource(DATA_SOURCE_OPTIONS);
export default DATA_SOURCE;
