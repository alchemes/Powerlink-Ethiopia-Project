#!/usr/bin/env node

/**
 * Simple User Creation Script
 * Creates test users directly in Supabase
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

// Initialize Supabase client
const supabaseUrl = 'https://agrhxdyxedihqucelcqm.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFncmh4ZHl4ZWRpaHF1Y2VsY3FtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzI2MzI5NzcsImV4cCI6MjA0ODIwODk3N30.yBNXJuvV_nIII3L681NtOw_ThnROIzh';

const supabase = createClient(supabaseUrl, supabaseKey);

const testUsers = [
    {
        email: 'admin@powerlink.com',
        username: 'admin',
        password: 'Admin@123',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin',
        phone: '+251911000001'
    },
    {
        email: 'customer@powerlink.com',
        username: 'customer',
        password: 'Customer@123',
        firstName: 'John',
        lastName: 'Doe',
        role: 'customer',
        phone: '+251911000002'
    },
    {
        email: 'supervisor@powerlink.com',
        username: 'supervisor',
        password: 'Supervisor@123',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'supervisor',
        phone: '+251911000003'
    },
    {
        email: 'technician@powerlink.com',
        username: 'technician',
        password: 'Technician@123',
        firstName: 'Mike',
        lastName: 'Johnson',
        role: 'technician',
        phone: '+251911000004'
    }
];

async function createUsers() {
    console.log('\n=== Creating Test Users ===\n');

    try {
        for (const user of testUsers) {
            try {
                // Hash password
                const passwordHash = await bcrypt.hash(user.password, 10);

                // Insert user
                const { data, error } = await supabase
                    .from('users')
                    .insert([
                        {
                            email: user.email,
                            username: user.username,
                            password_hash: passwordHash,
                            first_name: user.firstName,
                            last_name: user.lastName,
                            role: user.role,
                            phone: user.phone,
                            is_active: true
                        }
                    ]);

                if (error) {
                    if (error.message.includes('duplicate')) {
                        console.log(`⚠️  User already exists: ${user.email}`);
                    } else {
                        console.log(`❌ Failed to create ${user.email}: ${error.message}`);
                    }
                } else {
                    console.log(`✅ Created ${user.role}: ${user.email}`);
                }
            } catch (error) {
                console.log(`❌ Error creating ${user.email}: ${error.message}`);
            }
        }

        console.log('\n=== Test Credentials ===\n');
        testUsers.forEach(user => {
            console.log(`${user.role.toUpperCase()}`);
            console.log(`  Email:    ${user.email}`);
            console.log(`  Password: ${user.password}\n`);
        });

        console.log('✅ Done! Try logging in now.\n');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

createUsers();
