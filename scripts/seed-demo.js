require("dotenv").config({ quiet: true });
const fs = require("node:fs");
const path = require("node:path");
const { openLocalDemoDatabase, demoDatabasePath } = require("../demo-workspace");

async function main() {
    let db = openLocalDemoDatabase();
    if (process.argv.includes("--reset")) {
        const backupDir = path.join(__dirname, "..", ".db-backups");
        fs.mkdirSync(backupDir, { recursive: true });
        const backup = path.join(backupDir, "before-demo-reset-" + Date.now() + ".db");
        await db.backup(backup);
        db.transaction(() => {
            db.exec("DELETE FROM conversations; DELETE FROM users; DELETE FROM upload_objects; DELETE FROM auth_challenges; DELETE FROM sqlite_sequence; DROP TABLE demo_workspace;");
        }).immediate();
        db.close();
        db = openLocalDemoDatabase();
        console.log("Previous demo workspace backed up to " + backup);
    }
    for (const table of ["users", "posts", "notifications", "messages", "events", "clubs", "marketplace_listings", "campus_files", "student_reviews"]) {
        console.log(table + ": " + db.prepare("SELECT count(*) AS n FROM " + table).get().n);
    }
    db.close();
    console.log("Demo workspace ready: " + demoDatabasePath());
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
