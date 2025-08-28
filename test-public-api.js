// test-public-api.js - Test if WooCommerce API allows public access
require('dotenv').config();

async function testPublicAccess() {
  console.log('🔍 Testing Public WooCommerce API Access...\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  
  const endpoints = [
    { name: 'Products (no auth)', url: '/wp-json/wc/v3/products?per_page=3' },
    { name: 'Products (public)', url: '/wp-json/wc/v3/products?per_page=3&status=publish' },
    { name: 'WC Store API', url: '/wp-json/wc-store/products' },
    { name: 'WC Blocks API', url: '/wp-json/wc/store/products' },
  ];
  
  for (const endpoint of endpoints) {
    try {
      console.log(`📡 Testing: ${endpoint.name}`);
      console.log(`   URL: ${siteUrl}${endpoint.url}`);
      
      const response = await fetch(`${siteUrl}${endpoint.url}`);
      console.log(`   Status: ${response.status} ${response.statusText}`);
      
      if (response.status === 200) {
        const data = await response.json();
        console.log(`   ✅ SUCCESS! Data type: ${Array.isArray(data) ? `Array[${data.length}]` : typeof data}`);
        
        if (Array.isArray(data) && data.length > 0) {
          console.log(`   📦 Sample product: "${data[0].name || data[0].title || 'Unknown'}" - $${data[0].price || data[0].prices?.price || 'N/A'}`);
          return { success: true, endpoint: endpoint.name, products: data };
        }
      } else if (response.status === 401) {
        console.log(`   🔒 Requires authentication`);
      } else {
        console.log(`   ❌ Failed`);
      }
      
      console.log('');
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}\n`);
    }
  }
  
  return { success: false };
}

async function testWordPressAPI() {
  console.log('🔍 Testing WordPress Core API for product info...\n');
  
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  
  try {
    // Test WordPress posts (products are a post type)
    const postsUrl = `${siteUrl}/wp-json/wp/v2/posts?per_page=5`;
    console.log(`📡 Testing WordPress posts: ${postsUrl}`);
    
    const response = await fetch(postsUrl);
    console.log(`   Status: ${response.status}`);
    
    if (response.ok) {
      const posts = await response.json();
      console.log(`   ✅ Found ${posts.length} posts`);
      
      // Check if any are products
      const productPosts = posts.filter(post => post.type === 'product');
      console.log(`   📦 Product posts: ${productPosts.length}`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }
}

async function checkWooCommerceSettings() {
  console.log('\n💡 WooCommerce API Settings to Check:\n');
  
  console.log('1. 🔧 WooCommerce REST API Settings:');
  console.log('   • Go to: WooCommerce → Settings → Advanced → REST API');
  console.log('   • Make sure "Enable the REST API" is checked');
  console.log('   • API Key permissions: Read/Write');
  console.log('   • API Key status: Active (not revoked)');
  
  console.log('\n2. 👤 User Permissions:');
  console.log('   • API key user must be Administrator');
  console.log('   • User must have "manage_woocommerce" capability');
  console.log('   • Try creating API key with different admin user');
  
  console.log('\n3. 🔌 Plugin Conflicts:');
  console.log('   • Deactivate security plugins temporarily');
  console.log('   • Check for caching plugins blocking API');
  console.log('   • Look for firewall rules');
  
  console.log('\n4. 🛠️ Alternative Solutions:');
  console.log('   • Enable "Legacy API" in WooCommerce settings');
  console.log('   • Try creating API key with "Read" permission only');
  console.log('   • Check WordPress user roles and capabilities');
}

async function main() {
  const publicResult = await testPublicAccess();
  await testWordPressAPI();
  await checkWooCommerceSettings();
  
  console.log('\n📊 Results:');
  console.log(`   Public API access: ${publicResult.success ? '✅ Working' : '❌ Not available'}`);
  
  if (publicResult.success) {
    console.log(`   Accessible via: ${publicResult.endpoint}`);
    console.log('\n🎉 Great! Found a working API endpoint.');
    console.log('   We can update the WordPress API integration to use this endpoint.');
  } else {
    console.log('\n⚠️  All API endpoints require authentication.');
    console.log('   The issue is definitely with API key permissions or WooCommerce settings.');
  }
}

main().catch(console.error);
