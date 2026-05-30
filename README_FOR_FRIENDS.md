# Powerlink Ethiopia - Quick Setup Guide

Welcome to the Powerlink Ethiopia project! Follow these simple steps to set up the project on your local machine using PostgreSQL.

## Prerequisites
- Node.js (v18 or higher recommended)
- PostgreSQL (installed and running)

## Step 1: Database Setup
1. Open your terminal or a PostgreSQL GUI (like pgAdmin or DBeaver).
2. Create a new database named `power`.
   Using psql command line:
   ```bash
   psql -U postgres
   CREATE DATABASE power;
   \q
   ```
3. Import the database backup we provided (`database_dump.sql`):
   ```bash
   psql -U postgres -d power -f database_dump.sql
   ```
   *(Note: Replace `postgres` with your local PostgreSQL username if it is different, and you may be prompted for your PostgreSQL password)*

## Step 2: Backend Setup
1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install the backend dependencies:
   ```bash
   npm install
   ```
3. Copy the `.env.example` file to create your own `.env` file:
   - On Windows: `copy .env.example .env`
   - On Mac/Linux: `cp .env.example .env`
4. Open the `backend/.env` file in your code editor and update the `DATABASE_URL` with your own PostgreSQL username and password. 
   *(For example, if your Postgres password is `password` and username is `postgres`: `DATABASE_URL="postgresql://postgres:password@localhost:5432/power"`)*
5. Start the backend server:
   ```bash
   npm start
   ```
   You should see a message saying "Server is running on port 5000".

## Step 3: Frontend Setup
1. Open a **new** terminal (keep the backend terminal running) and navigate to the frontend folder:
   ```bash
   cd frontend/vite-project
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Start the frontend server:
   ```bash
   npm run dev
   ```
   You should see a local URL (e.g., `http://localhost:5173`). Open this URL in your browser.

## Step 4: Login Accounts
The database dump includes pre-configured test users. You can log in with any of these:

- **Admin**: `admin@powerlink.com` / `Admin@123`
- **Customer**: `customer@powerlink.com` / `Customer@123`
- **Supervisor**: `supervisor@powerlink.com` / `Supervisor@123`
- **Technician**: `technician@powerlink.com` / `Technician@123`

---
You're all set! The system should now be fully functioning on your local machine.
