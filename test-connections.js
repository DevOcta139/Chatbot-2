// test-connections.js - Test database and API connections
const mysql = require('mysql2/promise');
require('dotenv').config();

async function testDatabase() {
  console.log('🔍 Testing Database Connection...');
  
  try {
    const connection = await mysql.createConnection({
      host: process.env.WP_DB_HOST || 'localhost',
      user: process.env.WP_DB_USER || 'root',
      password: process.env.WP_DB_PASSWORD || '',
      database: process.env.WP_DB_NAME || 'chatbot_db',
      connectTimeout: 10000
    });
    
    console.log('✅ Database connection successful!');
    
    // Test query
    try {
      const [rows] = await connection.query('SELECT 1 as test');
      console.log('✅ Database query test successful!');
    } catch (queryError) {
      console.warn('⚠️  Basic query test failed, but connection works:', queryError.message);
    }
    
    await connection.end();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('💡 Common solutions:');
    console.log('   • Install MySQL: https://dev.mysql.com/downloads/mysql/');
    console.log('   • Or install XAMPP: https://www.apachefriends.org/');
    console.log('   • Make sure MySQL service is running');
    console.log('   • Check your .env file database credentials');
    return false;
  }
}

async function testOpenAI() {
  console.log('\n🔍 Testing OpenAI API Connection...');
  
  if (!process.env.OPENAI_API_KEY) {
    console.error('❌ OPENAI_API_KEY not found in .env file');
    return false;
  }
  
  if (process.env.OPENAI_API_KEY === 'dummy-key') {
    console.error('❌ Please set a valid OPENAI_API_KEY in your .env file');
    return false;
  }
  
  try {
    const { OpenAI } = require('openai');
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 10000
    });
    
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: 'Hello, this is a test.' }],
      max_tokens: 10
    });
    
    if (response.choices && response.choices[0]) {
      console.log('✅ OpenAI API connection successful!');
      return true;
    } else {
      throw new Error('Invalid response from OpenAI');
    }
  } catch (error) {
    console.error('❌ OpenAI API connection failed:', error.message);
    console.log('💡 Common solutions:');
    console.log('   • Check your OpenAI API key is valid');
    console.log('   • Ensure you have sufficient API credits');
    console.log('   • Check your internet connection');
    return false;
  }
}

async function testAPI() {
  console.log('\n🔍 Testing Local API Endpoint...');
  
  try {
    const response = await fetch('http://localhost:3000/api/customer-assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: 'Hello, this is a test',
        history: [],
        sessionId: null
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API endpoint test successful!');
      console.log('📝 Response:', data.reply.substring(0, 100) + '...');
      return true;
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error('❌ API endpoint test failed:', error.message);
    console.log('💡 Make sure your Next.js server is running (npm run dev)');
    return false;
  }
}

async function runAllTests() {
  console.log('🚀 Starting Connection Tests...\n');
  
  const dbResult = await testDatabase();
  const aiResult = await testOpenAI();
  const apiResult = await testAPI();
  
  console.log('\n📊 Test Summary:');
  console.log(`   Database: ${dbResult ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   OpenAI API: ${aiResult ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Local API: ${apiResult ? '✅ PASS' : '❌ FAIL'}`);
  
  if (dbResult && aiResult && apiResult) {
    console.log('\n🎉 All tests passed! Your application should work properly.');
  } else {
    console.log('\n⚠️  Some tests failed. Please fix the issues above.');
    console.log('📖 Check the database-setup.md file for detailed setup instructions.');
  }
}

// Run tests
runAllTests().catch(console.error);
