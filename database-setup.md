# Database Setup and Troubleshooting Guide

## Option 1: Install MySQL (Recommended)

### Download and Install MySQL:
1. Go to https://dev.mysql.com/downloads/mysql/
2. Download MySQL Community Server for Windows
3. Run the installer and follow the setup wizard
4. Remember the root password you set during installation

### Start MySQL Service:
```powershell
# Start MySQL service
net start mysql80

# Or if using MySQL 5.7
net start mysql57
```

### Create Database and User:
```sql
-- Connect to MySQL as root
mysql -u root -p

-- Create database
CREATE DATABASE chatbot_db;

-- Create user with proper privileges
CREATE USER 'chatbot_user'@'localhost' IDENTIFIED BY 'chatbot_user';
GRANT ALL PRIVILEGES ON chatbot_db.* TO 'chatbot_user'@'localhost';
FLUSH PRIVILEGES;

-- Exit MySQL
EXIT;
```

## Option 2: Use XAMPP (Easier for Development)

### Install XAMPP:
1. Download XAMPP from https://www.apachefriends.org/
2. Install and start Apache and MySQL services from XAMPP Control Panel
3. Open phpMyAdmin (http://localhost/phpmyadmin)
4. Create database `chatbot_db`
5. Create user `chatbot_user` with password `chatbot_user`

## Option 3: Use Alternative Database (SQLite)

If you want a simpler setup without MySQL installation:

1. Install better-sqlite3:
```bash
npm install better-sqlite3 @types/better-sqlite3
```

2. Create a new database configuration file:
```typescript
// src/libs/sqlite-db.ts
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'products.db');
const db = new Database(dbPath);

// Create products table
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    price REAL NOT NULL,
    description TEXT,
    category TEXT,
    image_url TEXT,
    slug TEXT,
    inventory INTEGER DEFAULT 100
  );
`);

export { db };
```

## Testing Database Connection

Create a test script to verify your database connection:
```javascript
// test-db.js
const mysql = require('mysql2/promise');

async function testConnection() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'chatbot_user',
      password: 'chatbot_user',
      database: 'chatbot_db'
    });
    
    console.log('✅ Database connection successful!');
    await connection.end();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
  }
}

testConnection();
```

Run the test:
```bash
node test-db.js
```
