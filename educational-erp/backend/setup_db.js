const pg = require('pg');
const fs = require('fs');
const path = require('path');

const dbConfig = {
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '12345',
};

async function setup() {
  // 1. Connect to the default 'postgres' database to create the new database
  const client = new pg.Client({ ...dbConfig, database: 'postgres' });
  await client.connect();

  console.log('Connected to default postgres database.');

  // Check if database exists
  const res = await client.query("SELECT datname FROM pg_database WHERE datname = 'educational_erp'");
  if (res.rows.length === 0) {
    console.log("Database 'educational_erp' does not exist. Creating it...");
    await client.query("CREATE DATABASE educational_erp");
    console.log("Database 'educational_erp' created successfully.");
  } else {
    console.log("Database 'educational_erp' already exists.");
  }
  await client.end();

  // 2. Connect to the new 'educational_erp' database
  const erpClient = new pg.Client({ ...dbConfig, database: 'educational_erp' });
  await erpClient.connect();
  console.log("Connected to 'educational_erp' database.");

  // 3. Read and execute the schema.sql file
  const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  console.log('Executing schema.sql queries...');
  // Note: we can run the whole file at once because pg Client.query supports running multiple statements
  await erpClient.query(schemaSql);
  console.log('Database schema and seed data loaded successfully!');

  await erpClient.end();
}

setup().catch((err) => {
  console.error('Error setting up the database:', err);
  process.exit(1);
});
