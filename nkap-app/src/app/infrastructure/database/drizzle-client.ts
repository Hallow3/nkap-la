// === Custom Drizzle ↔ Capacitor SQLite Adapter (Option B) ===
// Native: uses Capacitor SQLite (static import)
// Browser: uses in-memory mock with localStorage persistence

import { drizzle } from 'drizzle-orm/sqlite-proxy';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';
import * as schema from './schema';
import { DEFAULT_CATEGORIES } from '@domain/entities/category';

const DB_NAME = 'nkap_db';

let drizzleClient: ReturnType<typeof drizzle> | null = null;
let nativeDb: SQLiteDBConnection | null = null;
const sqlite = new SQLiteConnection(CapacitorSQLite);

// =========================================================================
//  INITIALIZATION
// =========================================================================
export async function initializeDatabase(): Promise<void> {
    if (drizzleClient) return;

    const platform = Capacitor.getPlatform();
    console.log('[NKAP] Initializing database on platform:', platform);

    if (platform === 'web') {
        await initBrowserMode();
    } else {
        await initNativeMode();
    }
}

// =========================================================================
//  NATIVE MODE — Capacitor SQLite
// =========================================================================
async function initNativeMode(): Promise<void> {
    try {
        // Check consistency and existing connections
        const retCC = await sqlite.checkConnectionsConsistency();
        const isConn = (await sqlite.isConnection(DB_NAME, false)).result;

        if (retCC.result && isConn) {
            nativeDb = await sqlite.retrieveConnection(DB_NAME, false);
        } else {
            nativeDb = await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
        }

        await nativeDb.open();
        console.log('[NKAP] SQLite connection opened');

        // Run migrations
        await nativeDb.execute(`CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      initial_amount REAL NOT NULL,
      current_amount REAL NOT NULL,
      critical_threshold REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'XAF',
      created_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ''
    )`);

        await nativeDb.execute(`CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL,
      color TEXT NOT NULL
    )`);

        await nativeDb.execute(`CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      spent REAL NOT NULL DEFAULT 0,
      period_start TEXT NOT NULL,
      period_end TEXT NOT NULL,
      is_recurring INTEGER NOT NULL DEFAULT 0,
      frequency TEXT,
      created_at TEXT NOT NULL DEFAULT ''
    )`);

        await nativeDb.execute(`CREATE TABLE IF NOT EXISTS incomes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      source TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT ''
    )`);

        await nativeDb.execute(`CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      purpose TEXT NOT NULL,
      budget_id INTEGER,
      destination TEXT,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT ''
    )`);

        console.log('[NKAP] Tables created');

        // Seed default categories — use INSERT OR IGNORE for idempotent seeding
        console.log('[NKAP] Seeding categories...');
        for (const cat of DEFAULT_CATEGORIES) {
            try {
                await nativeDb.run(
                    'INSERT OR IGNORE INTO categories (name, icon, color) VALUES (?, ?, ?)',
                    [cat.name, cat.icon, cat.color]
                );
            } catch (err) {
                console.warn('[NKAP] Seed error for', cat.name, err);
            }
        }
        // Verify seed
        const verifyResult = await nativeDb.query('SELECT * FROM categories');
        console.log('[NKAP] Categories after seed:', JSON.stringify(verifyResult.values));

        // Create Drizzle client
        const db = nativeDb;
        drizzleClient = drizzle(
            async (sql: string, params: unknown[], method: string) => {
                try {
                    if (method === 'run') {
                        const result = await db.run(sql, params as any[]);
                        return { rows: [], changes: result.changes?.changes ?? 0 };
                    } else {
                        const result = await db.query(sql, params as any[]);
                        return { rows: result.values ?? [] };
                    }
                } catch (error) {
                    console.error('[NKAP] SQL Error:', sql, error);
                    throw error;
                }
            },
            { schema }
        );

        console.log('[NKAP] ✅ Database initialized (native SQLite)');
    } catch (error) {
        console.error('[NKAP] ❌ Native DB init failed:', error);
        // Fallback to browser mode if native fails
        console.warn('[NKAP] Falling back to browser mode...');
        await initBrowserMode();
    }
}

// =========================================================================
//  BROWSER MODE — In-memory + localStorage
// =========================================================================
class BrowserDatabase {
    private store: Record<string, any[]> = {};
    private counters: Record<string, number> = {};

    constructor() {
        this.load();
    }

