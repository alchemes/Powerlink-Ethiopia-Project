# Fix Registration Error - "Server error during registration"

## Problem
The registration is failing because the database is missing the new columns needed for the updated registration form.

## Solution
You need to add the new columns to your Supabase database.

## Steps to Fix

### 1. Open Supabase SQL Editor
1. Go to your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New Query"

### 2. Copy and Paste This SQL

```sql
-- Add new registration fields to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS bp_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS city VARCHAR(100),
ADD COLUMN IF NOT EXISTS woreda VARCHAR(100),
ADD COLUMN IF NOT EXISTS kebele VARCHAR(3),
ADD COLUMN IF NOT EXISTS house_plot_number VARCHAR(100),
ADD COLUMN IF NOT EXISTS nearby_landmark VARCHAR(255),
ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'individual',
ADD COLUMN IF NOT EXISTS organization_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS organization_type VARCHAR(100);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_bp_number ON users(bp_number);
CREATE INDEX IF NOT EXISTS idx_users_city ON users(city);
CREATE INDEX IF NOT EXISTS idx_users_woreda ON users(woreda);
CREATE INDEX IF NOT EXISTS idx_users_account_type ON users(account_type);
```

### 3. Run the Query
1. Click the "Run" button (or press Ctrl+Enter / Cmd+Enter)
2. Wait for the success message
3. You should see "Success. No rows returned"

### 4. Verify the Columns Were Added
Run this query to check:

```sql
SELECT column_name, data_type 
FROM information_schema.columns
WHERE table_name = 'users'
ORDER BY ordinal_position;
```

You should see the new columns:
- bp_number
- city
- woreda
- kebele
- house_plot_number
- nearby_landmark
- account_type
- organization_name
- organization_type

### 5. Test Registration Again
1. Go to your registration page
2. Try to register a new user
3. It should work now!

## What These Columns Do

- **bp_number**: Business Partner number (optional)
- **city**: User's city (e.g., Addis Ababa)
- **woreda**: User's woreda/district (e.g., Bole, 4 Kilo)
- **kebele**: User's kebele number (max 3 digits)
- **house_plot_number**: House or plot number (optional)
- **nearby_landmark**: Nearby landmark for easier location (optional)
- **account_type**: Individual or Business account
- **organization_name**: Organization name (for business accounts)
- **organization_type**: Type of organization (for business accounts)

## Still Getting Errors?

If you still see errors after running the SQL:

1. Check the backend console/terminal for detailed error messages
2. Make sure your backend server is running (`npm run dev` in backend folder)
3. Check that the DATABASE_URL in backend/.env is correct
4. Try restarting the backend server

## Alternative: Use the Migration File

The SQL is also available in:
`backend/database/add_registration_fields.sql`

You can copy the contents of that file and paste it into Supabase SQL Editor.
