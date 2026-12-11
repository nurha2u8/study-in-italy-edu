import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const serverWranglerPath = path.join(rootDir, '.output', 'server', 'wrangler.json');
const deployConfigDir = path.join(rootDir, '.wrangler', 'deploy');
const deployConfigFile = path.join(deployConfigDir, 'config.json');

// 1. Ensure .output/server/wrangler.json has correct config
if (fs.existsSync(serverWranglerPath)) {
  const content = JSON.parse(fs.readFileSync(serverWranglerPath, 'utf8'));

  // Use current UTC date in YYYY-MM-DD
  const nowUtc = new Date().toISOString().slice(0, 10);
  content.compatibility_date = nowUtc;
  content.name = 'study-in-italy-edu';
  content.triggers = {
    // */15: CEnT-S seat sync. 0 */6: university deadlines sync into D1.
    crons: ['*/15 * * * *', '0 */6 * * *']
  };
  content.d1_databases = [
    {
      binding: 'DB',
      database_name: 'whatsapp-bot-db',
      database_id: 'ccc0016a-b04b-4de5-a5b5-6866d690454b'
    }
  ];
  // WACRM is the owner's Render Docker service, not a proven Worker binding.
  // Preserve unrelated bindings; notification transport uses server-side HTTPS.
  content.services = (content.services ?? []).filter(({ binding }) => binding !== 'WACRM');

  fs.writeFileSync(serverWranglerPath, JSON.stringify(content, null, 2) + '\n', 'utf8');
  console.log(`✓ Configured .output/server/wrangler.json with name: 'study-in-italy-edu', compatibility_date: ${nowUtc}, and crons: ["*/15 * * * *", "0 */6 * * *"]`);
} else {
  console.warn('⚠️ .output/server/wrangler.json not found yet.');
}

// 2. Ensure .wrangler/deploy/config.json points to .output/server/wrangler.json
// Note: Wrangler resolves configPath relative to .wrangler/deploy directory
if (!fs.existsSync(deployConfigDir)) {
  fs.mkdirSync(deployConfigDir, { recursive: true });
}
fs.writeFileSync(
  deployConfigFile,
  JSON.stringify({ configPath: '../../.output/server/wrangler.json' }, null, 2) + '\n',
  'utf8'
);
console.log('✓ Configured .wrangler/deploy/config.json with configPath: ../../.output/server/wrangler.json');
