// Copies the SQLite database to a timestamped file under server/backups/.
// Run manually (npm run db:backup) or schedule via cron/Task Scheduler for safety.
const fs = require("fs");
const path = require("path");

const dbPath = path.join(__dirname, "..", "prisma", "dev.db");
const backupDir = path.join(__dirname, "..", "backups");

if (!fs.existsSync(dbPath)) {
  console.error(`No database found at ${dbPath}. Nothing to back up.`);
  process.exit(1);
}

fs.mkdirSync(backupDir, { recursive: true });

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupPath = path.join(backupDir, `dev-${timestamp}.db`);

fs.copyFileSync(dbPath, backupPath);
console.log(`Backed up database to ${backupPath}`);
