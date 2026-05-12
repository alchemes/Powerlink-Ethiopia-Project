-- ============================================
-- Insert Test Users for PowerLink Ethiopia
-- Copy and paste this into Supabase SQL Editor
-- ============================================

-- Note: Passwords are hashed using bcrypt with 10 salt rounds
-- Admin password: Admin@123
-- Customer password: Customer@123
-- Supervisor password: Supervisor@123
-- Technician password: Technician@123

-- 1. Admin User
INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
VALUES (
    'admin@powerlink.com',
    'admin',
    '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm',
    'Admin',
    'User',
    'admin',
    '+251911000001',
    true
) ON CONFLICT (email) DO NOTHING;

-- 2. Customer User
INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
VALUES (
    'customer@powerlink.com',
    'customer',
    '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm',
    'John',
    'Doe',
    'customer',
    '+251911000002',
    true
) ON CONFLICT (email) DO NOTHING;

-- 3. Supervisor User
INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
VALUES (
    'supervisor@powerlink.com',
    'supervisor',
    '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm',
    'Jane',
    'Smith',
    'supervisor',
    '+251911000003',
    true
) ON CONFLICT (email) DO NOTHING;

-- 4. Technician User
INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
VALUES (
    'technician@powerlink.com',
    'technician',
    '$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm',
    'Mike',
    'Johnson',
    'technician',
    '+251911000004',
    true
) ON CONFLICT (email) DO NOTHING;

-- ============================================
-- Verify Users Created
-- ============================================
SELECT 
    id,
    email,
    username,
    first_name,
    last_name,
    role,
    phone,
    is_active,
    created_at
FROM users
ORDER BY role;

-- ============================================
-- Test Credentials
-- ============================================
-- Admin:       admin@powerlink.com / Admin@123
-- Customer:    customer@powerlink.com / Customer@123
-- Supervisor:  supervisor@powerlink.com / Supervisor@123
-- Technician:  technician@powerlink.com / Technician@123
