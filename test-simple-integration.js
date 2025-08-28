// test-simple-integration.js - Simple test without TypeScript dependencies
require('dotenv').config();

async function testChatbotEndpoint() {
  console.log('🔍 Testing Chatbot API Endpoint...');
  
  try {
    const response = await fetch('http://localhost:3000/api/customer-assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: 'show me some card printers',
        history: [],
        sessionId: null
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Chatbot endpoint is working!');
      
      // Check if the response contains product information
      const containsProducts = data.reply.includes('products you might be interested in');
      const containsHTML = data.reply.includes('<div style');
      
      console.log(`📦 Contains products: ${containsProducts ? '✅' : '❌'}`);
      console.log(`🎨 Contains formatted HTML: ${containsHTML ? '✅' : '❌'}`);
      
      if (data.lastShownProducts && data.lastShownProducts.length > 0) {
        console.log(`📝 Number of products returned: ${data.lastShownProducts.length}`);
        console.log(`   Sample product: "${data.lastShownProducts[0].title}" - $${data.lastShownProducts[0].price}`);
      }
      
      console.log('\\n📄 Response preview:');
      console.log(data.reply.substring(0, 200) + '...');
      
      return true;
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error('❌ Chatbot endpoint test failed:', error.message);
    if (error.message.includes('ECONNREFUSED')) {
      console.log('💡 Make sure your Next.js server is running: npm run dev');
    }
    return false;
  }
}

async function testDifferentQueries() {
  console.log('\\n🔍 Testing Different Query Types...');
  
  const queries = [
    'hello',
    'show me products',
    'I need a projector',
    'card printer for office use',
    'what electronics do you have'
  ];
  
  for (const query of queries) {
    try {
      console.log(`\\n📝 Testing query: "${query}"`);
      
      const response = await fetch('http://localhost:3000/api/customer-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query,
          history: [],
          sessionId: null
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        const containsProducts = data.reply.includes('<div style');
        console.log(`   Response type: ${data.phase || 'unknown'}`);
        console.log(`   Contains products: ${containsProducts ? 'Yes' : 'No'}`);
        console.log(`   Response length: ${data.reply.length} chars`);
      } else {
        console.log(`   ❌ Failed: HTTP ${response.status}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
    
    // Small delay to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

async function runSimpleTests() {
  console.log('🚀 Running Simple Integration Tests...\\n');
  
  const endpointResult = await testChatbotEndpoint();
  
  if (endpointResult) {
    await testDifferentQueries();
    
    console.log('\\n🎉 Integration tests completed!');
    console.log('💡 Your chatbot should now be working with product integration.');
    console.log('   If WordPress API is unreachable, it will automatically use fallback products.');
  } else {
    console.log('\\n❌ Basic endpoint test failed.');
    console.log('   Please make sure your Next.js development server is running.');
  }
}

runSimpleTests().catch(console.error);
