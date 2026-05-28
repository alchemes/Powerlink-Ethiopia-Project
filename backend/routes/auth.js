const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const router = express.Router();

// Register endpoint
router.post('/register', async (req, res) => {
  try {
    const { 
      email, 
      password, 
      firstName, 
      lastName, 
      userType, 
      phone,
      bpNumber,
      city,
      woreda,
      kebele,
      housePlotNumber,
      nearbyLandmark,
      accountType,
      organizationName,
      organizationType
    } = req.body;

    // Use a transaction so both users and customer_profiles are created together
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Check if user already exists (by email or username)
      const username = email.split('@')[0];
      const userExists = await client.query('SELECT * FROM public.users WHERE email = $1 OR username = $2', [email, username]);
      if (userExists.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'User already exists' });
      }

      // Hash password
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      // Determine role - default to 'customer' if not specified
      let role = userType || 'customer';
      // accountType may also indicate business
      if ((accountType && accountType.toLowerCase() === 'business') || (userType && userType.toLowerCase() === 'business')) {
        role = 'business';
      }

      // Construct full address from components
      // Accept `subCity` (camelCase) from frontend, or fallback to `kebele` for compatibility
      const subCity = req.body.subCity || req.body.subcity || kebele || null;

      const fullAddress = [city, woreda, subCity, housePlotNumber, nearbyLandmark]
        .filter(Boolean)
        .join(', ');

      // Insert into Supabase `public.users` table (schema uses different column names)
      const insertUserText = `INSERT INTO public.users (
        username, email, password, "phoneNumber", "languagePreference", role, "isActive"
      ) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING "userID", username, email, role, "isActive"`;

      const newUserRes = await client.query(insertUserText, [
        username,
        email,
        passwordHash,
        phone || null,
        (req.body.languagePreference || 'English'),
        role,
        true
      ]);

      const createdUser = newUserRes.rows[0];

      // If this is an individual customer, create a customer_profiles row;
      // if business, create a business_profiles row
      let createdProfile = null;
      if (role === 'customer') {
        const userIdForProfile = createdUser.userID;
        const insertProfileText = `INSERT INTO public.customer_profiles (
          "userID", firstName, lastName, "pbNumber", city, woreda, subcity, "housePlotNumber", "nearbyLandmark"
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`;

        const profileRes = await client.query(insertProfileText, [
          userIdForProfile,
          firstName || null,
          lastName || null,
          bpNumber || null,
          city || null,
          woreda || null,
          subCity || null,
          housePlotNumber || null,
          nearbyLandmark || null
        ]);

        createdProfile = profileRes.rows[0];
      } else if (role === 'business') {
        const userIdForProfile = createdUser.userID;
        const insertBusinessText = `INSERT INTO public.business_profiles (
          "userID", "organizationName", "organizationType"
        ) VALUES ($1,$2,$3) RETURNING *`;

        const businessRes = await client.query(insertBusinessText, [
          userIdForProfile,
          organizationName || null,
          organizationType || null
        ]);

        // Also save individual contact/profile info in customer_profiles
        const insertProfileText = `INSERT INTO public.customer_profiles (
          "userID", firstName, lastName, "pbNumber", city, woreda, subcity, "housePlotNumber", "nearbyLandmark"
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`;

        const custRes = await client.query(insertProfileText, [
          userIdForProfile,
          firstName || null,
          lastName || null,
          bpNumber || null,
          city || null,
          woreda || null,
          subCity || null,
          housePlotNumber || null,
          nearbyLandmark || null
        ]);

        createdProfile = businessRes.rows[0];
        // attach customer profile for response convenience
        createdProfile.customerProfile = custRes.rows[0];
      }

      await client.query('COMMIT');

      // Return created user summary (include profile names if available)
      const userResponse = {
        id: createdUser.userID,
        email: createdUser.email,
        username: createdUser.username,
        role: createdUser.role
      };

      if (createdProfile) {
        if (role === 'customer') {
          userResponse.firstName = createdProfile.firstname || createdProfile.firstName || null;
          userResponse.lastName = createdProfile.lastname || createdProfile.lastName || null;
        } else if (role === 'business') {
          userResponse.organizationName = createdProfile.organizationName || createdProfile.organization_name || null;
          userResponse.organizationType = createdProfile.organizationType || createdProfile.organization_type || null;
          if (createdProfile.customerProfile) {
            userResponse.firstName = createdProfile.customerProfile.firstname || createdProfile.customerProfile.firstName || null;
            userResponse.lastName = createdProfile.customerProfile.lastname || createdProfile.customerProfile.lastName || null;
          }
        }
      }

      // Include phone and BP number in registration response for frontend convenience
      if (phone) userResponse.phone = phone;
      userResponse.pbNumber = createdProfile ? (createdProfile.pbnumber || createdProfile.pbNumber || null) : null;

      res.status(201).json({
        message: 'User registered successfully',
        user: userResponse
      });
    } catch (txErr) {
      await client.query('ROLLBACK');
      console.error('Transaction error during registration:', txErr);
      throw txErr;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Registration error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Server error during registration',
      details: error.message 
    });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('Login attempt for:', email);

    // Find user by email or username in public.users
    console.log('Querying database...');
    const user = await pool.query(
      'SELECT * FROM public.users WHERE email = $1 OR username = $1',
      [email]
    );

    console.log('Query result:', user.rows.length, 'users found');

    if (user.rows.length === 0) {
      console.log('No user found with email:', email);
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const userData = user.rows[0];
    console.log('User found:', userData.email, 'Role:', userData.role);

    // Check password (supabase schema stores password in `password` column)
    console.log('Checking password...');
    const validPassword = await bcrypt.compare(password, userData.password);
    console.log('Password valid:', validPassword);

    if (!validPassword) {
      console.log('Invalid password for user:', email);
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token with role
    const token = jwt.sign(
      { userId: userData.userID, email: userData.email, role: userData.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log('Login successful for:', email);

    // Try to fetch customer profile to return names
    let profile = null;
    try {
      const profRes = await pool.query('SELECT firstName, lastName FROM public.customer_profiles WHERE "userID" = $1 LIMIT 1', [userData.userID]);
      if (profRes.rows.length > 0) profile = profRes.rows[0];
    } catch (e) {
      console.warn('Failed to fetch profile for user', userData.userID, e.message);
    }

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: userData.userID,
        email: userData.email,
        username: userData.username,
        firstName: profile ? profile.firstname || profile.firstName : null,
        lastName: profile ? profile.lastname || profile.lastName : null,
        role: userData.role,
        phoneNumber: userData.phonenumber || userData.phoneNumber || null,
        pbNumber: profile ? (profile.pbnumber || profile.pbNumber || null) : null
      }
    });

  } catch (error) {
    console.error('Login error:', error.message);
    console.error('Error details:', error);
    res.status(500).json({ 
      error: 'Server error during login',
      details: error.message 
    });
  }
});

module.exports = router;
