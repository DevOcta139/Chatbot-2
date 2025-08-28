// test-wordpress-api.js - Test WordPress REST API connection
require('dotenv').config();

async function testWordPressAPI() {
  console.log('🔍 Testing WordPress WooCommerce API...');
  
  const baseUrl = process.env.WORDPRESS_SITE_URL || 'https://plugin.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  if (!consumerKey || !consumerSecret) {
    console.error('❌ WooCommerce API credentials missing');
    console.log('   Check WC_CONSUMER_KEY and WC_CONSUMER_SECRET in .env');
    return false;
  }
  
  const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  
  try {
    console.log(`📡 Connecting to: ${baseUrl}/wp-json/wc/v3/products`);
    
    const response = await fetch(`${baseUrl}/wp-json/wc/v3/products?per_page=5&status=publish`, {
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const products = await response.json();
    
    if (Array.isArray(products) && products.length > 0) {
      console.log('✅ WordPress API connection successful!');
      console.log(`📦 Found ${products.length} products:`);
      products.forEach((product, index) => {
        console.log(`   ${index + 1}. ${product.name} - $${product.price}`);
      });
      return true;
    } else {
      console.warn('⚠️  API connected but no products found');
      console.log('   Make sure you have published products with prices in WooCommerce');
      return false;
    }
    
  } catch (error) {
    console.error('❌ WordPress API connection failed:', error.message);
    console.log('💡 Common solutions:');
    console.log('   • Check your WordPress site URL is correct');
    console.log('   • Verify WooCommerce API credentials');
    console.log('   • Ensure WooCommerce plugin is installed and active');
    console.log('   • Check if the site has SSL certificate issues');
    return false;
  }
}

async function testOpenAI() {
  console.log('\n🔍 Testing OpenAI API...');
  
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey || apiKey === 'dummy-key') {
    console.error('❌ OpenAI API key missing or invalid');
    return false;
  }
  
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (response.ok) {
      console.log('✅ OpenAI API connection successful!');
      return true;
    } else {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  } catch (error) {
    console.error('❌ OpenAI API connection failed:', error.message);
    console.log('💡 Check your OpenAI API key and account credits');
    return false;
  }
}

async function testChatbotAPI() {
  console.log('\n🔍 Testing Chatbot API...');
  
  try {
    const response = await fetch('http://localhost:3000/api/customer-assistant', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: 'show me some products',
        history: [],
        sessionId: null
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Chatbot API test successful!');
      console.log(`📝 Response preview: ${data.reply.substring(0, 100)}...`);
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

async function runTests() {
  console.log('🚀 Testing WordPress API Integration...\n');
  
  const wordpressResult = await testWordPressAPI();
  const openaiResult = await testOpenAI();
  const chatbotResult = await testChatbotAPI();
  
  console.log('\n📊 Test Results:');
  console.log(`   WordPress API: ${wordpressResult ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   OpenAI API: ${openaiResult ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Chatbot API: ${chatbotResult ? '✅ PASS' : '❌ FAIL'}`);
  
  if (wordpressResult && openaiResult && chatbotResult) {
    console.log('\n🎉 All tests passed! Your chatbot should work properly now.');
    console.log('💡 The chatbot will now fetch products directly from your WordPress site.');
  } else if (wordpressResult) {
    console.log('\n⚠️  WordPress API is working, but some services failed.');
    console.log('   The chatbot will still work with fallback products if needed.');
  } else {
    console.log('\n❌ WordPress API connection failed.');
    console.log('   The chatbot will use fallback products for now.');
    console.log('   Check your WordPress site and WooCommerce settings.');
  }
}

runTests().catch(console.error);
