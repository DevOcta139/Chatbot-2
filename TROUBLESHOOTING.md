# Customer Assistant Troubleshooting Guide

This guide will help you resolve the connection timeout and connection refused errors you're experiencing.

## 🚨 Error Summary

You're encountering:
- **ETIMEDOUT**: Connection timeout to external services (OpenAI API)
- **ECONNREFUSED**: Connection refused (MySQL database not running)

## 🔧 Quick Fix Solutions

### Option 1: Install Required Dependencies (Recommended for Production)

1. **Install SQLite for easier development:**
   ```bash
   npm install better-sqlite3 @types/better-sqlite3
   ```

2. **Test your connections:**
   ```bash
   node test-connections.js
   ```

### Option 2: Set Up MySQL Database

Follow the instructions in `database-setup.md` to install and configure MySQL.

### Option 3: Use SQLite Fallback (Quickest Solution)

If you want to get up and running immediately:

1. **Install SQLite:**
   ```bash
   npm install better-sqlite3 @types/better-sqlite3
   ```

2. **Modify your API route to use SQLite fallback:**

Create `src/app/api/customer-assistant/route-with-sqlite.ts`:

```typescript
// Import SQLite fallback at the top
import { getAllProducts } from '../../../libs/sqlite-fallback';

// Replace the database query section with:
try {
  const products = getAllProducts();
  // Continue with existing logic...
} catch (error) {
  console.error('SQLite error:', error);
  // Use hardcoded fallback products
}
```

## 📋 Step-by-Step Troubleshooting

### 1. Check Environment Variables

Ensure your `.env` file contains:
```env
OPENAI_API_KEY="your-actual-openai-key"
WP_DB_HOST="localhost"
WP_DB_NAME="chatbot_db"  
WP_DB_USER="chatbot_user"
WP_DB_PASSWORD="chatbot_user"
```

### 2. Test Database Connection

Run the connection test:
```bash
node test-connections.js
```

If database test fails:

**For Windows (choose one):**

**Option A: Install MySQL**
1. Download MySQL from https://dev.mysql.com/downloads/mysql/
2. Install and start MySQL service
3. Create database and user as shown in `database-setup.md`

**Option B: Install XAMPP (Easier)**
1. Download XAMPP from https://www.apachefriends.org/
2. Install and start Apache + MySQL from XAMPP Control Panel
3. Open http://localhost/phpmyadmin
4. Create database `chatbot_db`

**Option C: Use SQLite (Fastest)**
```bash
npm install better-sqlite3 @types/better-sqlite3
```

### 3. Fix OpenAI API Issues

If OpenAI test fails:

1. **Check API Key:**
   - Go to https://platform.openai.com/api-keys
   - Generate a new API key if needed
   - Update `.env` file with the new key

2. **Check Credits:**
   - Ensure you have available credits in your OpenAI account

3. **Test API Key:**
   ```bash
   curl -H "Authorization: Bearer YOUR_API_KEY" https://api.openai.com/v1/models
   ```

### 4. Network and Firewall Issues

If you're still getting timeouts:

1. **Check Windows Firewall:**
   - Allow Node.js through Windows Firewall
   - Allow MySQL (port 3306) if using MySQL

2. **Check Antivirus:**
   - Temporarily disable antivirus to test
   - Add Node.js and MySQL to antivirus exceptions

3. **Check Internet Connection:**
   - Ensure you can access https://api.openai.com

### 5. Port Conflicts

If port 3000 is in use:
```bash
# Kill process using port 3000
netstat -ano | findstr :3000
taskkill /PID <PID_NUMBER> /F

# Or use a different port
npm run dev -- -p 3001
```

## 🎯 Immediate Quick Fix

To get your application working **right now**:

1. **Install SQLite:**
   ```bash
   npm install better-sqlite3
   ```

2. **Update your API route** to use the improved error handling I've provided

3. **Restart your application:**
   ```bash
   npm run dev
   ```

The application will now use fallback products when the database is unavailable and have better error handling for API timeouts.

## 🧪 Testing Your Fix

After implementing any solution:

1. **Run connection tests:**
   ```bash
   node test-connections.js
   ```

2. **Test the API directly:**
   ```bash
   curl -X POST http://localhost:3000/api/customer-assistant \
     -H "Content-Type: application/json" \
     -d '{"query":"hello","history":[],"sessionId":null}'
   ```

3. **Check browser console** for any remaining errors

## 📞 Still Having Issues?

If you're still experiencing problems:

1. Check the browser's Network tab for failed requests
2. Look at the Next.js terminal output for error messages
3. Verify all dependencies are installed: `npm install`
4. Try clearing Next.js cache: `rm -rf .next` then `npm run dev`

## 🔍 Log Analysis

Look for these patterns in your logs:

- **ETIMEDOUT**: Network/internet connectivity issues
- **ECONNREFUSED**: Service not running (MySQL)
- **ENOTFOUND**: DNS/hostname resolution issues
- **EPIPE**: Connection was closed unexpectedly

The improved error handling will now provide better feedback about what specifically is failing.
