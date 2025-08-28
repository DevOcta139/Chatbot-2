// test-simple.js - Quick test for the simple API
async function testSimpleAPI() {
  console.log('🔍 Testing Simple Chatbot API...');
  
  try {
    const response = await fetch('http://localhost:3000/api/customer-assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: 'PRODUCTS',
        history: [],
        sessionId: null
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ API test successful!');
      console.log('📝 Response received:', data.reply.length > 0 ? 'Reply generated successfully' : 'Empty reply');
      console.log('🆔 Session ID:', data.sessionId);
      console.log('📦 Products shown:', data.lastShownProducts ? data.lastShownProducts.length : 0);
      return true;
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error('❌ API test failed:', error.message);
    console.log('💡 Make sure your Next.js server is running (npm run dev)');
    return false;
  }
}

async function testMultipleQueries() {
  console.log('\n🔍 Testing Multiple Queries...');
  
  const queries = [
    'hello',
    'show me card printers',
    'what projectors do you have',
    'thanks'
  ];
  
  let sessionId = null;
  
  for (const query of queries) {
    try {
      const response = await fetch('http://localhost:3000/api/customer-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          history: [],
          sessionId
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        sessionId = data.sessionId; // Keep session for next query
        console.log(`✅ Query "${query}" - Response: ${data.reply.substring(0, 50)}...`);
      } else {
        console.log(`❌ Query "${query}" failed`);
      }
    } catch (error) {
      console.log(`❌ Query "${query}" error:`, error.message);
    }
  }
}

async function runTests() {
  console.log('🚀 Running Simple API Tests...\n');
  
  const basicTest = await testSimpleAPI();
  
  if (basicTest) {
    await testMultipleQueries();
    console.log('\n🎉 Tests completed! Your chatbot should be working now.');
    console.log('💡 Try typing "PRODUCTS" in your chatbot interface.');
  } else {
    console.log('\n❌ Basic test failed. Check if your Next.js server is running.');
  }
}

runTests().catch(console.error);
