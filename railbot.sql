-- =========================================================================
-- RailBot - Indian Railways Ticket Booking Database Dump (railbot.sql)
-- Database Name: railbot
-- Description: Complete SQL schema and pre-populated seed data for Indian 
--              Railways stations, trains, bookings, passengers, and chat history.
-- =========================================================================

-- 1. STATIONS TABLE
CREATE TABLE IF NOT EXISTS stations (
    station_code VARCHAR(10) PRIMARY KEY,
    station_name VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    zone VARCHAR(10) NOT NULL
);

-- 2. TRAINS TABLE
CREATE TABLE IF NOT EXISTS trains (
    train_no VARCHAR(10) PRIMARY KEY,
    train_name VARCHAR(150) NOT NULL,
    source_code VARCHAR(10) NOT NULL,
    dest_code VARCHAR(10) NOT NULL,
    dep_time VARCHAR(10) NOT NULL,
    arr_time VARCHAR(10) NOT NULL,
    duration VARCHAR(20) NOT NULL,
    fare_1a INTEGER DEFAULT 0,
    fare_2a INTEGER DEFAULT 0,
    fare_3a INTEGER DEFAULT 0,
    fare_sl INTEGER DEFAULT 0,
    fare_cc INTEGER DEFAULT 0,
    fare_ec INTEGER DEFAULT 0,
    runs_on VARCHAR(100) NOT NULL,
    FOREIGN KEY (source_code) REFERENCES stations(station_code),
    FOREIGN KEY (dest_code) REFERENCES stations(station_code)
);

-- 3. BOOKINGS TABLE
CREATE TABLE IF NOT EXISTS bookings (
    pnr VARCHAR(10) PRIMARY KEY,
    train_no VARCHAR(10) NOT NULL,
    train_name VARCHAR(150) NOT NULL,
    source_code VARCHAR(10) NOT NULL,
    dest_code VARCHAR(10) NOT NULL,
    travel_date DATE NOT NULL,
    travel_class VARCHAR(10) NOT NULL,
    quota VARCHAR(20) NOT NULL,
    status VARCHAR(50) NOT NULL,
    total_fare INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. PASSENGERS TABLE
CREATE TABLE IF NOT EXISTS passengers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pnr VARCHAR(10) NOT NULL,
    name VARCHAR(100) NOT NULL,
    age INTEGER NOT NULL,
    gender VARCHAR(20) NOT NULL,
    berth_pref VARCHAR(30),
    seat_no VARCHAR(20),
    coach_no VARCHAR(10),
    status VARCHAR(20) NOT NULL,
    FOREIGN KEY (pnr) REFERENCES bookings(pnr) ON DELETE CASCADE
);

-- 5. CHAT_HISTORY TABLE
CREATE TABLE IF NOT EXISTS chat_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    payload_json TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================================
-- SEED DATA INSERTIONS
-- =========================================================================

-- Stations Seed
INSERT INTO stations (station_code, station_name, city, state, zone) VALUES 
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

-- Trains Seed
INSERT INTO trains (train_no, train_name, source_code, dest_code, dep_time, arr_time, duration, fare_1a, fare_2a, fare_3a, fare_sl, fare_cc, fare_ec, runs_on) VALUES 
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

-- Initial Booking Record
INSERT INTO bookings (pnr, train_no, train_name, source_code, dest_code, travel_date, travel_class, quota, status, total_fare, created_at) VALUES 
('2481950372', '12952', 'New Delhi Tejas Rajdhani', 'NDLS', 'MMCT', '2026-07-28', '3A', 'General', 'CNF (Confirmed)', 2240, CURRENT_TIMESTAMP);

-- Initial Passengers
INSERT INTO passengers (pnr, name, age, gender, berth_pref, seat_no, coach_no, status) VALUES 
('2481950372', 'Rohan Sharma', 29, 'Male', 'Lower', 'B3-42', 'B3', 'CNF'),
('2481950372', 'Priya Sharma', 26, 'Female', 'Middle', 'B3-43', 'B3', 'CNF');
