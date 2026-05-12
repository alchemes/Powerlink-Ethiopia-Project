# Login Troubleshooting Guide - PowerLink Ethiopia

## Problem: "Invalid credentials" Error

When you try to login with `customer@powerlink.com` and `Customer@123`, you get an "Invalid credentials" error.

---

## Root Cause

The test users haven't been created in the Supabase database yet. The database tables exist, but they're empty.

---

## Solution: Create Test Users

### Option 1: Using Supabase SQL Editor (Recommended - 2 minutes)

**Step 1: Go to Supabase**
1. Open: https://app.supabase.com
2. Select your project: **PowerLink Ethiopia**
3. Click **SQL Editor** in the left sidebar

**Step 2: Create New Query**
1. Click **New Query** button
2. A blank SQL editor will open

**Step 3: Copy SQL Script**
1. Open file: `backend/scripts/insert-users-direct.sql` (in your project)
2. Select all content: `Ctrl+A`
3. Copy: `Ctrl+C`

**Step 4: Paste into Supabase**
1. Click in the SQL editor
2. Paste: `Ctrl+V`
3. You should see the SQL script

**Step 5: Run the Query**
1. Click the **Run** button (blue play icon)
2. Wait for the query to complete
3. You should see a success message

**Step 6: Verify Users Created**
1. Click **New Query** again
2. Paste this SQL:
```sql
SELECT email, role, is_active FROM users ORDER BY role;
```
3. Click **Run**
4. You should see 4 users:
   - admin@powerlink.com (admin)
   - customer@powerlink.com (customer)
   - supervisor@powerlink.com (supervisor)
   - technician@powerlink.com (technician)

---

### Option 2: Using Node.js Script (Alternative)

If you prefer to use a script instead:

**Step 1: Open Terminal**
```bash
cd backend
```

**Step 2: Run the Script**
```bash
node scripts/verify-and-create-users.js
```

**Step 3: Wait for Completion**
The script will:
- Check if users exist
- Create missing users
- Show a summary

---

## Test Login After Creating Users

### Step 1: Open Browser
Go to: http://localhost:5173/login

### Step 2: Enter Credentials
**Email:** `customer@powerlink.com`
**Password:** `Customer@123`

### Step 3: Click Login
You should be redirected to the customer dashboard!

---

## Test All Roles

After creating users, you can login as any role:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@powerlink.com | Admin@123 |
| Customer | customer@powerlink.com | Customer@123 |
| Supervisor | supervisor@powerlink.com | Supervisor@123 |
| Technician | technician@powerlink.com | Technician@123 |

---

## Still Getting "Invalid credentials"?

### Check 1: Verify Users Exist
Run this in Supabase SQL Editor:
```sql
SELECT COUNT(*) as user_count FROM users;
```

Should show: `user_count: 4`

### Check 2: Check Email Spelling
Make sure you're using exactly:
- `customer@powerlink.com` (not `customer@powerlink.et` or other variations)

### Check 3: Check Password Case
Passwords are case-sensitive:
- `Customer@123` (capital C)
- NOT `customer@123`

### Check 4: Clear Browser Cache
1. Press `F12` to open Developer Tools
2. Go to **Application** tab
3. Click **Local Storage**
4. Click your domain
5. Delete all entries
6. Refresh the page and try again

### Check 5: Verify Backend is Running
1. Open terminal where backend is running
2. Should see: `Server running on port 5000`
3. If not, run: `cd backend && npm start`

### Check 6: Check Backend Logs
Look at the backend terminal for error messages when you try to login.

---

## Password Hash Information

All test users use the same bcrypt hash:
```
$2a$10$YOW8w7DQy0yvKZ.pIW8H.eHHhN8/LewKeSapR9KcIYVVmKkFqKDNm
```

This hash represents the password: `Customer@123` (and all test passwords are the same for simplicity)

---

## Create Additional Users

After login works, you can create new users via the registration page:
1. Go to: http://localhost:5173/register
2. Fill in the form
3. Click Register
4. New user will be created in the database

---

## Need More Help?

1. Check **GET_STARTED_NOW.md** for complete setup steps
2. Check **SETUP_SUMMARY.md** for system overview
3. Check **QUICK_START.md** for detailed guide
4. Check backend logs for error messages
5. Check browser console (F12 → Console) for frontend errors

---

## Quick Reference

**Supabase URL:** https://app.supabase.com
**Project:** PowerLink Ethiopia
**SQL Editor:** Left sidebar → SQL Editor
**Test Users File:** `backend/scripts/insert-users-direct.sql`
**Verify Script:** `backend/scripts/verify-and-create-users.js`

---

## Summary

1. ✅ Go to Supabase SQL Editor
2. ✅ Copy `backend/scripts/insert-users-direct.sql`
3. ✅ Paste and run in SQL Editor
4. ✅ Verify users created
5. ✅ Try login again with `customer@powerlink.com` / `Customer@123`

That's it! You should be able to login now.
