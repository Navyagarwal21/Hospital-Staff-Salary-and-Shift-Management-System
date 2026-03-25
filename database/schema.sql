-- Hospital Staff Salary & Shift Management System
-- Database Schema

CREATE DATABASE IF NOT EXISTS hospital_mgmt;
USE hospital_mgmt;

-- Admins table
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Departments table
CREATE TABLE IF NOT EXISTS departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shifts table
CREATE TABLE IF NOT EXISTS shifts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    hours_per_day DECIMAL(4,2) NOT NULL DEFAULT 8.00
);

-- Staff table
CREATE TABLE IF NOT EXISTS staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(100) NOT NULL,
    department_id INT NOT NULL,
    shift_id INT,
    basic_salary DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    joining_date DATE NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    status ENUM('active','inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
    FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE SET NULL
);

-- Attendance table
CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    staff_id INT NOT NULL,
    attendance_date DATE NOT NULL,
    status ENUM('present','absent','half_day','leave') NOT NULL DEFAULT 'present',
    shift_id INT,
    overtime_hours DECIMAL(4,2) DEFAULT 0.00,
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_attendance (staff_id, attendance_date),
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
    FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE SET NULL
);

-- Salary records table
CREATE TABLE IF NOT EXISTS salary_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    staff_id INT NOT NULL,
    month INT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INT NOT NULL,
    basic_salary DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_working_days INT NOT NULL DEFAULT 0,
    days_present INT NOT NULL DEFAULT 0,
    days_absent INT NOT NULL DEFAULT 0,
    total_overtime_hours DECIMAL(6,2) DEFAULT 0.00,
    overtime_pay DECIMAL(10,2) DEFAULT 0.00,
    deductions DECIMAL(10,2) DEFAULT 0.00,
    net_salary DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_salary (staff_id, month, year),
    FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
);

-- Seed default shifts
INSERT IGNORE INTO shifts (name, start_time, end_time, hours_per_day) VALUES
    ('Morning',  '06:00:00', '14:00:00', 8.00),
    ('Afternoon','14:00:00', '22:00:00', 8.00),
    ('Night',    '22:00:00', '06:00:00', 8.00),
    ('General',  '09:00:00', '17:00:00', 8.00);

-- Seed default admin (password: admin123)
-- Hash generated with bcryptjs: bcrypt.hash('admin123', 10)
INSERT IGNORE INTO admins (username, password)
VALUES ('admin', '$2b$10$4UtjMNKVXRRQeeHPq3cPXuzeg2ytDKI80G49XGC9YDRRMtTTDNfL6');
