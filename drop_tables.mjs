import pg from 'pg';
const pool = new pg.Pool({ 
  connectionString: "postgresql://postgres:cTsVij3oRR0DOvRL71dkzPRD@recversedatabase-grim-ledge-pooler.sage.cloud.layerbase.dev:5432/recversedatabase?sslmode=require", 
  ssl: { rejectUnauthorized: false } 
});
// Drop all tables
const tables = ['accounts', 'platform_links', 'refresh_tokens', 'email_codes', 'rooms', 'subrooms', 'subroom_saves', 'chat_messages', 'presence', 'balances', 'inventory', 'purchases', 'server_maintenance', 'audit_logs', 'matchmaking_queue', 'photon_games', 'migrations'];
for (const table of tables) {
  await pool.query('DROP TABLE IF EXISTS ' + table + ' CASCADE');
  console.log('Dropped ' + table);
}
await pool.end();
console.log('Done');