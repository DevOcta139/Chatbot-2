// test-wp-diagnostics.js - Detailed WordPress API diagnostics
require('dotenv').config();

async function testWordPressSiteAccess() {
  console.log('🌐 Testing WordPress Site Access...');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  console.log(`   Site URL: ${siteUrl}`);
  
  try {
    const response = await fetch(siteUrl);
    console.log(`   Status: ${response.status} ${response.statusText}`);
    
    const content = await response.text();
    const isMaintenanceMode = content.includes('Pardon our dust') || content.includes('coming soon') || content.includes('maintenance');
    const hasWordPress = content.includes('wp-content') || content.includes('WordPress');
    
    console.log(`   Maintenance Mode: ${isMaintenanceMode ? '⚠️  Yes' : '✅ No'}`);
    console.log(`   WordPress Detected: ${hasWordPress ? '✅ Yes' : '❌ No'}`);
    
    return { accessible: response.ok, maintenanceMode: isMaintenanceMode, hasWordPress };
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    return { accessible: false, maintenanceMode: false, hasWordPress: false };
  }
}

async function testWordPressAPIEndpoint() {
  console.log('\n🔌 Testing WordPress REST API...');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const apiUrl = `${siteUrl}/wp-json/wp/v2/`;
  console.log(`   API URL: ${apiUrl}`);
  
  try {
    const response = await fetch(apiUrl);
    console.log(`   Status: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`   ✅ WordPress REST API is available`);
      console.log(`   API Data Keys: ${Object.keys(data).join(', ')}`);
      return true;
    } else {
      console.log(`   ❌ WordPress REST API not accessible`);
      return false;
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    return false;
  }
}

async function testWooCommerceAPIEndpoint() {
  console.log('\n🛒 Testing WooCommerce REST API...');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  
  if (!consumerKey || !consumerSecret) {
    console.log('   ❌ WooCommerce API credentials missing');
    return false;
  }
  
  const apiUrl = `${siteUrl}/wp-json/wc/v3/products`;
  console.log(`   WooCommerce API URL: ${apiUrl}`);
  console.log(`   Consumer Key: ${consumerKey.substring(0, 10)}...`);
  
  const authString = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  
  try {
    const response = await fetch(`${apiUrl}?per_page=1`, {
      headers: {
        'Authorization': `Basic ${authString}`,
        'Content-Type': 'application/json',
      },
    });
    
    console.log(`   Status: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`   ✅ WooCommerce API accessible`);
      console.log(`   Products returned: ${Array.isArray(data) ? data.length : 'Not an array'}`);
      
      if (Array.isArray(data) && data.length > 0) {
        console.log(`   Sample product: "${data[0].name}" - $${data[0].price}`);
        return { accessible: true, hasProducts: true, productCount: data.length };
      } else {
        console.log(`   ⚠️  No products found`);
        return { accessible: true, hasProducts: false, productCount: 0 };
      }
    } else {
      const errorText = await response.text();
      console.log(`   ❌ WooCommerce API error: ${errorText.substring(0, 200)}...`);
      return { accessible: false, hasProducts: false, productCount: 0 };
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
    return { accessible: false, hasProducts: false, productCount: 0 };
  }
}

async function testWooCommerceSetup() {
  console.log('\n⚙️ Testing WooCommerce Setup...');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  
  // Test if WooCommerce plugin is active by checking for WC-specific endpoints
  try {
    const response = await fetch(`${siteUrl}/wp-json/wc/v3/`);
    console.log(`   WC Base Endpoint Status: ${response.status}`);
    
    if (response.status === 401) {
      console.log('   ✅ WooCommerce is installed (authentication required)');
      return true;
    } else if (response.status === 404) {
      console.log('   ❌ WooCommerce plugin not found or not active');
      return false;
    } else {
      console.log('   ⚠️  Unexpected response from WooCommerce endpoint');
      return false;
    }
  } catch (error) {
    console.log(`   ❌ Error testing WooCommerce setup: ${error.message}`);
    return false;
  }
}

async function runDiagnostics() {
  console.log('🔍 WordPress/WooCommerce API Diagnostics\n');
  
  const siteAccess = await testWordPressSiteAccess();
  const wpAPI = await testWordPressAPIEndpoint();
  const wcSetup = await testWooCommerceSetup();
  const wcAPI = await testWooCommerceAPIEndpoint();
  
  console.log('\n📊 Diagnostic Summary:');
  console.log(`   Site Accessible: ${siteAccess.accessible ? '✅' : '❌'}`);
  console.log(`   Maintenance Mode: ${siteAccess.maintenanceMode ? '⚠️' : '✅'}`);
  console.log(`   WordPress Detected: ${siteAccess.hasWordPress ? '✅' : '❌'}`);
  console.log(`   WordPress API: ${wpAPI ? '✅' : '❌'}`);
  console.log(`   WooCommerce Setup: ${wcSetup ? '✅' : '❌'}`);
  console.log(`   WooCommerce API: ${wcAPI.accessible ? '✅' : '❌'}`);
  console.log(`   Products Available: ${wcAPI.hasProducts ? '✅' : '❌'}`);
  
  console.log('\n💡 Recommendations:');
  
  if (siteAccess.maintenanceMode) {
    console.log('   • The site appears to be in maintenance mode');
    console.log('   • Contact the site administrator to complete WordPress setup');
  }
  
  if (!wcSetup) {
    console.log('   • Install and activate the WooCommerce plugin');
    console.log('   • Ensure WooCommerce is properly configured');
  }
  
  if (wcSetup && !wcAPI.accessible) {
    console.log('   • Check WooCommerce API credentials (Consumer Key/Secret)');
    console.log('   • Verify API permissions in WooCommerce settings');
  }
  
  if (wcAPI.accessible && !wcAPI.hasProducts) {
    console.log('   • Add products to your WooCommerce store');
    console.log('   • Ensure products are published and in stock');
  }
  
  if (wcAPI.accessible && wcAPI.hasProducts) {
    console.log('   • ✅ Everything looks good! WordPress API should work properly');
  }
}

runDiagnostics().catch(console.error);
