/**
 * RailBot Main Application Controller
 * Handles UI interactions, chat DOM rendering, tab switching, and modal management.
 */

document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const chatForm = document.getElementById("chat-form");
    const chatInput = document.getElementById("chat-input");
    const chatMessages = document.getElementById("chat-messages");
    const typingIndicator = document.getElementById("typing-indicator");
    
    // View Navigation Buttons
    const btnChatView = document.getElementById("btn-chat-view");
    const btnPnrView = document.getElementById("btn-pnr-view");
    const btnBookingsView = document.getElementById("btn-bookings-view");
    const btnLiveView = document.getElementById("btn-live-view");
    const btnDbView = document.getElementById("btn-db-view");
    const btnNewChat = document.getElementById("btn-new-chat");
    const btnThemeToggle = document.getElementById("theme-toggle");

    // Views
    const viewChat = document.getElementById("view-chat");
    const viewPnr = document.getElementById("view-pnr");
    const viewBookings = document.getElementById("view-bookings");
    const viewLive = document.getElementById("view-live");
    const viewDb = document.getElementById("view-db");

    // PNR View Elements
    const pnrSearchInput = document.getElementById("pnr-search-input");
    const btnSearchPnr = document.getElementById("btn-search-pnr");
    const pnrResultContainer = document.getElementById("pnr-result-container");

    // DB Inspector Elements
    const dbRowSummary = document.getElementById("db-row-count");
    const dbTableOutput = document.getElementById("db-table-output");
    const btnExportSql = document.getElementById("btn-export-sql");
    const btnExportSql2 = document.getElementById("btn-export-sql-2");
    const btnResetDb = document.getElementById("btn-reset-db");
    const btnRunSql = document.getElementById("btn-run-sql");
    const sqlQueryInput = document.getElementById("sql-query-input");

    // Modal Elements
    const ticketModal = document.getElementById("ticket-modal");
    const modalTicketBody = document.getElementById("modal-ticket-body");
    const modalCloseBtn = document.getElementById("modal-close-btn");
    const btnModalCloseAction = document.getElementById("btn-modal-close-action");

    // Current DB Active Table Tab
    let activeTableTab = "stations";

    // Initialize Lucide Icons
    if (window.lucide) lucide.createIcons();

    // =========================================================================
    // VIEW SWITCHING LOGIC
    // =========================================================================
    const navButtons = [btnChatView, btnPnrView, btnBookingsView, btnLiveView, btnDbView];
    const views = [viewChat, viewPnr, viewBookings, viewLive, viewDb];

    function switchView(targetBtn, targetView) {
        navButtons.forEach(btn => btn.classList.remove("active"));
        views.forEach(v => v.classList.remove("active"));
        
        targetBtn.classList.add("active");
        targetView.classList.add("active");

        if (targetView === viewBookings) renderBookingsGrid();
        if (targetView === viewDb) renderDBTable(activeTableTab);
        if (targetView === viewLive) populateLiveTrainSelect();
    }

    btnChatView.addEventListener("click", () => switchView(btnChatView, viewChat));
    btnPnrView.addEventListener("click", () => switchView(btnPnrView, viewPnr));
    btnBookingsView.addEventListener("click", () => switchView(btnBookingsView, viewBookings));
    btnLiveView.addEventListener("click", () => switchView(btnLiveView, viewLive));
    btnDbView.addEventListener("click", () => switchView(btnDbView, viewDb));

    btnNewChat.addEventListener("click", () => {
        chatMessages.innerHTML = "";
        RailBotEngine.state.step = 'IDLE';
        appendBotWelcomeBanner();
        switchView(btnChatView, viewChat);
    });

    // Theme Switcher
    btnThemeToggle.addEventListener("click", () => {
        document.body.classList.toggle("light-theme");
        document.body.classList.toggle("dark-theme");
    });

    // Mobile Sidebar Toggle
    const mobileToggle = document.getElementById("mobile-toggle");
    const sidebar = document.querySelector(".sidebar");
    if (mobileToggle) {
        mobileToggle.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });
    }

    // Quick Station Chips
    document.querySelectorAll(".chip").forEach(chip => {
        chip.addEventListener("click", () => {
            const stn = chip.getAttribute("data-station");
            chatInput.value = `Show trains from New Delhi to ${stn}`;
            chatForm.dispatchEvent(new Event("submit"));
        });
    });

    // =========================================================================
    // CHAT SYSTEM LOGIC
    // =========================================================================

    // Submit Chat Message
    chatForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;

        // 1. Render User Bubble
        appendUserMessage(text);
        chatInput.value = "";

        // 2. Show Typing Indicator
        typingIndicator.style.display = "flex";
        scrollToBottom();

        // 3. Process with Bot Engine
        setTimeout(async () => {
            typingIndicator.style.display = "none";
            const response = await RailBotEngine.processMessage(text);
            renderBotResponse(response);
            scrollToBottom();
        }, 600);
    });

    // Delegated click for suggestion chips
    document.addEventListener("click", (e) => {
        const chip = e.target.closest(".suggestion-chip");
        if (chip) {
            const prompt = chip.getAttribute("data-prompt");
            if (prompt) {
                chatInput.value = prompt;
                chatForm.dispatchEvent(new Event("submit"));
            }
        }
    });

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function appendUserMessage(text) {
        const div = document.createElement("div");
        div.className = "message user-message";
        div.innerHTML = `
            <div class="avatar user-avatar"><i data-lucide="user"></i></div>
            <div class="message-content"><p>${escapeHtml(text)}</p></div>
        `;
        chatMessages.appendChild(div);
        if (window.lucide) lucide.createIcons();
    }

    function renderBotResponse(response) {
        const messageDiv = document.createElement("div");
        messageDiv.className = "message bot-message";

        let contentHtml = `<p>${formatMarkdownText(response.text)}</p>`;

        if (response.type === "TRAIN_LIST") {
            contentHtml += renderTrainListWidget(response.data);
        } else if (response.type === "PNR_STATUS") {
            contentHtml += renderPNRWidget(response.data);
        } else if (response.type === "LIVE_STATUS") {
            contentHtml += renderLiveStatusWidget(response.data);
        }

        messageDiv.innerHTML = `
            <div class="avatar bot-avatar"><i data-lucide="bot"></i></div>
            <div class="message-content">${contentHtml}</div>
        `;
        chatMessages.appendChild(messageDiv);
        if (window.lucide) lucide.createIcons();
        attachWidgetEventListeners(messageDiv);
    }

    function appendBotWelcomeBanner() {
        const div = document.createElement("div");
        div.className = "message bot-message welcome-card";
        div.innerHTML = `
            <div class="avatar bot-avatar"><i data-lucide="bot"></i></div>
            <div class="message-content">
                <div class="welcome-header">
                    <h3>Namaste! I am RailBot 🚆</h3>
                    <p>Your AI assistant for Indian Railways train tickets, seat availability, PNR queries, and live train updates.</p>
                </div>
                <div class="suggestions-grid">
                    <button class="suggestion-chip" data-prompt="Book ticket from New Delhi to Mumbai Central for tomorrow in 3AC">
                        <i data-lucide="search"></i><span>NDLS to MMCT (3AC)</span>
                    </button>
                    <button class="suggestion-chip" data-prompt="Show trains from Howrah to Chennai Central on Friday">
                        <i data-lucide="train"></i><span>Howrah to Chennai</span>
                    </button>
                    <button class="suggestion-chip" data-prompt="Check PNR status 2481950372">
                        <i data-lucide="file-check"></i><span>Check PNR Status</span>
                    </button>
                    <button class="suggestion-chip" data-prompt="Where is Vande Bharat Express (20901)?">
                        <i data-lucide="map-pin"></i><span>Live Train Status</span>
                    </button>
                </div>
            </div>
        `;
        chatMessages.appendChild(div);
        if (window.lucide) lucide.createIcons();
    }

    // =========================================================================
    // DYNAMIC WIDGET RENDERERS
    // =========================================================================

    // 1. Train List Widget
    function renderTrainListWidget(data) {
        const { trains, quota } = data;
        let html = `<div class="train-results-widget">`;

        trains.forEach(t => {
            html += `
                <div class="train-card">
                    <div class="train-header">
                        <div>
                            <span class="train-name">${t.train_name}</span>
                            <span class="train-no">#${t.train_no}</span>
                        </div>
                        <span class="train-runs">${t.runs_on}</span>
                    </div>

                    <div class="train-timing-row">
                        <div class="time-box">
                            <div class="time">${t.dep_time}</div>
                            <div class="station">${t.source_code}</div>
                        </div>
                        <div class="duration-line">
                            <span>${t.duration}</span>
                            <div class="line"></div>
                        </div>
                        <div class="time-box">
                            <div class="time">${t.arr_time}</div>
                            <div class="station">${t.dest_code}</div>
                        </div>
                    </div>

                    <div class="class-grid">
            `;

            // Available Classes Check
            const classConfigs = [
                { code: 'EC', fare: t.fare_ec },
                { code: 'CC', fare: t.fare_cc },
                { code: '1A', fare: t.fare_1a },
                { code: '2A', fare: t.fare_2a },
                { code: '3A', fare: t.fare_3a },
                { code: 'SL', fare: t.fare_sl }
            ];

            classConfigs.forEach(c => {
                if (c.fare > 0) {
                    const statusText = quota === 'Tatkal' ? 'AVAILABLE-12' : 'AVAILABLE-45';
                    html += `
                        <div class="class-pill" data-train='${JSON.stringify(t)}' data-class="${c.code}" data-fare="${c.fare}">
                            <div class="class-code">${c.code}</div>
                            <div class="fare">₹${c.fare}</div>
                            <div class="status-badge status-cnf">${statusText}</div>
                        </div>
                    `;
                }
            });

            html += `</div></div>`;
        });

        html += `</div>`;
        return html;
    }

    // Attach Click Event to Select a Train Class
    function attachWidgetEventListeners(container) {
        container.querySelectorAll(".class-pill").forEach(pill => {
            pill.addEventListener("click", () => {
                container.querySelectorAll(".class-pill").forEach(p => p.classList.remove("selected"));
                pill.classList.add("selected");

                const train = JSON.parse(pill.getAttribute("data-train"));
                const selectedClass = pill.getAttribute("data-class");
                const fare = parseInt(pill.getAttribute("data-fare"));

                // Store in Engine State
                RailBotEngine.state.activeBooking.train = train;
                RailBotEngine.state.activeBooking.class = selectedClass;
                RailBotEngine.state.activeBooking.fare = fare;
                RailBotEngine.state.step = 'PASSENGER_FORM';

                // Append Passenger Form Widget in Chat
                renderPassengerForm(train, selectedClass, fare);
            });
        });
    }

    // 2. Render Passenger Form inside Chat
    function renderPassengerForm(train, selectedClass, fare) {
        const formDiv = document.createElement("div");
        formDiv.className = "message bot-message";
        formDiv.innerHTML = `
            <div class="avatar bot-avatar"><i data-lucide="user-plus"></i></div>
            <div class="message-content">
                <div class="passenger-widget">
                    <div class="widget-title">
                        <i data-lucide="ticket"></i>
                        Passenger Details for ${train.train_name} (${selectedClass})
                    </div>
                    <form id="passenger-form-element">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Passenger Name</label>
                                <input type="text" id="p-name" placeholder="e.g. Rahul Sharma" required>
                            </div>
                            <div class="form-group">
                                <label>Age</label>
                                <input type="number" id="p-age" min="1" max="100" value="28" required>
                            </div>
                            <div class="form-group">
                                <label>Gender</label>
                                <select id="p-gender">
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Transgender">Transgender</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-row" style="margin-top: 10px;">
                            <div class="form-group">
                                <label>Berth Choice</label>
                                <select id="p-berth">
                                    <option value="Lower">Lower Berth</option>
                                    <option value="Middle">Middle Berth</option>
                                    <option value="Upper">Upper Berth</option>
                                    <option value="Side Lower">Side Lower</option>
                                    <option value="Side Upper">Side Upper</option>
                                    <option value="No Preference">No Preference</option>
                                </select>
                            </div>
                            <div class="form-group" style="grid-column: span 2;">
                                <label>Total Amount</label>
                                <div style="font-size: 18px; font-weight: bold; color: var(--accent-gold); padding-top: 6px;">
                                    ₹${fare} (Includes GST & IRCTC Convenience Fee)
                                </div>
                            </div>
                        </div>

                        <button type="submit" class="btn-primary" style="margin-top: 14px; width: 100%;">
                            <i data-lucide="credit-card"></i> Pay ₹${fare} & Book Ticket
                        </button>
                    </form>
                </div>
            </div>
        `;
        chatMessages.appendChild(formDiv);
        if (window.lucide) lucide.createIcons();
        scrollToBottom();

        // Form Submit Handler
        const formEl = formDiv.querySelector("#passenger-form-element");
        formEl.addEventListener("submit", (e) => {
            e.preventDefault();
            const passengerData = [{
                name: formEl.querySelector("#p-name").value,
                age: parseInt(formEl.querySelector("#p-age").value),
                gender: formEl.querySelector("#p-gender").value,
                berth: formEl.querySelector("#p-berth").value
            }];

            // Execute Database Booking
            const pnrResult = RailBotEngine.createBooking(passengerData);
            if (pnrResult) {
                // Trigger Confetti Celebration
                if (window.confetti) {
                    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
                }

                // Render Digital E-Ticket
                renderETicketMessage(pnrResult);
            }
        });
    }

    // 3. Render Digital E-Ticket in Chat
    function renderETicketMessage(pnrData) {
        const { booking, passengers } = pnrData;
        const msgDiv = document.createElement("div");
        msgDiv.className = "message bot-message";

        let passRows = "";
        passengers.forEach((p, i) => {
            passRows += `
                <tr>
                    <td>${i + 1}</td>
                    <td><strong>${escapeHtml(p.name)}</strong> (${p.age}, ${p.gender})</td>
                    <td>${p.berth_pref}</td>
                    <td><span class="badge-tag" style="background:#10b98122; color:#10b981;">${p.seat_no} (${p.coach_no})</span></td>
                    <td><strong style="color:#10b981;">${p.status}</strong></td>
                </tr>
            `;
        });

        const ticketHtml = `
            <div class="eticket-card">
                <div class="eticket-header">
                    <div class="irctc-logo">
                        <i data-lucide="train"></i>
                        <h3>IRCTC E-TICKETING PASS</h3>
                    </div>
                    <div class="pnr-badge">
                        <div class="lbl">PNR NUMBER</div>
                        <div class="val">${booking.pnr}</div>
                    </div>
                </div>

                <div class="eticket-body">
                    <div class="eticket-route">
                        <div class="route-node">
                            <div class="stn">${booking.source_code}</div>
                            <div class="time">Departure</div>
                        </div>
                        <div class="duration-line">
                            <span>CONFIRMED</span>
                            <div class="line"></div>
                        </div>
                        <div class="route-node" style="text-align: right;">
                            <div class="stn">${booking.dest_code}</div>
                            <div class="time">Destination</div>
                        </div>
                    </div>

                    <div class="eticket-details-grid">
                        <div class="detail-item"><div class="lbl">TRAIN NO & NAME</div><div class="val">${booking.train_no} - ${booking.train_name}</div></div>
                        <div class="detail-item"><div class="lbl">DATE OF JOURNEY</div><div class="val">${booking.travel_date}</div></div>
                        <div class="detail-item"><div class="lbl">CLASS & QUOTA</div><div class="val">${booking.travel_class} | ${booking.quota}</div></div>
                    </div>

                    <table class="passenger-table">
                        <thead>
                            <tr><th>#</th><th>Passenger</th><th>Berth Pref</th><th>Coach/Seat</th><th>Status</th></tr>
                        </thead>
                        <tbody>${passRows}</tbody>
                    </table>
                </div>

                <div class="eticket-footer">
                    <div class="qr-code-box">QR SCAN</div>
                    <div>
                        <div style="font-size: 11px; color: #64748b;">TOTAL FARE PAID</div>
                        <div style="font-size: 18px; font-weight: 800; color: #0f2b48;">₹${booking.total_fare}</div>
                    </div>
                    <button class="btn-xs btn-outline btn-view-full-ticket" data-pnr="${booking.pnr}">
                        <i data-lucide="printer"></i> View / Print Pass
                    </button>
                </div>
            </div>
        `;

        msgDiv.innerHTML = `
            <div class="avatar bot-avatar"><i data-lucide="check-circle-2"></i></div>
            <div class="message-content">
                <p>🎉 <strong>Booking Confirmed!</strong> Your record has been created in SQLite database <code>railbot.db</code>.</p>
                ${ticketHtml}
            </div>
        `;

        chatMessages.appendChild(msgDiv);
        if (window.lucide) lucide.createIcons();
        scrollToBottom();

        // Print modal handler
        msgDiv.querySelector(".btn-view-full-ticket").addEventListener("click", () => {
            openTicketModal(ticketHtml);
        });
    }

    // 4. Render PNR Widget
    function renderPNRWidget(data) {
        const { booking, passengers } = data;
        let passHtml = "";
        passengers.forEach((p, idx) => {
            passHtml += `
                <div style="display:flex; justify-content:space-between; font-size:13px; border-bottom:1px solid var(--border-color); padding:6px 0;">
                    <span>${idx + 1}. <strong>${escapeHtml(p.name)}</strong> (${p.age}/${p.gender})</span>
                    <span><strong style="color:var(--accent-green);">${p.status}</strong> [Coach ${p.coach_no}, Seat ${p.seat_no}]</span>
                </div>
            `;
        });

        return `
            <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:16px; margin-top:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:8px; margin-bottom:10px;">
                    <div>
                        <div style="font-size:11px; color:var(--text-muted);">PNR NUMBER</div>
                        <div style="font-family:var(--font-mono); font-size:18px; font-weight:bold; color:var(--accent-gold);">${booking.pnr}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:11px; color:var(--text-muted);">BOOKING STATUS</div>
                        <div style="color:var(--accent-green); font-weight:bold;">${booking.status}</div>
                    </div>
                </div>
                <div style="font-size:13px; margin-bottom:10px;">
                    <div><strong>${booking.train_name} (${booking.train_no})</strong></div>
                    <div style="color:var(--text-secondary);">${booking.source_code} ➔ ${booking.dest_code} | Date: ${booking.travel_date} | Class: ${booking.travel_class}</div>
                </div>
                <div style="margin-top:10px;">
                    <div style="font-size:11px; color:var(--text-muted); margin-bottom:4px;">PASSENGER STATUS</div>
                    ${passHtml}
                </div>
            </div>
        `;
    }

    // 5. Render Live Status Widget
    function renderLiveStatusWidget(data) {
        return `
            <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:16px; margin-top:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                    <div>
                        <strong style="font-size:16px; color:var(--accent-gold);">${data.trainName}</strong>
                        <div style="font-size:12px; color:var(--accent-green);">Status: ${data.status} (${data.delay} delay)</div>
                    </div>
                    <div style="font-size:13px; font-weight:bold; background:rgba(0,141,218,0.2); color:var(--accent-blue); padding:4px 8px; border-radius:6px;">
                        Speed: ${data.speed}
                    </div>
                </div>

                <div class="tracker-timeline">
                    <div class="timeline-step passed">
                        <div><strong>New Delhi (NDLS)</strong><div style="font-size:11px; color:var(--text-muted);">Departed on time</div></div>
                        <span class="badge-tag">Passed</span>
                    </div>
                    <div class="timeline-step current">
                        <div><strong>Kanpur Central (CNB)</strong><div style="font-size:11px; color:var(--text-muted);">Current Location</div></div>
                        <span class="badge-tag" style="background:rgba(255,157,35,0.2); color:var(--accent-gold);">Live</span>
                    </div>
                    <div class="timeline-step">
                        <div><strong>Prayagraj Junction (PRYJ)</strong><div style="font-size:11px; color:var(--text-muted);">Expected: 11:45 AM</div></div>
                        <span class="badge-tag" style="background:rgba(255,255,255,0.05); color:var(--text-muted);">Upcoming</span>
                    </div>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // PNR SEARCH VIEW LOGIC
    // =========================================================================
    btnSearchPnr.addEventListener("click", () => {
        const val = pnrSearchInput.value.trim();
        if (!val) return;
        const res = RailBotEngine.handlePNRInquiry(val);
        if (res.type === "PNR_STATUS") {
            pnrResultContainer.innerHTML = renderPNRWidget(res.data);
        } else {
            pnrResultContainer.innerHTML = `<div style="padding:20px; color:var(--accent-red);">${res.text}</div>`;
        }
    });

    // =========================================================================
    // BOOKINGS GRID VIEW LOGIC
    // =========================================================================
    function renderBookingsGrid() {
        const grid = document.getElementById("bookings-grid");
        const countBadge = document.getElementById("booking-count-badge");

        const bookings = RailBotDB.query(`SELECT * FROM bookings ORDER BY created_at DESC`);
        countBadge.textContent = `${bookings.length} Ticket(s)`;

        if (bookings.length === 0) {
            grid.innerHTML = `<div style="grid-column: span 3; text-align: center; padding: 40px; color: var(--text-muted);">No bookings found in database railbot.db. Start a new booking chat!</div>`;
            return;
        }

        let html = "";
        bookings.forEach(b => {
            const passengers = RailBotDB.query(`SELECT * FROM passengers WHERE pnr = ?`, [b.pnr]);
            html += `
                <div class="train-card" style="background:var(--bg-card);">
                    <div class="train-header">
                        <div>
                            <span class="train-name">${b.train_name}</span>
                            <div class="train-no">PNR: ${b.pnr}</div>
                        </div>
                        <span class="status-badge status-cnf">${b.status}</span>
                    </div>
                    <div style="font-size:12px; color:var(--text-secondary);">
                        <div>${b.source_code} ➔ ${b.dest_code} | Date: ${b.travel_date}</div>
                        <div>Class: ${b.travel_class} | Quota: ${b.quota} | Passengers: ${passengers.length}</div>
                        <div style="color:var(--accent-gold); font-weight:bold; margin-top:4px;">Total Fare: ₹${b.total_fare}</div>
                    </div>
                    <button class="btn-xs btn-outline btn-view-full-ticket" data-pnr="${b.pnr}" style="margin-top:8px; justify-content:center;">
                        <i data-lucide="file-text"></i> View Ticket Pass
                    </button>
                </div>
            `;
        });

        grid.innerHTML = html;
        if (window.lucide) lucide.createIcons();

        grid.querySelectorAll(".btn-view-full-ticket").forEach(btn => {
            btn.addEventListener("click", () => {
                const pnr = btn.getAttribute("data-pnr");
                const b = RailBotDB.query(`SELECT * FROM bookings WHERE pnr = ?`, [pnr])[0];
                const ps = RailBotDB.query(`SELECT * FROM passengers WHERE pnr = ?`, [pnr]);
                renderETicketMessage({ booking: b, passengers: ps });
                switchView(btnChatView, viewChat);
            });
        });
    }

    // Populate Live Status Select Dropdown
    function populateLiveTrainSelect() {
        const select = document.getElementById("live-train-select");
        const trains = RailBotDB.query(`SELECT train_no, train_name, source_code, dest_code FROM trains`);
        select.innerHTML = trains.map(t => `<option value="${t.train_no}">${t.train_no} - ${t.train_name} (${t.source_code} ➔ ${t.dest_code})</option>`).join('');
    }

    document.getElementById("btn-track-train").addEventListener("click", () => {
        const select = document.getElementById("live-train-select");
        const out = document.getElementById("live-tracker-output");
        const trainNo = select.value;
        const res = RailBotEngine.handleLiveStatusInquiry(trainNo);
        out.innerHTML = renderLiveStatusWidget(res.data);
        if (window.lucide) lucide.createIcons();
    });

    // =========================================================================
    // DATABASE INSPECTOR LOGIC (railbot.db)
    // =========================================================================
    window.onRailBotDBUpdate = function(summary) {
        if (dbRowSummary) {
            const total = summary.reduce((acc, s) => acc + s.count, 0);
            dbRowSummary.textContent = `${summary.length} tables • ${total} total rows`;
        }
    };

    // Table Tab Switcher
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            activeTableTab = btn.getAttribute("data-table");
            renderDBTable(activeTableTab);
        });
    });

    function renderDBTable(tableName) {
        const rows = RailBotDB.query(`SELECT * FROM ${tableName} LIMIT 100`);
        if (rows.length === 0) {
            dbTableOutput.innerHTML = `<div style="padding:20px; color:var(--text-muted); text-align:center;">Table '${tableName}' is empty.</div>`;
            return;
        }

        const headers = Object.keys(rows[0]);
        let thHtml = headers.map(h => `<th>${h}</th>`).join('');
        let trHtml = "";

        rows.forEach(r => {
            let tds = headers.map(h => `<td>${escapeHtml(String(r[h] ?? 'NULL'))}</td>`).join('');
            trHtml += `<tr>${tds}</tr>`;
        });

        dbTableOutput.innerHTML = `
            <table class="data-table">
                <thead><tr>${thHtml}</tr></thead>
                <tbody>${trHtml}</tbody>
            </table>
        `;
    }

    // Run Custom SQL Query
    btnRunSql.addEventListener("click", () => {
        const query = sqlQueryInput.value.trim();
        if (!query) return;

        if (query.toLowerCase().startsWith("select")) {
            const rows = RailBotDB.query(query);
            if (rows.length === 0) {
                dbTableOutput.innerHTML = `<div style="padding:20px; color:var(--text-muted);">Query executed cleanly. 0 rows returned.</div>`;
                return;
            }
            const headers = Object.keys(rows[0]);
            let thHtml = headers.map(h => `<th>${h}</th>`).join('');
            let trHtml = rows.map(r => `<tr>${headers.map(h => `<td>${escapeHtml(String(r[h] ?? 'NULL'))}</td>`).join('')}</tr>`).join('');
            dbTableOutput.innerHTML = `<table class="data-table"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table>`;
        } else {
            const ok = RailBotDB.run(query);
            dbTableOutput.innerHTML = `<div style="padding:20px; color:${ok ? 'var(--accent-green)' : 'var(--accent-red)'};">${ok ? 'SQL statement executed successfully.' : 'Failed to execute SQL statement.'}</div>`;
            renderDBTable(activeTableTab);
        }
    });

    // Export SQL Script file download
    function downloadExportSQL() {
        const sqlText = RailBotDB.exportSQLScript();
        const blob = new Blob([sqlText], { type: "text/plain;charset=utf-8" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "railbot.sql";
        link.click();
    }

    btnExportSql.addEventListener("click", downloadExportSQL);
    btnExportSql2.addEventListener("click", downloadExportSQL);

    btnResetDb.addEventListener("click", () => {
        if (confirm("Reset railbot.db SQLite database to initial seed data?")) {
            RailBotDB.resetDB();
            renderDBTable(activeTableTab);
        }
    });

    // Modal Handlers
    function openTicketModal(contentHtml) {
        modalTicketBody.innerHTML = contentHtml;
        ticketModal.style.display = "flex";
        if (window.lucide) lucide.createIcons();
    }

    modalCloseBtn.addEventListener("click", () => ticketModal.style.display = "none");
    btnModalCloseAction.addEventListener("click", () => ticketModal.style.display = "none");

    // Utilities
    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
    }

    function formatMarkdownText(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }
});
