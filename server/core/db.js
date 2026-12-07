import { DatabaseSync } from 'node:sqlite';
export async function openDb() {
    let query, close, dialect;
    if (process.env.DATABASE_URL) {
        const { Pool } = await import('pg');
        const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 10000 });
        query = async (sql, args = []) => { let i = 0; const result = await pool.query(sql.replace(/\?/g, () => `$${++i}`), args); return { rows: result.rows, count: result.rowCount }; };
        close = () => pool.end();
        dialect = 'postgres';
    }
    else {
        if (process.env.NODE_ENV === 'production')
            throw Error('DATABASE_URL is required in production');
        const db = new DatabaseSync(process.env.SQLITE_PATH || 'nova.sqlite');
        db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
        query = async (sql, args = []) => { const stmt = db.prepare(sql); if (/^\s*(SELECT|WITH|PRAGMA)/i.test(sql) || /RETURNING\s/i.test(sql))
            return { rows: stmt.all(...args), count: 0 }; const r = stmt.run(...args); return { rows: [], count: Number(r.changes) }; };
        close = async () => db.close();
        dialect = 'sqlite';
    }
    const statements = [
        `CREATE TABLE IF NOT EXISTS nx2_users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,password TEXT NOT NULL,name TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_admins(owner TEXT PRIMARY KEY REFERENCES nx2_users(id) ON DELETE CASCADE)`,
        `CREATE TABLE IF NOT EXISTS nx2_sessions(token TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,expires TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_records(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,kind TEXT NOT NULL,data TEXT NOT NULL,created TEXT NOT NULL,updated TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0,deleted INTEGER NOT NULL DEFAULT 0)`,
        `CREATE TABLE IF NOT EXISTS nx2_note_versions(id TEXT PRIMARY KEY,record_id TEXT NOT NULL REFERENCES nx2_records(id) ON DELETE CASCADE,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,body TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE INDEX IF NOT EXISTS nx2_records_owner_kind ON nx2_records(owner,kind,deleted)`,
        `CREATE TABLE IF NOT EXISTS nx2_files(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,data TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_shares(file_id TEXT NOT NULL REFERENCES nx2_files(id) ON DELETE CASCADE,recipient TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,PRIMARY KEY(file_id,recipient))`,
        `CREATE TABLE IF NOT EXISTS nx2_messages(id TEXT PRIMARY KEY,sender TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,recipient TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,body TEXT NOT NULL,created TEXT NOT NULL,read_at TEXT)`,
        `CREATE INDEX IF NOT EXISTS nx2_messages_pair ON nx2_messages(sender,recipient,created)`,
        `CREATE TABLE IF NOT EXISTS nx2_rooms(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,guest TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,title TEXT NOT NULL,created TEXT NOT NULL,status TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_signals(id TEXT PRIMARY KEY,room TEXT NOT NULL REFERENCES nx2_rooms(id) ON DELETE CASCADE,sender TEXT NOT NULL,body TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_listings(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,title TEXT NOT NULL,description TEXT NOT NULL,kind TEXT NOT NULL,price INTEGER NOT NULL,file_id TEXT REFERENCES nx2_files(id) ON DELETE SET NULL,active INTEGER NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_orders(id TEXT PRIMARY KEY,buyer TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,seller TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,listing TEXT REFERENCES nx2_listings(id) ON DELETE SET NULL,title TEXT NOT NULL,price INTEGER NOT NULL,status TEXT NOT NULL,tracking TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_keys(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,digest TEXT UNIQUE NOT NULL,label TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_blocks(owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,blocked TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,PRIMARY KEY(owner,blocked))`,
        `CREATE TABLE IF NOT EXISTS nx2_groups(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,title TEXT NOT NULL,description TEXT NOT NULL,created TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS nx2_members(group_id TEXT NOT NULL REFERENCES nx2_groups(id) ON DELETE CASCADE,member TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,PRIMARY KEY(group_id,member))`,
        `CREATE TABLE IF NOT EXISTS nx2_posts(id TEXT PRIMARY KEY,group_id TEXT NOT NULL REFERENCES nx2_groups(id) ON DELETE CASCADE,author TEXT NOT NULL REFERENCES nx2_users(id) ON DELETE CASCADE,body TEXT NOT NULL,created TEXT NOT NULL)`
    ];
    for (const s of statements)
        await query(s);
    return { query, close, dialect };
}
