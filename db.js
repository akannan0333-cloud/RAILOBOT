/**
 * RailBot SQLite Database Manager (railbot.db)
 * Utilizes SQL.js for full SQL engine compatibility in the browser.
 */

window.RailBotDB = {
    db: null,
    isReady: false,

    async init() {
        try {
            console.log("Initializing RailBot SQLite Database (railbot.db)...");
            const config = {
                locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
            };
            const SQL = await initSqlJs(config);

            // Try loading existing saved database from localStorage
            const savedDb = localStorage.getItem("railbot_sqlite_db");
            if (savedDb) {
                const uInt8Array = new Uint8Array(JSON.parse(savedDb));
                this.db = new SQL.Database(uInt8Array);
                console.log("Loaded existing railbot.db from local storage.");
            } else {
                this.db = new SQL.Database();
                this.seedSchemaAndData();
                this.saveToDisk();
                console.log("Created fresh railbot.db with seed data.");
            }

            this.isReady = true;
            this.notifyUpdate();
            return true;
        } catch (err) {
            console.error("Failed to initialize SQL.js database", err);
            // Fallback to In-Memory mock DB engine if SQL.js fails loading remote WASM
            this.initFallbackEngine();
            return false;
        }
    },

    saveToDisk() {
        if (!this.db) return;
        try {
            const data = this.db.export();
            const buffer = Array.from(data);
            localStorage.setItem("railbot_sqlite_db", JSON.stringify(buffer));
        } catch (e) {
            console.warn("Could not persist SQLite to localStorage", e);
        }
    },

    seedSchemaAndData() {
        const sqlScript = `
            -- Table 1: STATIONS
            CREATE TABLE IF NOT EXISTS stations (
                station_code TEXT PRIMARY KEY,
                station_name TEXT NOT NULL,
                city TEXT NOT NULL,
                state TEXT NOT NULL,
                zone TEXT NOT NULL
            );

            -- Table 2: TRAINS
            CREATE TABLE IF NOT EXISTS trains (
                train_no TEXT PRIMARY KEY,
                train_name TEXT NOT NULL,
                source_code TEXT NOT NULL,
                dest_code TEXT NOT NULL,
                dep_time TEXT NOT NULL,
                arr_time TEXT NOT NULL,
                duration TEXT NOT NULL,
                fare_1a INTEGER DEFAULT 0,
                fare_2a INTEGER DEFAULT 0,
                fare_3a INTEGER DEFAULT 0,
                fare_sl INTEGER DEFAULT 0,
                fare_cc INTEGER DEFAULT 0,
                fare_ec INTEGER DEFAULT 0,
                runs_on TEXT NOT NULL,
                FOREIGN KEY (source_code) REFERENCES stations(station_code),
                FOREIGN KEY (dest_code) REFERENCES stations(station_code)
            );

            -- Table 3: BOOKINGS
            CREATE TABLE IF NOT EXISTS bookings (
                pnr TEXT PRIMARY KEY,
                train_no TEXT NOT NULL,
                train_name TEXT NOT NULL,
                source_code TEXT NOT NULL,
                dest_code TEXT NOT NULL,
                travel_date TEXT NOT NULL,
                travel_class TEXT NOT NULL,
                quota TEXT NOT NULL,
                status TEXT NOT NULL,
                total_fare INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            -- Table 4: PASSENGERS
            CREATE TABLE IF NOT EXISTS passengers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pnr TEXT NOT NULL,
                name TEXT NOT NULL,
                age INTEGER NOT NULL,
                gender TEXT NOT NULL,
                berth_pref TEXT,
                seat_no TEXT,
                coach_no TEXT,
                status TEXT NOT NULL,
                FOREIGN KEY (pnr) REFERENCES bookings(pnr) ON DELETE CASCADE
            );

            -- Table 5: CHAT_HISTORY
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sender TEXT NOT NULL,
                message TEXT NOT NULL,
                payload_json TEXT,
                timestamp TEXT NOT NULL
            );

            -- SEED DATA: Stations
            INSERT OR REPLACE INTO stations VALUES 
            ('NDLS', 'New Delhi', 'New Delhi', 'Delhi', 'NR'),
            ('MMCT', 'Mumbai Central', 'Mumbai', 'Maharashtra', 'WR'),
            ('HWH', 'Howrah Junction', 'Kolkata', 'West Bengal', 'ER'),
            ('MAS', 'MGR Chennai Central', 'Chennai', 'Tamil Nadu', 'SR'),
            ('SBC', 'KSR Bengaluru City', 'Bengaluru', 'Karnataka', 'SWR'),
            ('ADI', 'Ahmedabad Junction', 'Ahmedabad', 'Gujarat', 'WR'),
            ('PNBE', 'Patna Junction', 'Patna', 'Bihar', 'ECR'),
            ('JP', 'Jaipur Junction', 'Jaipur', 'Rajasthan', 'NWR'),
            ('LKO', 'Lucknow Charbagh', 'Lucknow', 'Uttar Pradesh', 'NR'),
            ('GKP', 'Gorakhpur Junction', 'Gorakhpur', 'Uttar Pradesh', 'NER'),
            ('BSB', 'Varanasi Junction', 'Varanasi', 'Uttar Pradesh', 'NR'),
            ('PUNE', 'Pune Junction', 'Pune', 'Maharashtra', 'CR');

            -- SEED DATA: Trains
            INSERT OR REPLACE INTO trains VALUES 
            ('20901', 'Vande Bharat Express', 'NDLS', 'ADI', '06:00', '12:25', '06h 25m', 0, 0, 0, 0, 1420, 2630, 'Daily except Wed'),
            ('12952', 'New Delhi Tejas Rajdhani', 'NDLS', 'MMCT', '16:55', '08:35', '15h 40m', 4850, 3120, 2240, 0, 0, 0, 'Daily'),
            ('12302', 'Howrah Rajdhani Express', 'NDLS', 'HWH', '16:50', '09:55', '17h 05m', 4920, 3180, 2280, 0, 0, 0, 'Daily'),
            ('12622', 'Tamil Nadu Express', 'NDLS', 'MAS', '22:30', '06:15', '31h 45m', 5100, 3250, 2350, 880, 0, 0, 'Daily'),
            ('22692', 'SBC Rajdhani Express', 'NDLS', 'SBC', '19:50', '05:20', '33h 30m', 5400, 3400, 2450, 0, 0, 0, 'Daily'),
            ('22436', 'Vande Bharat Express', 'NDLS', 'BSB', '06:00', '14:00', '08h 00m', 0, 0, 0, 0, 1750, 3300, 'Daily except Mon, Thu'),
            ('12260', 'Sealdah Duronto Express', 'NDLS', 'HWH', '19:45', '12:30', '16h 45m', 4700, 3050, 2190, 0, 0, 0, 'Mon, Wed, Fri, Sat'),
            ('12958', 'Swarna Jayanti Rajdhani', 'NDLS', 'ADI', '19:55', '09:30', '13h 35m', 4300, 2800, 1950, 0, 0, 0, 'Daily'),
            ('12556', 'Gorakhdham Express', 'NDLS', 'GKP', '21:25', '09:45', '12h 20m', 3100, 1950, 1380, 520, 0, 0, 'Daily'),
            ('12394', 'Sampoorna Kranti Express', 'NDLS', 'PNBE', '17:30', '06:50', '13h 20m', 3400, 2100, 1490, 560, 0, 0, 'Daily');

            -- SEED DATA: Pre-existing Booking for PNR test (2481950372)
            INSERT OR REPLACE INTO bookings VALUES 
            ('2481950372', '12952', 'New Delhi Tejas Rajdhani', 'NDLS', 'MMCT', '2026-07-28', '3A', 'General', 'CNF (Confirmed)', 2240, datetime('now'));

            INSERT OR REPLACE INTO passengers (pnr, name, age, gender, berth_pref, seat_no, coach_no, status) VALUES 
            ('2481950372', 'Rohan Sharma', 29, 'Male', 'Lower', 'B3-42', 'B3', 'CNF'),
            ('2481950372', 'Priya Sharma', 26, 'Female', 'Middle', 'B3-43', 'B3', 'CNF');
        `;
        this.db.run(sqlScript);
    },

    // Execute SELECT queries and return array of objects
    query(sql, params = []) {
        if (!this.db) return [];
        try {
            const stmt = this.db.prepare(sql);
            stmt.bind(params);
            const results = [];
            while (stmt.step()) {
                results.push(stmt.getAsObject());
            }
            stmt.free();
            return results;
        } catch (e) {
            console.error("SQL Query Error:", e, sql);
            return [];
        }
    },

    // Execute INSERT / UPDATE / DELETE queries
    run(sql, params = []) {
        if (!this.db) return false;
        try {
            this.db.run(sql, params);
            this.saveToDisk();
            this.notifyUpdate();
            return true;
        } catch (e) {
            console.error("SQL Run Error:", e, sql);
            return false;
        }
    },

    // Get Table Schema & Records count for DB Inspector
    getTablesSummary() {
        if (!this.db) return [];
        const tables = ['stations', 'trains', 'bookings', 'passengers', 'chat_history'];
        return tables.map(tbl => {
            const res = this.query(`SELECT COUNT(*) as count FROM ${tbl}`);
            return {
                name: tbl,
                count: res[0] ? res[0].count : 0
            };
        });
    },

    // Export entire database as SQL dump text
    exportSQLScript() {
        let dump = `-- RailBot SQLite Database Export (railbot.db)\n-- Generated on: ${new Date().toISOString()}\n\n`;
        const tables = ['stations', 'trains', 'bookings', 'passengers', 'chat_history'];
        
        tables.forEach(tbl => {
            dump += `-- Table: ${tbl}\n`;
            const rows = this.query(`SELECT * FROM ${tbl}`);
            rows.forEach(r => {
                const keys = Object.keys(r);
                const vals = Object.values(r).map(v => typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : (v === null ? 'NULL' : v));
                dump += `INSERT INTO ${tbl} (${keys.join(', ')}) VALUES (${vals.join(', ')});\n`;
            });
            dump += `\n`;
        });
        return dump;
    },

    // Reset database to initial clean state
    resetDB() {
        localStorage.removeItem("railbot_sqlite_db");
        if (this.db) this.db.close();
        this.init();
    },

    notifyUpdate() {
        if (window.onRailBotDBUpdate) {
            window.onRailBotDBUpdate(this.getTablesSummary());
        }
    },

    // Fallback in-memory database engine if WebAssembly CDN fails
    initFallbackEngine() {
        console.warn("Using JS Memory Fallback DB Engine...");
        const storage = {
            stations: [
                { station_code: 'NDLS', station_name: 'New Delhi', city: 'New Delhi', state: 'Delhi', zone: 'NR' },
                { station_code: 'MMCT', station_name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', zone: 'WR' },
                { station_code: 'HWH', station_name: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal', zone: 'ER' },
                { station_code: 'MAS', station_name: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu', zone: 'SR' }
            ],
            trains: [
                { train_no: '20901', train_name: 'Vande Bharat Express', source_code: 'NDLS', dest_code: 'ADI', dep_time: '06:00', arr_time: '12:25', duration: '06h 25m', fare_1a: 0, fare_2a: 0, fare_3a: 0, fare_sl: 0, fare_cc: 1420, fare_ec: 2630, runs_on: 'Daily except Wed' },
                { train_no: '12952', train_name: 'New Delhi Tejas Rajdhani', source_code: 'NDLS', dest_code: 'MMCT', dep_time: '16:55', arr_time: '08:35', duration: '15h 40m', fare_1a: 4850, fare_2a: 3120, fare_3a: 2240, fare_sl: 0, fare_cc: 0, fare_ec: 0, runs_on: 'Daily' }
            ],
            bookings: [
                { pnr: '2481950372', train_no: '12952', train_name: 'New Delhi Tejas Rajdhani', source_code: 'NDLS', dest_code: 'MMCT', travel_date: '2026-07-28', travel_class: '3A', quota: 'General', status: 'CNF (Confirmed)', total_fare: 2240, created_at: new Date().toISOString() }
            ],
            passengers: [
                { id: 1, pnr: '2481950372', name: 'Rohan Sharma', age: 29, gender: 'Male', berth_pref: 'Lower', seat_no: 'B3-42', coach_no: 'B3', status: 'CNF' }
            ],
            chat_history: []
        };

        this.query = (sql, params = []) => {
            if (sql.includes('FROM stations')) return storage.stations;
            if (sql.includes('FROM trains')) return storage.trains;
            if (sql.includes('FROM bookings')) return storage.bookings;
            if (sql.includes('FROM passengers')) return storage.passengers;
            return [];
        };
        this.run = (sql, params = []) => true;
        this.getTablesSummary = () => [
            { name: 'stations', count: storage.stations.length },
            { name: 'trains', count: storage.trains.length },
            { name: 'bookings', count: storage.bookings.length },
            { name: 'passengers', count: storage.passengers.length },
            { name: 'chat_history', count: storage.chat_history.length }
        ];
        this.exportSQLScript = () => "-- Fallback SQLite Export --\n";
        this.isReady = true;
    }
};

// Initialize DB on page load
document.addEventListener("DOMContentLoaded", () => {
    RailBotDB.init();
});
