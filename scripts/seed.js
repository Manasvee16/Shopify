import { query } from './lib/db.js';
import { hashPassword } from './lib/auth.js';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('Seeding database with sample data...');

  try {
    // Create sample tenant
    const tenantId = uuidv4();
    const tenantEmail = 'demo@example.com';

    const existingTenant = await query(
      'SELECT id FROM tenants WHERE email = $1',
      [tenantEmail]
    );

    if (existingTenant.rows.length > 0) {
      console.log('Demo tenant already exists, skipping seed');
      process.exit(0);
    }

    await query(
      'INSERT INTO tenants (id, name, email) VALUES ($1, $2, $3)',
      [tenantId, 'Demo Store', tenantEmail]
    );

    // Create demo user
    const userId = uuidv4();
    const passwordHash = await hashPassword('demo123');

    await query(
      'INSERT INTO users (id, tenant_id, email, password_hash, is_admin) VALUES ($1, $2, $3, $4, $5)',
      [userId, tenantId, tenantEmail, passwordHash, true]
    );

    // Create sample customers
    for (let i = 1; i <= 5; i++) {
      await query(
        `INSERT INTO customers (id, tenant_id, shopify_customer_id, email, first_name, last_name, total_spent, orders_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          uuidv4(),
          tenantId,
          i,
          `customer${i}@example.com`,
          `Customer`,
          `${i}`,
          Math.random() * 5000,
          Math.floor(Math.random() * 20),
        ]
      );
    }

    console.log('Database seeding completed');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
