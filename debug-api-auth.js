// debug-api-auth.js - Debug WooCommerce API authentication
require('dotenv').config();

async function debugAuthentication() {
  console.log('🔍 Debugging WooCommerce API Authentication\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  console.log('Current Configuration:');
  console.log(`   Site URL: ${siteUrl}`);
  console.log(`   Consumer Key: ${consumerKey || 'MISSING'}`);
  console.log(`   Consumer Secret: ${consumerSecret ? '[PRESENT]' : '[MISSING]'}`);
  console.log(`   Key Length: ${consumerKey ? consumerKey.length : 0} chars`);
  console.log(`   Secret Length: ${consumerSecret ? consumerSecret.length : 0} chars\n`);
  
  if (!consumerKey || !consumerSecret) {
    console.log('❌ API credentials are missing or empty!');
    return false;
  }
  
  // Test different authentication methods
  const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  console.log(`Auth String: ${authString.substring(0, 20)}...\n`);
  
  // Test 1: Basic Authentication Header
  console.log('🔐 Test 1: Basic Authentication Header');
  try {
    const response = await fetch(`${siteUrl}/wp-json/wc/v3/products?per_page=1`, {
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/json',
      },
    });
    
    console.log(`   Status: ${response.status} ${response.statusText}`);
    if (response.status === 200) {
      const data = await response.json();
      console.log(`   ✅ SUCCESS! Found ${Array.isArray(data) ? data.length : 'unknown'} products`);
      return true;
    } else {
      const errorText = await response.text();
      console.log(`   Error: ${errorText.substring(0, 150)}...`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  // Test 2: URL Parameters
  console.log('\n🔐 Test 2: URL Parameters');
  try {
    const url = `${siteUrl}/wp-json/wc/v3/products?consumer_key=${encodeURIComponent(consumerKey)}&consumer_secret=${encodeURIComponent(consumerSecret)}&per_page=1`;
    const response = await fetch(url);
    
    console.log(`   Status: ${response.status} ${response.statusText}`);
    if (response.status === 200) {
      const data = await response.json();
      console.log(`   ✅ SUCCESS! Found ${Array.isArray(data) ? data.length : 'unknown'} products`);
      return true;
    } else {
      const errorText = await response.text();
      console.log(`   Error: ${errorText.substring(0, 150)}...`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  // Test 3: Check if API endpoint exists without auth
  console.log('\n🔐 Test 3: No Authentication (Public Access)');
  try {
    const response = await fetch(`${siteUrl}/wp-json/wc/v3/products?per_page=1`);
    console.log(`   Status: ${response.status} ${response.statusText}`);
    
    if (response.status === 200) {
      console.log(`   ✅ Products are publicly accessible!`);
    } else if (response.status === 401) {
      console.log(`   ✅ API requires authentication (this is normal)`);
    } else {
      const errorText = await response.text();
      console.log(`   Unexpected: ${errorText.substring(0, 150)}...`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  // Test 4: Check WooCommerce version and capabilities
  console.log('\n🔐 Test 4: WooCommerce System Info');
  try {
    const response = await fetch(`${siteUrl}/wp-json/wc/v3/`, {
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (response.status === 200) {
      const data = await response.json();
      console.log(`   WooCommerce API Base: ✅ Working`);
      console.log(`   Available Routes: ${Object.keys(data.routes || {}).length}`);
    } else {
      console.log(`   WooCommerce API Base: ❌ ${response.status}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
  
  return false;
}

async function testWordPressInfo() {
  console.log('\n📊 WordPress Site Information');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  
  try {
    // Test WordPress REST API
    const wpResponse = await fetch(`${siteUrl}/wp-json/wp/v2/`);
    if (wpResponse.ok) {
      console.log('   WordPress REST API: ✅ Available');
    } else {
      console.log('   WordPress REST API: ❌ Not available');
    }
    
    // Test WooCommerce presence
    const wcResponse = await fetch(`${siteUrl}/wp-json/wc/v3/`);
    if (wcResponse.ok || wcResponse.status === 401) {
      console.log('   WooCommerce Plugin: ✅ Installed');
    } else {
      console.log('   WooCommerce Plugin: ❌ Not found');
    }
    
  } catch (error) {
    console.log(`   Error checking site: ${error.message}`);
  }
}

async function suggestSolutions() {
  console.log('\n💡 Troubleshooting Suggestions:');
  console.log('   1. Check WooCommerce API Key Permissions:');
  console.log('      - Go to WooCommerce → Settings → Advanced → REST API');
  console.log('      - Edit your API key and ensure permissions are set to "Read/Write"');
  console.log('      - Make sure the key is enabled and not revoked');
  console.log('');
  console.log('   2. Verify User Permissions:');
  console.log('      - The user associated with the API key needs proper WooCommerce permissions');
  console.log('      - User should have "manage_woocommerce" capability');
  console.log('');
  console.log('   3. Check for Plugin Conflicts:');
  console.log('      - Some security plugins block API access');
  console.log('      - Check if any caching or security plugins are interfering');
  console.log('');
  console.log('   4. WordPress/WooCommerce Updates:');
  console.log('      - Ensure WordPress and WooCommerce are up to date');
  console.log('      - Some versions have API compatibility issues');
}

async function main() {
  console.log('🚀 WooCommerce API Authentication Debug Tool\n');
  
  const authWorked = await debugAuthentication();
  await testWordPressInfo();
  await suggestSolutions();
  
  console.log('\n📊 Final Status:');
  console.log(`   WordPress API Authentication: ${authWorked ? '✅ Working' : '❌ Failed'}`);
  
  if (authWorked) {
    console.log('\n🎉 Great! The API is working. Your chatbot should now fetch products from WordPress.');
  } else {
    console.log('\n⚠️  API authentication is still failing. Please check the suggestions above.');
  }
}

main().catch(console.error);
