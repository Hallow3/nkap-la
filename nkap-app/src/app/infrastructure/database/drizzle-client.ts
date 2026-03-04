// === NKAP Database Client ===
// Uses Capacitor SQLite on native, localStorage on browser
// Bypasses Drizzle sqlite-proxy issues with a direct SQL approach

import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';
import { DEFAULT_CATEGORIES } from '@domain/entities/category';

const DB_NAME = 'nkap_db';

let nativeDb: SQLiteDBConnection | null = null;
let isInitialized = false;
const sqlite = new SQLiteConnection(CapacitorSQLite);

// =========================================================================
//  PUBLIC API
// =========================================================================

/** Execute a query (SELECT) and return rows */
export async function dbQuery(sql: string, params: any[] = []): Promise<any[]> {
    await ensureInitialized();
    if (Capacitor.getPlatform() === 'web') {
        return browserDb.execute(sql, params).rows;
    }
    const result = await nativeDb!.query(sql, params);
    return result.values ?? [];
}

/** Execute a statement (INSERT/UPDATE/DELETE) */
export async function dbRun(sql: string, params: any[] = []): Promise<number> {
    await ensureInitialized();
    if (Capacitor.getPlatform() === 'web') {
        return browserDb.execute(sql, params).changes;
    }
    const result = await nativeDb!.run(sql, params);
    return result.changes?.changes ?? 0;
}

async function ensureInitialized(): Promise<void> {
    if (!isInitialized) {
        await initializeDatabase();
    }
}

// =========================================================================
//  INITIALIZATION
// =========================================================================
export async function initializeDatabase(): Promise<void> {
    if (isInitialized) return;

    const platform = Capacitor.getPlatform();
    console.log('[NKAP] Init DB on platform:', platform);

    if (platform === 'web') {
        browserDb.init();
    } else {
        await initNative();
    }

    isInitialized = true;
    console.log('[NKAP] ✅ Database ready');
}

// =========================================================================
//  NATIVE MODE
// =========================================================================
async function initNative(): Promise<void> {
    try {
        const retCC = await sqlite.checkConnectionsConsistency();
        const isConn = (await sqlite.isConnection(DB_NAME, false)).result;

        if (retCC.result && isConn) {
            nativeDb = await sqlite.retrieveConnection(DB_NAME, false);
        } else {
            nativeDb = await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
        }

        await nativeDb.open();
        console.log('[NKAP] SQLite opened');

        // Create tables
        const tables = [
            `CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY AUTOINCREMENT, initial_amount REAL NOT NULL, current_amount REAL NOT NULL, critical_threshold REAL NOT NULL, currency TEXT DEFAULT 'XAF', created_at TEXT DEFAULT '', updated_at TEXT DEFAULT '')`,
            `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, icon TEXT NOT NULL, color TEXT NOT NULL)`,
            `CREATE TABLE IF NOT EXISTS budgets (id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER NOT NULL, amount REAL NOT NULL, spent REAL DEFAULT 0, period_start TEXT NOT NULL, period_end TEXT NOT NULL, is_recurring INTEGER DEFAULT 0, frequency TEXT, created_at TEXT DEFAULT '')`,
            `CREATE TABLE IF NOT EXISTS incomes (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, amount REAL NOT NULL, source TEXT NOT NULL, note TEXT, created_at TEXT DEFAULT '')`,
            `CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, amount REAL NOT NULL, purpose TEXT NOT NULL, category_id INTEGER, budget_id INTEGER, destination TEXT, note TEXT, created_at TEXT DEFAULT '')`,
        ];
        for (const sql of tables) {
            await nativeDb.execute(sql);
        }
        console.log('[NKAP] Tables OK');

        // Seed categories
        for (const cat of DEFAULT_CATEGORIES) {
            try {
                await nativeDb.run(
                    'INSERT OR IGNORE INTO categories (name, icon, color) VALUES (?, ?, ?)',
                    [cat.name, cat.icon, cat.color]
                );
            } catch (e) {
                console.warn('[NKAP] Cat seed err:', cat.name, e);
            }
        }

        const cats = await nativeDb.query('SELECT * FROM categories');
        console.log('[NKAP] Categories:', JSON.stringify(cats.values));
    } catch (error) {
        console.error('[NKAP] ❌ Native init failed:', error);
        // Fallback to browser
        browserDb.init();
        console.warn('[NKAP] Using browser fallback');
    }
}

// =========================================================================
//  BROWSER MODE — localStorage mock
// =========================================================================
class BrowserDatabase {
    private store: Record<string, any[]> = {};
    private counters: Record<string, number> = {};
    private initialized = false;

