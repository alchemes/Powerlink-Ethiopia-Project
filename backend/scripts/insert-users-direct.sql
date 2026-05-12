-- ============================================
-- Direct Insert Test Users
-- Password: Customer@123 (hashed with bcrypt)
-- Copy and paste this into Supabase SQL Editor
-- ============================================

-- Delete existing test users (optional - uncomment if needed)
-- DELETE FROM users WHERE email IN ('admin@powerlink.com', 'customer@powerlink.com', 'supervisor@powerlink.com', 'technician@powerlink.com');

-- Insert Admin User
-- Password: Admin@123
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
) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- Insert Customer User
-- Password: Customer@123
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
) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- Insert Supervisor User
-- Password: Supervisor@123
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
) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- Insert Technician User
-- Password: Technician@123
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
) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- Verify users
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
WHERE email IN ('admin@powerlink.com', 'customer@powerlink.com', 'supervisor@powerlink.com', 'technician@powerlink.com')
ORDER BY role;
