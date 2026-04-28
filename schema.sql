-- ============================================================
--  EVENT SEAT BOOKING SYSTEM — Database Schema
--  Normalized to 3NF (Third Normal Form)
--  Engine: InnoDB (required for FK constraints & transactions)
-- ============================================================

-- Drop and recreate the database to ensure a clean slate.
DROP DATABASE IF EXISTS seat_booking_db;
CREATE DATABASE seat_booking_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE seat_booking_db;

-- ────────────────────────────────────────────────────────────
-- TABLE 1: Users
--   Stores account credentials for people who book seats.
--   password_hash stores a bcrypt hash — never plain text.
-- ────────────────────────────────────────────────────────────
CREATE TABLE Users (
  user_id       INT            NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100)   NOT NULL,
  email         VARCHAR(150)   NOT NULL UNIQUE,
  password_hash VARCHAR(255)   NOT NULL,
  created_at    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id)
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- TABLE 2: Venues
--   Physical locations where events are held.
--   total_capacity denotes the maximum number of seats.
--   Kept separate (3NF) so multiple events can share a venue
--   without duplicating location data.
-- ────────────────────────────────────────────────────────────
CREATE TABLE Venues (
  venue_id       INT           NOT NULL AUTO_INCREMENT,
  name           VARCHAR(150)  NOT NULL,
  location       VARCHAR(255)  NOT NULL,
  total_capacity INT           NOT NULL,
  PRIMARY KEY (venue_id)
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- TABLE 3: Events
--   A show, concert, or gathering at a specific Venue.
--   venue_id FK → Venues.venue_id with CASCADE so deleting a
--   venue automatically removes all its events (and — via
--   further cascades — all related bookings).
-- ────────────────────────────────────────────────────────────
CREATE TABLE Events (
  event_id   INT           NOT NULL AUTO_INCREMENT,
  title      VARCHAR(200)  NOT NULL,
  event_date DATETIME      NOT NULL,
  venue_id   INT           NOT NULL,
  PRIMARY KEY (event_id),
  CONSTRAINT fk_events_venue
    FOREIGN KEY (venue_id) REFERENCES Venues(venue_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- TABLE 4: Seats
--   Individual physical seats inside a Venue.
--   seat_row  → e.g. 'A', 'B', 'C' …
--   seat_number → e.g. 1, 2, 3 …
--   status ENUM tracks the lifecycle of a seat:
--     'Available' → can be booked
--     'Locked'    → temporarily held (future: session-based)
--     'Booked'    → confirmed booking exists
--   Note: Seats belong to a Venue, not to an Event.
--   Event-level availability is managed through the Bookings table.
-- ────────────────────────────────────────────────────────────
CREATE TABLE Seats (
  seat_id     INT          NOT NULL AUTO_INCREMENT,
  venue_id    INT          NOT NULL,
  seat_row    VARCHAR(5)   NOT NULL,
  seat_number INT          NOT NULL,
  status      ENUM('Available', 'Locked', 'Booked') NOT NULL DEFAULT 'Available',
  PRIMARY KEY (seat_id),
  CONSTRAINT fk_seats_venue
    FOREIGN KEY (venue_id) REFERENCES Venues(venue_id)
    ON DELETE CASCADE,
  -- Composite unique: no duplicate seat positions in the same venue
  UNIQUE KEY uq_seat_position (venue_id, seat_row, seat_number)
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- TABLE 5: Bookings
--   Junction table linking Users → Events → Seats.
--   booking_time records when the record was created.
--   status ENUM:
--     'Pending'   → payment not yet confirmed
--     'Confirmed' → payment done; seat is now Booked
--     'Cancelled' → booking was revoked
--   The TRIGGER below watches for Confirmed updates.
-- ────────────────────────────────────────────────────────────
CREATE TABLE Bookings (
  booking_id   INT  NOT NULL AUTO_INCREMENT,
  user_id      INT  NOT NULL,
  event_id     INT  NOT NULL,
  seat_id      INT  NOT NULL,
  booking_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status       ENUM('Pending', 'Confirmed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  PRIMARY KEY (booking_id),
  CONSTRAINT fk_bookings_user
    FOREIGN KEY (user_id)  REFERENCES Users(user_id)  ON DELETE CASCADE,
  CONSTRAINT fk_bookings_event
    FOREIGN KEY (event_id) REFERENCES Events(event_id) ON DELETE CASCADE,
  CONSTRAINT fk_bookings_seat
    FOREIGN KEY (seat_id)  REFERENCES Seats(seat_id)  ON DELETE CASCADE
) ENGINE=InnoDB;

-- ────────────────────────────────────────────────────────────
-- TRIGGER: After_Booking_Confirmed
--   Fires AFTER an UPDATE on the Bookings table.
--   When a booking's status transitions to 'Confirmed',
--   this trigger automatically marks the associated Seat
--   as 'Booked' — keeping the two tables in sync without
--   requiring the application layer to issue a second query.
-- ────────────────────────────────────────────────────────────
DELIMITER $$

CREATE TRIGGER After_Booking_Confirmed
AFTER UPDATE ON Bookings
FOR EACH ROW
BEGIN
  IF NEW.status = 'Confirmed' AND OLD.status <> 'Confirmed' THEN
    UPDATE Seats
    SET    status = 'Booked'
    WHERE  seat_id = NEW.seat_id;
  END IF;
END$$

DELIMITER ;


-- ============================================================
--  SEED DATA — sample venue, events, seats & a demo user
-- ============================================================

-- Demo venues
INSERT INTO Venues (name, location, total_capacity) VALUES
  ('Grand Arena',     'New Delhi, India',    200),
  ('Metro Hall',      'Mumbai, India',        80),
  ('Skyline Theatre', 'Bangalore, India',    120);

-- Demo events
INSERT INTO Events (title, event_date, venue_id) VALUES
  ('Rock the Capital — Live Concert', '2026-06-15 19:00:00', 1),
  ('Mumbai Jazz Night',               '2026-07-04 20:00:00', 2),
  ('Tech Summit Bangalore 2026',      '2026-08-20 09:00:00', 3),
  ('Grand Arena Classical Evening',   '2026-09-10 18:30:00', 1);

-- Demo seats for Grand Arena (venue_id=1): rows A-E, seats 1-10
INSERT INTO Seats (venue_id, seat_row, seat_number, status) VALUES
  (1,'A',1,'Available'),(1,'A',2,'Available'),(1,'A',3,'Available'),(1,'A',4,'Available'),(1,'A',5,'Available'),
  (1,'A',6,'Available'),(1,'A',7,'Available'),(1,'A',8,'Available'),(1,'A',9,'Available'),(1,'A',10,'Available'),
  (1,'B',1,'Available'),(1,'B',2,'Available'),(1,'B',3,'Available'),(1,'B',4,'Available'),(1,'B',5,'Available'),
  (1,'B',6,'Available'),(1,'B',7,'Available'),(1,'B',8,'Available'),(1,'B',9,'Available'),(1,'B',10,'Available'),
  (1,'C',1,'Available'),(1,'C',2,'Available'),(1,'C',3,'Available'),(1,'C',4,'Available'),(1,'C',5,'Available'),
  (1,'C',6,'Available'),(1,'C',7,'Available'),(1,'C',8,'Available'),(1,'C',9,'Available'),(1,'C',10,'Available'),
  (1,'D',1,'Available'),(1,'D',2,'Available'),(1,'D',3,'Available'),(1,'D',4,'Available'),(1,'D',5,'Available'),
  (1,'D',6,'Available'),(1,'D',7,'Available'),(1,'D',8,'Available'),(1,'D',9,'Available'),(1,'D',10,'Available'),
  (1,'E',1,'Available'),(1,'E',2,'Available'),(1,'E',3,'Available'),(1,'E',4,'Available'),(1,'E',5,'Available'),
  (1,'E',6,'Available'),(1,'E',7,'Available'),(1,'E',8,'Available'),(1,'E',9,'Available'),(1,'E',10,'Available');

-- Demo seats for Metro Hall (venue_id=2): rows A-D, seats 1-8
INSERT INTO Seats (venue_id, seat_row, seat_number, status) VALUES
  (2,'A',1,'Available'),(2,'A',2,'Available'),(2,'A',3,'Available'),(2,'A',4,'Available'),
  (2,'A',5,'Available'),(2,'A',6,'Available'),(2,'A',7,'Available'),(2,'A',8,'Available'),
  (2,'B',1,'Available'),(2,'B',2,'Available'),(2,'B',3,'Available'),(2,'B',4,'Available'),
  (2,'B',5,'Available'),(2,'B',6,'Available'),(2,'B',7,'Available'),(2,'B',8,'Available'),
  (2,'C',1,'Available'),(2,'C',2,'Available'),(2,'C',3,'Available'),(2,'C',4,'Available'),
  (2,'C',5,'Available'),(2,'C',6,'Available'),(2,'C',7,'Available'),(2,'C',8,'Available'),
  (2,'D',1,'Available'),(2,'D',2,'Available'),(2,'D',3,'Available'),(2,'D',4,'Available'),
  (2,'D',5,'Available'),(2,'D',6,'Available'),(2,'D',7,'Available'),(2,'D',8,'Available');

-- Demo seats for Skyline Theatre (venue_id=3): rows A-C, seats 1-6
INSERT INTO Seats (venue_id, seat_row, seat_number, status) VALUES
  (3,'A',1,'Available'),(3,'A',2,'Available'),(3,'A',3,'Available'),
  (3,'A',4,'Available'),(3,'A',5,'Available'),(3,'A',6,'Available'),
  (3,'B',1,'Available'),(3,'B',2,'Available'),(3,'B',3,'Available'),
  (3,'B',4,'Available'),(3,'B',5,'Available'),(3,'B',6,'Available'),
  (3,'C',1,'Available'),(3,'C',2,'Available'),(3,'C',3,'Available'),
  (3,'C',4,'Available'),(3,'C',5,'Available'),(3,'C',6,'Available');

-- Demo user  (password = 'password123')
-- Run `node backend/seed-demo-user.js` after first import to set a real bcrypt hash.
-- Or just sign up at /login to create your own account.
INSERT INTO Users (name, email, password_hash) VALUES
  ('Demo User', 'demo@example.com',
   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.');