    private load(): void {
        try {
            const raw = localStorage.getItem(DB_NAME);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.store = parsed.store ?? {};
                this.counters = parsed.counters ?? {};
            }
        } catch { /* first run */ }
    }

    private save(): void {
        localStorage.setItem(DB_NAME, JSON.stringify({ store: this.store, counters: this.counters }));
    }

    private ensureTable(name: string): void {
        if (!this.store[name]) this.store[name] = [];
        if (!this.counters[name]) this.counters[name] = 0;
    }

    execute(sql: string, params: unknown[] = []): { rows: any[]; changes: number } {
        const s = sql.trim().toUpperCase();

        if (s.startsWith('CREATE TABLE')) {
            const match = sql.match(/CREATE TABLE IF NOT EXISTS (\w+)/i) ?? sql.match(/CREATE TABLE (\w+)/i);
            if (match) this.ensureTable(match[1]);
            return { rows: [], changes: 0 };
        }
        if (s.startsWith('INSERT INTO')) return this.handleInsert(sql, params);
        if (s.startsWith('SELECT')) return this.handleSelect(sql, params);
        if (s.startsWith('UPDATE')) return this.handleUpdate(sql, params);
        if (s.startsWith('DELETE')) return this.handleDelete(sql, params);
        return { rows: [], changes: 0 };
    }

    private handleInsert(sql: string, params: unknown[]): { rows: any[]; changes: number } {
        const match = sql.match(/INSERT INTO (\w+)\s*\(([^)]+)\)/i);
        if (!match) return { rows: [], changes: 0 };
        const table = match[1];
        const columns = match[2].split(',').map(c => c.trim().replace(/["`]/g, ''));
        this.ensureTable(table);
        this.counters[table]++;
        const row: any = { id: this.counters[table] };
        columns.forEach((col, i) => {
            if (col !== 'id') row[col] = params[i] !== undefined ? params[i] : null;
        });
        if (!row.created_at) row.created_at = new Date().toISOString();
        this.store[table].push(row);
        this.save();
        return { rows: [row], changes: 1 };
    }

    private handleSelect(sql: string, params: unknown[]): { rows: any[]; changes: number } {
        if (sql.toUpperCase().includes('COUNT(*)')) {
            const m = sql.match(/FROM\s+(\w+)/i);
            if (m) { this.ensureTable(m[1]); return { rows: [{ count: this.store[m[1]].length }], changes: 0 }; }
        }
        const m = sql.match(/FROM\s+(\w+)/i);
        if (!m) return { rows: [], changes: 0 };
        this.ensureTable(m[1]);
        let rows = [...this.store[m[1]]];
        // WHERE id = ?
        const whereId = sql.match(/WHERE\s+.*?\bid\b\s*=\s*\?/i);
        if (whereId && params.length > 0) rows = rows.filter(r => r.id === params[0]);
        // ORDER BY DESC
        if (sql.toUpperCase().includes('DESC')) rows.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
        // LIMIT
        const lim = sql.match(/LIMIT\s+(\d+)/i);
        if (lim) rows = rows.slice(0, parseInt(lim[1]));
        return { rows, changes: 0 };
    }

    private handleUpdate(sql: string, params: unknown[]): { rows: any[]; changes: number } {
        const tm = sql.match(/UPDATE\s+(\w+)/i);
        if (!tm) return { rows: [], changes: 0 };
        this.ensureTable(tm[1]);
        const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/i);
        if (!setMatch) return { rows: [], changes: 0 };
        const setCols = setMatch[1].split(',').map(s => s.trim().split('=')[0].trim().replace(/["`]/g, ''));
        const idValue = params[setCols.length];
        let changes = 0;
        this.store[tm[1]] = this.store[tm[1]].map(row => {
            if (row.id === idValue) {
                const u = { ...row }; setCols.forEach((col, i) => u[col] = params[i]);
                u.updated_at = new Date().toISOString(); changes++; return u;
            }
            return row;
        });
        this.save();
        return { rows: [], changes };
    }

    private handleDelete(sql: string, params: unknown[]): { rows: any[]; changes: number } {
        const tm = sql.match(/DELETE FROM\s+(\w+)/i);
        if (!tm) return { rows: [], changes: 0 };
        this.ensureTable(tm[1]);
        const before = this.store[tm[1]].length;
        if (params.length > 0) this.store[tm[1]] = this.store[tm[1]].filter(r => r.id !== params[0]);
        this.save();
        return { rows: [], changes: before - this.store[tm[1]].length };
    }
}

async function initBrowserMode(): Promise<void> {
    const browserDb = new BrowserDatabase();
    ['settings', 'categories', 'budgets', 'incomes', 'expenses'].forEach(t =>
        browserDb.execute(`CREATE TABLE IF NOT EXISTS ${t} ()`)
    );
    const catCount = browserDb.execute('SELECT COUNT(*) FROM categories');
    if (catCount.rows[0]?.count === 0) {
        for (const cat of DEFAULT_CATEGORIES) {
            browserDb.execute('INSERT INTO categories (name, icon, color) VALUES (?, ?, ?)', [cat.name, cat.icon, cat.color]);
        }
    }
    drizzleClient = drizzle(
        async (sql: string, params: unknown[], method: string) => {
            const result = browserDb.execute(sql, params);
            return method === 'run' ? { rows: [], changes: result.changes } : { rows: result.rows };
        },
        { schema }
    );
    console.log('[NKAP] ✅ Database initialized (browser localStorage)');
}

// =========================================================================
//  PUBLIC API
// =========================================================================
export function getDb(): ReturnType<typeof drizzle> {
    if (!drizzleClient) throw new Error('[NKAP] Database not initialized. Call initializeDatabase() first.');
    return drizzleClient;
}
