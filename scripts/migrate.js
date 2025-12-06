import { initDatabase } from './lib/db-schema.js';

async function migrate() {
  console.log('Starting database migration...');
  try {
    await initDatabase();
    console.log('Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
