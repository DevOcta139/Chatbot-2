// test-wc-endpoints.js - Test WooCommerce endpoints and permissions
require('dotenv').config();

async function testWooCommerceEndpoints() {
  console.log('🔍 Testing WooCommerce Endpoints...\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  console.log(`Site URL: ${siteUrl}`);
  console.log(`Consumer Key: ${consumerKey ? consumerKey.substring(0, 12) + '...' : 'Missing'}`);
  console.log(`Consumer Secret: ${consumerSecret ? consumerSecret.substring(0, 12) + '...' : 'Missing'}\n`);
  
  const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  
  // Test different WooCommerce endpoints
  const endpoints = [
    { name: 'WC Base', path: '/wp-json/wc/v3/' },
    { name: 'WC System Status', path: '/wp-json/wc/v3/system_status' },
    { name: 'WC Settings', path: '/wp-json/wc/v3/settings' },
    { name: 'WC Products', path: '/wp-json/wc/v3/products' },
    { name: 'WC Products (no auth)', path: '/wp-json/wc/v3/products', noAuth: true }
  ];
  
  for (const endpoint of endpoints) {
    console.log(`🔌 Testing ${endpoint.name}...`);
    try {
      const headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'ChatbotAPI/1.0'
      };
      
      if (!endpoint.noAuth) {
        headers['Authorization'] = `Basic ${authString}`;
      }
      
      const response = await fetch(`${siteUrl}${endpoint.path}`, {
        headers: headers,
        timeout: 10000
      });
      
      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.status === 200) {
        const data = await response.json();
        if (Array.isArray(data)) {
          console.log(`   ✅ Success - Array with ${data.length} items`);
        } else if (typeof data === 'object') {
          console.log(`   ✅ Success - Object with keys: ${Object.keys(data).slice(0, 5).join(', ')}`);
        } else {
          console.log(`   ✅ Success - Data type: ${typeof data}`);
        }
      } else if (response.status === 401) {
        console.log(`   ❌ Unauthorized - API credentials may be invalid`);
      } else if (response.status === 404) {
        console.log(`   ❌ Not Found - Endpoint may not exist`);
      } else {
        const errorText = await response.text();
        console.log(`   ⚠️ ${response.status} - ${errorText.substring(0, 100)}...`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
    console.log('');
  }
}

async function testWordPressShop() {
  console.log('🛒 Testing WordPress Shop Page...\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  
  try {
    const shopResponse = await fetch(`${siteUrl}/shop/`);
    console.log(`Shop page status: ${shopResponse.status}`);
    
    const shopContent = await shopResponse.text();
    const hasProducts = shopContent.includes('woocommerce-products') || shopContent.includes('product');
    console.log(`Has WooCommerce products: ${hasProducts ? '✅ Yes' : '❌ No'}`);
    
    // Check for WooCommerce-specific elements
    const wcElements = [
      'woocommerce',
      'add-to-cart',
      'product-price',
      'wc-product'
    ];
    
    console.log('\nWooCommerce elements found:');
    wcElements.forEach(element => {
      const found = shopContent.includes(element);
      console.log(`   ${element}: ${found ? '✅' : '❌'}`);
    });
    
  } catch (error) {
    console.log(`❌ Error testing shop page: ${error.message}`);
  }
}

async function testAlternativeAuth() {
  console.log('\n🔐 Testing Alternative Authentication...\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  // Try URL parameters instead of headers
  try {
    const url = `${siteUrl}/wp-json/wc/v3/products?consumer_key=${consumerKey}&consumer_secret=${consumerSecret}&per_page=1`;
    console.log('Trying URL parameter authentication...');
    
    const response = await fetch(url);
    console.log(`Status: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Success with URL params! Found ${Array.isArray(data) ? data.length : 'unknown'} products`);
      if (Array.isArray(data) && data.length > 0) {
        console.log(`Sample product: "${data[0].name}" - $${data[0].price}`);
      }
      return true;
    } else {
      const errorText = await response.text();
      console.log(`❌ Failed: ${errorText.substring(0, 200)}...`);
    }
  } catch (error) {
    console.log(`❌ Error with URL params: ${error.message}`);
  }
  
  return false;
}

async function runTests() {
  console.log('🚀 WooCommerce API Detailed Testing\n');
  
  await testWooCommerceEndpoints();
  await testWordPressShop();
  const urlAuthWorks = await testAlternativeAuth();
  
  console.log('\n📊 Summary:');
  console.log(`   URL Parameter Auth: ${urlAuthWorks ? '✅ Working' : '❌ Not Working'}`);
  
  if (urlAuthWorks) {
    console.log('\n💡 Solution Found!');
    console.log('   The API works with URL parameters instead of headers.');
    console.log('   I can update the WordPress API client to use this method.');
  } else {
    console.log('\n💡 Next Steps:');
    console.log('   • Check WooCommerce API settings in WordPress admin');
    console.log('   • Regenerate API keys with proper permissions');
    console.log('   • Ensure API access is enabled for your user');
  }
}

runTests().catch(console.error);