    init(): void {
        if (this.initialized) return;
        this.load();
        // Create tables
        ['settings', 'categories', 'budgets', 'incomes', 'expenses'].forEach(t => {
            if (!this.store[t]) this.store[t] = [];
            if (!this.counters[t]) this.counters[t] = 0;
        });
        // Seed categories
        if (this.store['categories'].length === 0) {
            for (const cat of DEFAULT_CATEGORIES) {
                this.counters['categories']++;
                this.store['categories'].push({ id: this.counters['categories'], name: cat.name, icon: cat.icon, color: cat.color });
            }
        }
        this.save();
        this.initialized = true;
    }

    private load(): void {
        try {
            const raw = localStorage.getItem(DB_NAME);
            if (raw) { const p = JSON.parse(raw); this.store = p.store ?? {}; this.counters = p.counters ?? {}; }
        } catch { }
    }
    private save(): void { localStorage.setItem(DB_NAME, JSON.stringify({ store: this.store, counters: this.counters })); }

    execute(sql: string, params: any[] = []): { rows: any[]; changes: number } {
        const s = sql.trim();
        const up = s.toUpperCase();
        if (up.startsWith('CREATE ')) return { rows: [], changes: 0 };
        if (up.startsWith('INSERT ')) return this.insert(s, params);
        if (up.startsWith('SELECT ')) return this.select(s, params);
        if (up.startsWith('UPDATE ')) return this.update(s, params);
        if (up.startsWith('DELETE ')) return this.del(s, params);
        return { rows: [], changes: 0 };
    }

    private insert(sql: string, params: any[]): { rows: any[]; changes: number } {
        const m = sql.match(/INTO\s+(\w+)\s*\(([^)]+)\)/i);
        if (!m) return { rows: [], changes: 0 };
        const table = m[1]; const cols = m[2].split(',').map(c => c.trim().replace(/["`]/g, ''));
        if (!this.store[table]) { this.store[table] = []; this.counters[table] = 0; }
        this.counters[table]++;
        const row: any = { id: this.counters[table] };
        cols.forEach((c, i) => { if (c !== 'id') row[c] = params[i] ?? null; });
        if (!row.created_at) row.created_at = new Date().toISOString();
        this.store[table].push(row);
        this.save();
        return { rows: [row], changes: 1 };
    }

    private select(sql: string, params: any[]): { rows: any[]; changes: number } {
        if (sql.toUpperCase().includes('COUNT(*)')) {
            const m = sql.match(/FROM\s+(\w+)/i);
            if (m) return { rows: [{ 'COUNT(*)': this.store[m[1]]?.length ?? 0 }], changes: 0 };
        }
        const m = sql.match(/FROM\s+(\w+)/i);
        if (!m) return { rows: [], changes: 0 };
        let rows = [...(this.store[m[1]] ?? [])];
        // WHERE handling
        const wp = sql.match(/WHERE\s+(.+?)(?:\s+ORDER|\s+LIMIT|\s*$)/is);
        if (wp && params.length > 0) {
            const w = wp[1];
            if (w.match(/\bid\b\s*=\s*\?/i)) rows = rows.filter(r => r.id == params[0]);
            else if (w.match(/\btype\b\s*=\s*\?/i)) rows = rows.filter(r => r.type == params[0]);
            else if (w.match(/\bcategory_id\b\s*=\s*\?/i)) rows = rows.filter(r => r.category_id == params[0]);
            else if (w.match(/\bname\b\s*=\s*\?/i)) rows = rows.filter(r => r.name == params[0]);
        }
        if (sql.toUpperCase().includes('ORDER') && sql.toUpperCase().includes('DESC')) {
            rows.sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
        }
        const lm = sql.match(/LIMIT\s+(\d+)/i);
        if (lm) rows = rows.slice(0, parseInt(lm[1]));
        return { rows, changes: 0 };
    }

    private update(sql: string, params: any[]): { rows: any[]; changes: number } {
        const tm = sql.match(/UPDATE\s+(\w+)/i);
        if (!tm) return { rows: [], changes: 0 };
        const sm = sql.match(/SET\s+(.+?)\s+WHERE/i);
        if (!sm) return { rows: [], changes: 0 };
        const setCols = sm[1].split(',').map(s => s.trim().split(/\s*=\s*/)[0].replace(/["`]/g, ''));
        const idVal = params[setCols.length];
        let ch = 0;
        this.store[tm[1]] = (this.store[tm[1]] ?? []).map(r => {
            if (r.id == idVal) { const u = { ...r }; setCols.forEach((c, i) => u[c] = params[i]); ch++; return u; }
            return r;
        });
        this.save();
        return { rows: [], changes: ch };
    }

    private del(sql: string, params: any[]): { rows: any[]; changes: number } {
        const m = sql.match(/FROM\s+(\w+)/i);
        if (!m) return { rows: [], changes: 0 };
        const b = (this.store[m[1]] ?? []).length;
        if (params.length > 0) this.store[m[1]] = (this.store[m[1]] ?? []).filter(r => r.id != params[0]);
        this.save();
        return { rows: [], changes: b - (this.store[m[1]] ?? []).length };
    }
}

const browserDb = new BrowserDatabase();
