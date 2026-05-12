# Registration System Setup Guide

## Overview
The registration system now includes a comprehensive multi-step form with the following features:

### Step 0: BP Number Question
- Asks users if they have a BP (Business Partner) Number
- Two paths:
  - **Yes**: BP Number becomes required field
  - **No**: BP Number becomes optional (email-based registration)

### Step 1: Basic Information
- BP Number (conditional - required if user said "Yes", disabled if "No")
- First Name ✓ Required
- Last Name ✓ Required
- Email ✓ Required (for notifications)
- Phone Number ✓ Required (for SMS updates)
- Username ✓ Required (must be unique)
- Password ✓ Required (minimum 8 characters)
- Confirm Password ✓ Required

### Step 2: Address & Location
- Full Address ✓ Required (textarea for full physical address)
- Map Location ✓ Required (OpenStreetMap with GPS coordinates)
- Language Preference ✓ Required (English or Amharic)

### Step 3: Account Type
- Individual or Business selection
- **Business Only Fields:**
  - Organization Name ✓ Required
  - Organization Type ✓ Required (dropdown with options)

## Database Setup

### For Existing Databases
Run this SQL in Supabase SQL Editor to add new columns:

```sql
-- Add new registration fields
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS bp_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS map_location JSONB,
ADD COLUMN IF NOT EXISTS language_preference VARCHAR(20) DEFAULT 'english',
ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'individual',
ADD COLUMN IF NOT EXISTS organization_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS organization_type VARCHAR(100);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_bp_number ON users(bp_number);
CREATE INDEX IF NOT EXISTS idx_users_account_type ON users(account_type);
```

Or run the migration file:
```bash
# The SQL is in: backend/database/add_registration_fields.sql
# Copy and paste into Supabase SQL Editor
```

### For New Databases
Use the updated `SUPABASE_TABLES.sql` file which includes all fields.

## Backend Changes

### Updated Files
- `backend/routes/auth.js` - Registration endpoint now accepts all new fields
- `backend/database/add_registration_fields.sql` - Migration script for existing databases
- `SUPABASE_TABLES.sql` - Updated schema with new fields

### Registration Endpoint
The `/api/auth/register` endpoint now accepts:
```javascript
{
  email, username, password, firstName, lastName, phone,
  bpNumber,              // Optional (null if user doesn't have one)
  address,               // Full physical address
  mapLocation,           // JSON object with coordinates and address
  languagePreference,    // 'english' or 'amharic'
  accountType,           // 'individual' or 'business'
  organizationName,      // Required if accountType = 'business'
  organizationType       // Required if accountType = 'business'
}
```

## Frontend Changes

### Updated Files
- `frontend/vite-project/src/Auth/Register.jsx` - Complete multi-step registration form

### Features
1. **Step 0**: BP Number question with large button selection
2. **Step 1**: Basic info with conditional BP Number field
3. **Step 2**: Address with OpenStreetMap integration
4. **Step 3**: Account type with conditional business fields
5. **Progress Indicator**: Shows current step (1/3, 2/3, 3/3)
6. **Back Navigation**: Users can go back to previous steps
7. **Validation**: Each step validates before proceeding
8. **Success Screen**: Shows after successful registration

### Map Integration
- Uses OpenStreetMap (Leaflet) - no API key needed
- Shows current location automatically
- Allows selecting location by clicking on map
- Displays full address from reverse geocoding
- Stores coordinates and address in database

## Testing the Registration

### Test Flow 1: With BP Number
1. Go to `/register`
2. Click "Yes, I have" on BP Number question
3. Fill in all required fields including BP Number
4. Select location on map
5. Choose account type (Individual or Business)
6. Submit registration

### Test Flow 2: Without BP Number
1. Go to `/register`
2. Click "No, I don't" on BP Number question
3. BP Number field will be disabled/optional
4. Fill in all other required fields
5. Select location on map
6. Choose account type
7. Submit registration

### Test Flow 3: Business Account
1. Complete either flow above
2. On Step 3, select "Business" account type
3. Additional fields appear: Organization Name and Type
4. Fill in business details
5. Submit registration

## Verification

### Check Database
After registration, verify the user was created:
```sql
SELECT 
  id, email, username, first_name, last_name, 
  bp_number, address, language_preference, 
  account_type, organization_name, organization_type,
  map_location
FROM users 
ORDER BY created_at DESC 
LIMIT 5;
```

### Check Map Location
The `map_location` field stores JSON:
```json
{
  "lat": 9.0320,
  "lng": 38.7469,
  "address": "Bole, Addis Ababa, Ethiopia"
}
```

## Next Steps

1. **Run Database Migration**: Add new columns to users table
2. **Test Registration**: Try both BP Number flows
3. **Verify Data**: Check that all fields are saved correctly
4. **Test Login**: Ensure newly registered users can login

## Notes

- BP Number is optional - users can register without it
- Map location is required - ensures accurate service delivery
- Language preference affects future notifications
- Business accounts require organization details
- All passwords are hashed with bcrypt (10 rounds)
- JWT tokens include user role for authorization
