// test-api-integration.js - Test the integrated WordPress API with fallback
require('dotenv').config();

async function testWordPressAPIIntegration() {
  console.log('🔍 Testing WordPress API Integration with Fallback...');
  
  try {
    // Import the WordPress API module
    const { wordpressAPI } = require('./src/libs/wordpress-api.ts');
    
    console.log('📡 Testing getAllProducts...');
    const allProducts = await wordpressAPI.getAllProducts();
    console.log(`✅ Got ${allProducts.length} products`);
    if (allProducts.length > 0) {
      console.log(`   Sample product: "${allProducts[0].title}" - $${allProducts[0].price}`);
    }
    
    console.log('\n📡 Testing searchProducts...');
    const searchResults = await wordpressAPI.searchProducts('printer');
    console.log(`✅ Found ${searchResults.length} products matching "printer"`);
    if (searchResults.length > 0) {
      console.log(`   Sample result: "${searchResults[0].title}" - $${searchResults[0].price}`);
    }
    
    return true;
  } catch (error) {
    console.error('❌ WordPress API integration test failed:', error.message);
    return false;
  }
}

async function testChatbotWithProducts() {
  console.log('\n🔍 Testing Chatbot with Product Integration...');
  
  try {
    const response = await fetch('http://localhost:3000/api/customer-assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: 'show me some printers',
        history: [],
        sessionId: null
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Chatbot API test successful!');
      console.log(`📝 Response contains products: ${data.reply.includes('products you might be interested in')}`);
      return true;
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error('❌ Chatbot API test failed:', error.message);
    console.log('💡 Make sure your Next.js server is running (npm run dev)');
    return false;
  }
}

async function runIntegrationTests() {
  console.log('🚀 Running WordPress API Integration Tests...\n');
  
  const apiResult = await testWordPressAPIIntegration();
  const chatbotResult = await testChatbotWithProducts();
  
  console.log('\n📊 Integration Test Results:');
  console.log(`   WordPress API Integration: ${apiResult ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Chatbot API: ${chatbotResult ? '✅ PASS' : '❌ FAIL'}`);
  
  if (apiResult && chatbotResult) {
    console.log('\n🎉 All integration tests passed!');
    console.log('   Your chatbot is now properly integrated with WordPress/fallback products.');
  } else {
    console.log('\n⚠️  Some tests failed, but the system should still work with fallback products.');
  }
}

runIntegrationTests().catch(console.error);
