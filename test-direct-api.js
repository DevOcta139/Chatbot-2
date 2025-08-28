// test-direct-api.js - Direct test of WooCommerce products API
require('dotenv').config();

async function testDirectAPI() {
  console.log('🔍 Testing Direct WooCommerce Products API Access\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  console.log(`Testing with:`);
  console.log(`   Site: ${siteUrl}`);
  console.log(`   Key: ${consumerKey}`);
  console.log(`   Secret: ${consumerSecret ? '***' + consumerSecret.slice(-8) : 'MISSING'}\n`);
  
  if (!consumerKey || !consumerSecret) {
    console.log('❌ Missing API credentials');
    return;
  }
  
  // Test: Products endpoint with minimal parameters
  try {
    console.log('📡 Testing products endpoint...');
    
    const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    const url = `${siteUrl}/wp-json/wc/v3/products?per_page=3`;
    
    console.log(`   URL: ${url}`);
    console.log(`   Auth: Basic ${authString.substring(0, 20)}...\n`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'Chatbot/1.0'
      }
    });
    
    console.log(`Response Status: ${response.status} ${response.statusText}`);
    console.log(`Response Headers:`);
    console.log(`   Content-Type: ${response.headers.get('content-type')}`);
    console.log(`   Content-Length: ${response.headers.get('content-length')}`);
    
    if (response.ok) {
      const products = await response.json();
      console.log(`\n✅ SUCCESS! Retrieved products:`);
      console.log(`   Products found: ${Array.isArray(products) ? products.length : 'Not an array'}`);
      
      if (Array.isArray(products) && products.length > 0) {
        console.log(`\n📦 Product Details:`);
        products.forEach((product, index) => {
          console.log(`   ${index + 1}. ${product.name || 'No name'}`);
          console.log(`      Price: $${product.price || '0'}`);
          console.log(`      Status: ${product.status || 'unknown'}`);
          console.log(`      Stock: ${product.stock_status || 'unknown'}`);
        });
      } else {
        console.log(`\n⚠️ No products found in the response`);
      }
      
      return true;
    } else {
      const errorText = await response.text();
      console.log(`\n❌ API Error:`);
      console.log(`   ${errorText}`);
      
      // Try to parse as JSON for better error info
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.code && errorJson.message) {
          console.log(`\n   Error Code: ${errorJson.code}`);
          console.log(`   Error Message: ${errorJson.message}`);
        }
      } catch (e) {
        // Error text is not JSON, that's fine
      }
    }
  } catch (error) {
    console.log(`❌ Network/Request Error: ${error.message}`);
  }
  
  return false;
}

async function testWithPostman() {
  console.log(`\n\n📋 Test with Postman/Browser:`);
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  
  console.log(`URL: ${siteUrl}/wp-json/wc/v3/products?per_page=3`);
  console.log(`Authorization Header: Basic ${authString}`);
  console.log(``);
  console.log(`Or test with URL params:`);
  console.log(`${siteUrl}/wp-json/wc/v3/products?consumer_key=${consumerKey}&consumer_secret=${consumerSecret}&per_page=3`);
}

async function main() {
  const success = await testDirectAPI();
  await testWithPostman();
  
  console.log(`\n📊 Final Result: ${success ? '✅ API Working!' : '❌ API Failed'}`);
  
  if (success) {
    console.log('\n🎉 Great! Your WordPress API is working.');
    console.log('   The chatbot should now be able to fetch products from WordPress.');
    console.log('   Run: node test-wordpress-api.js to test the full integration.');
  } else {
    console.log('\n💡 Troubleshooting:');
    console.log('   1. Double-check API key permissions in WooCommerce settings');
    console.log('   2. Make sure the API key is enabled (not revoked)');
    console.log('   3. Try creating a brand new API key');
    console.log('   4. Check if there are any security plugins blocking API access');
  }
}

main().catch(console.error);
