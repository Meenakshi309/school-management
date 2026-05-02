const mysql = require('mysql2/promise');
require('dotenv').config();

async function setupDatabase() {
  // Connect without DB first to create it if it doesn't exist
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  });

  const dbName = process.env.DB_NAME || 'school_management';

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  console.log(`✅ Database '${dbName}' ensured.`);

  await connection.query(`USE \`${dbName}\``);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS schools (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      address VARCHAR(500) NOT NULL,
      latitude FLOAT NOT NULL,
      longitude FLOAT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log(`✅ Table 'schools' ensured.`);

  await connection.end();
  console.log('✅ Database setup complete!');
}

setupDatabase().catch((err) => {
  console.error('❌ Database setup failed:', err.message);
  process.exit(1);
});