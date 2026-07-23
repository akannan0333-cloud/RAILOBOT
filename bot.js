/**
 * RailBot AI Assistant Engine
 * Handles natural language processing, train availability lookup,
 * multi-step booking conversation flows, PNR status, and SQLite database persistence.
 */

window.RailBotEngine = {
    // Current Active Conversation State
    state: {
        step: 'IDLE', // 'IDLE', 'SELECT_TRAIN', 'PASSENGER_FORM', 'PAYMENT'
        activeBooking: {
            source: null,
            dest: null,
            date: null,
            train: null,
            class: null,
            quota: 'General',
            passengers: []
        }
    },

    // Process incoming user text message and return structured bot response
    async processMessage(userText) {
        const text = userText.trim();
        const lowerText = text.toLowerCase();

        // Record message in DB chat_history
        RailBotDB.run(
            `INSERT INTO chat_history (sender, message, timestamp) VALUES (?, ?, datetime('now'))`,
            ['user', text]
        );

        // 1. Check for PNR Inquiry Intent (10-digit number)
        const pnrMatch = text.match(/\b\d{10}\b/);
        if (pnrMatch || lowerText.includes("pnr")) {
            const pnrNo = pnrMatch ? pnrMatch[0] : "2481950372";
            return this.handlePNRInquiry(pnrNo);
        }

        // 2. Check for Live Train Status Intent
        if (lowerText.includes("live") || lowerText.includes("where is") || lowerText.includes("running status") || lowerText.includes("track")) {
            return this.handleLiveStatusInquiry(text);
        }

        // 3. Check for Train Search / Booking Intent
        if (lowerText.includes("book") || lowerText.includes("train") || lowerText.includes("from") || lowerText.includes("search") || lowerText.includes("show")) {
            return this.handleTrainSearch(text);
        }

        // 4. Check for Cancellation Intent
        if (lowerText.includes("cancel") || lowerText.includes("refund")) {
            return {
                text: "To cancel a booked ticket, please enter your 10-digit PNR number or navigate to the 'My Bookings' tab to select your ticket.",
                type: 'TEXT'
            };
        }

        // 5. Help / Greeting Response
        return {
            text: "Hello! I am **RailBot** 🚆. I can assist you with:\n\n" +
                  "• **Searching & Booking Trains** (e.g. *'Book ticket from New Delhi to Mumbai for tomorrow in 3AC'*)\n" +
                  "• **Checking PNR Status** (e.g. *'Check PNR 2481950372'*)\n" +
                  "• **Live Train Running Status** (e.g. *'Live status Vande Bharat Express'*)\n" +
                  "• **Viewing SQLite Database** (`railbot.db` records in real-time)\n\n" +
                  "Where would you like to travel today?",
            type: 'TEXT'
        };
    },

    // Handle Search Queries
    handleTrainSearch(text) {
        const lower = text.toLowerCase();
        
        // Extract Source Station Code
        let source = null;
        let dest = null;

        const stationMap = {
            'delhi': 'NDLS', 'new delhi': 'NDLS', 'ndls': 'NDLS',
            'mumbai': 'MMCT', 'mumbai central': 'MMCT', 'mmct': 'MMCT', 'bct': 'MMCT',
            'kolkata': 'HWH', 'howrah': 'HWH', 'hwh': 'HWH',
            'chennai': 'MAS', 'chennai central': 'MAS', 'mas': 'MAS',
            'bengaluru': 'SBC', 'bangalore': 'SBC', 'sbc': 'SBC',
            'ahmedabad': 'ADI', 'adi': 'ADI',
            'patna': 'PNBE', 'pnbe': 'PNBE',
            'jaipur': 'JP', 'jp': 'JP',
            'lucknow': 'LKO', 'lko': 'LKO',
            'gorakhpur': 'GKP', 'gkp': 'GKP',
            'varanasi': 'BSB', 'bsb': 'BSB'
        };

        // Match origin & destination
        for (const [key, code] of Object.entries(stationMap)) {
            if (lower.includes(`from ${key}`)) source = code;
            if (lower.includes(`to ${key}`)) dest = code;
        }

        // Fallback default search if not explicitly specified
        if (!source) source = 'NDLS';
        if (!dest) dest = 'MMCT';

        // Extract Quota
        let quota = 'General';
        if (lower.includes('tatkal')) quota = 'Tatkal';
        if (lower.includes('ladies')) quota = 'Ladies';

        // Query SQLite database for matching train routes
        const trains = RailBotDB.query(
            `SELECT t.*, s1.station_name as source_name, s2.station_name as dest_name 
             FROM trains t 
             JOIN stations s1 ON t.source_code = s1.station_code 
             JOIN stations s2 ON t.dest_code = s2.station_code 
             WHERE t.source_code = ? AND t.dest_code = ?`,
            [source, dest]
        );

        // If exact route not found, show all popular trains from source
        const finalTrains = trains.length > 0 ? trains : RailBotDB.query(
            `SELECT t.*, s1.station_name as source_name, s2.station_name as dest_name 
             FROM trains t 
             JOIN stations s1 ON t.source_code = s1.station_code 
             JOIN stations s2 ON t.dest_code = s2.station_code 
             LIMIT 5`
        );

        this.state.activeBooking.source = source;
        this.state.activeBooking.dest = dest;
        this.state.activeBooking.quota = quota;
        this.state.step = 'SELECT_TRAIN';

        return {
            text: `Found **${finalTrains.length} train(s)** running from **${source}** to **${dest}** [Quota: ${quota}]:`,
            type: 'TRAIN_LIST',
            data: {
                trains: finalTrains,
                quota: quota,
                source: source,
                dest: dest
            }
        };
    },

    // Handle PNR Inquiry
    handlePNRInquiry(pnrNo) {
        const bookings = RailBotDB.query(`SELECT * FROM bookings WHERE pnr = ?`, [pnrNo]);
        
        if (bookings.length === 0) {
            return {
                text: `No active booking found for PNR **${pnrNo}** in database \`railbot.db\`. You can book a new ticket anytime!`,
                type: 'TEXT'
            };
        }

        const booking = bookings[0];
        const passengers = RailBotDB.query(`SELECT * FROM passengers WHERE pnr = ?`, [pnrNo]);

        return {
            text: `Fetched real-time PNR status for **${pnrNo}**:`,
            type: 'PNR_STATUS',
            data: {
                booking: booking,
                passengers: passengers
            }
        };
    },

    // Handle Live Status Inquiry
    handleLiveStatusInquiry(text) {
        let trainNo = '20901';
        let trainName = 'Vande Bharat Express (NDLS -> ADI)';

        if (text.includes('12952') || text.toLowerCase().includes('rajdhani')) {
            trainNo = '12952';
            trainName = 'New Delhi Tejas Rajdhani (12952)';
        }

        return {
            text: `Live Running Tracking for **${trainName}**:`,
            type: 'LIVE_STATUS',
            data: {
                trainNo: trainNo,
                trainName: trainName,
                status: 'ON TIME',
                delay: '0 mins',
                currentStation: 'Kanpur Central (CNB)',
                nextStation: 'Prayagraj Junction (PRYJ)',
                speed: '130 km/h',
                progress: 65
            }
        };
    },

    // Complete Booking Transaction & Insert into SQLite railbot.db
    createBooking(passengerData) {
        const active = this.state.activeBooking;
        if (!active.train) return null;

        // Generate 10-digit IRCTC PNR (e.g. 248XXXXXXX)
        const randomDigits = Math.floor(10000000 + Math.random() * 90000000);
        const pnr = `248${randomDigits}`;

        const train = active.train;
        const selectedClass = active.class || '3A';
        const fare = active.fare || 1500;
        const totalFare = fare * passengerData.length;
        const travelDate = new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0];

        // 1. Insert Into `bookings` table in railbot.db
        RailBotDB.run(
            `INSERT INTO bookings (pnr, train_no, train_name, source_code, dest_code, travel_date, travel_class, quota, status, total_fare, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
            [pnr, train.train_no, train.train_name, train.source_code, train.dest_code, travelDate, selectedClass, active.quota, 'CNF (Confirmed)', totalFare]
        );

        // 2. Insert Into `passengers` table in railbot.db
        passengerData.forEach((p, idx) => {
            const coach = selectedClass === '1A' ? 'H1' : (selectedClass === '2A' ? 'A1' : (selectedClass === '3A' ? 'B3' : 'S2'));
            const seatNo = `${coach}-${Math.floor(Math.random() * 60) + 1}`;
            
            RailBotDB.run(
                `INSERT INTO passengers (pnr, name, age, gender, berth_pref, seat_no, coach_no, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [pnr, p.name, p.age, p.gender, p.berth, seatNo, coach, 'CNF']
            );
        });

        // 3. Reset Engine State
        this.state.step = 'IDLE';

        // Fetch complete saved record for ticket display
        const savedBooking = RailBotDB.query(`SELECT * FROM bookings WHERE pnr = ?`, [pnr])[0];
        const savedPassengers = RailBotDB.query(`SELECT * FROM passengers WHERE pnr = ?`, [pnr]);

        return {
            pnr: pnr,
            booking: savedBooking,
            passengers: savedPassengers
        };
    }
};
