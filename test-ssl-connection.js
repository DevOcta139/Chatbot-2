// test-ssl-connection.js - Test SSL connection issues
require('dotenv').config();

async function testHTTPS() {
  console.log('🔍 Testing HTTPS Connection...\n');
  
  const siteUrl = 'https://chatbot.ijkstaging.com';
  
  try {
    console.log('Testing basic HTTPS connection...');
    const response = await fetch(`${siteUrl}/`);
    console.log(`✅ HTTPS connection successful: ${response.status}`);
    
    console.log('\nTesting WordPress REST API base...');
    const wpResponse = await fetch(`${siteUrl}/wp-json/wp/v2/`);
    console.log(`✅ WordPress REST API: ${wpResponse.status}`);
    
    console.log('\nTesting WooCommerce API base...');
    const wcResponse = await fetch(`${siteUrl}/wp-json/wc/v3/`);
    console.log(`✅ WooCommerce API base: ${wcResponse.status}`);
    
    return true;
  } catch (error) {
    console.log(`❌ HTTPS Error: ${error.message}`);
    console.log('Error details:', error);
    return false;
  }
}

async function testHTTP() {
  console.log('\n🔍 Testing HTTP Connection (fallback)...\n');
  
  const siteUrl = 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  if (!consumerKey || !consumerSecret) {
    console.log('❌ Missing API credentials');
    return false;
  }
  
  try {
    const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
    
    console.log('Testing WooCommerce products API with HTTP...');
    const response = await fetch(`${siteUrl}/wp-json/wc/v3/products?per_page=3`, {
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/json',
      }
    });
    
    console.log(`Response: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      const products = await response.json();
      console.log(`✅ SUCCESS! Found ${Array.isArray(products) ? products.length : 'unknown'} products`);
      
      if (Array.isArray(products) && products.length > 0) {
        console.log('\n📦 Sample products:');
        products.slice(0, 3).forEach((product, index) => {
          console.log(`   ${index + 1}. ${product.name} - $${product.price}`);
        });
      }
      return true;
    } else {
      const errorText = await response.text();
      console.log(`❌ HTTP API Error: ${errorText}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ HTTP Error: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('🚀 SSL and Connection Testing\n');
  
  const httpsWorks = await testHTTPS();
  const httpWorks = await testHTTP();
  
  console.log('\n📊 Results:');
  console.log(`   HTTPS Connection: ${httpsWorks ? '✅' : '❌'}`);
  console.log(`   HTTP API: ${httpWorks ? '✅' : '❌'}`);
  
  if (httpWorks && !httpsWorks) {
    console.log('\n💡 Solution: Use HTTP for API calls');
    console.log('   Update .env file to use HTTP instead of HTTPS');
    console.log('   WORDPRESS_SITE_URL="http://chatbot.ijkstaging.com"');
  } else if (httpsWorks) {
    console.log('\n💡 HTTPS is working - there might be an authentication issue');
  } else {
    console.log('\n💡 Both HTTP and HTTPS are failing - check network/DNS');
  }
}

main().catch(console.error);
