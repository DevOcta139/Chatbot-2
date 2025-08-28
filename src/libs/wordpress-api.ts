// src/libs/wordpress-api.ts - WordPress REST API integration
interface WooCommerceStoreProduct {
  id: number;
  name: string;
  type: string;
  prices: {
    price: string;
    regular_price: string;
    sale_price: string;
    currency_minor_unit: number;
  };
  description: string;
  short_description: string;
  categories: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
  images: Array<{
    id: number;
    src: string;
    name: string;
    alt: string;
  }>;
  slug: string;
  is_in_stock: boolean;
  stock_availability: {
    text: string;
    class: string;
  };
  attributes?: Array<{
    id: number;
    name: string;
    slug: string;
    position: number;
    visible: boolean;
    variation: boolean;
    options: string[];
  }>;
}

interface WooCommerceVariation {
  id: number;
  date_created: string;
  date_modified: string;
  description: string;
  permalink: string;
  sku: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  purchasable: boolean;
  visible: boolean;
  virtual: boolean;
  downloadable: boolean;
  downloads: any[];
  download_limit: number;
  download_expiry: number;
  tax_status: string;
  tax_class: string;
  manage_stock: boolean;
  stock_quantity: number;
  stock_status: string;
  backorders: string;
  backorders_allowed: boolean;
  backordered: boolean;
  low_stock_amount?: number;
  weight: string;
  dimensions: {
    length: string;
    width: string;
    height: string;
  };
  shipping_class: string;
  shipping_class_id: number;
  image?: {
    id: number;
    date_created: string;
    date_modified: string;
    src: string;
    name: string;
    alt: string;
  };
  attributes: Array<{
    id: number;
    name: string;
    option: string;
  }>;
  menu_order: number;
  meta_data: any[];
}

interface ProductVariant {
  id: string;
  attributes: { [key: string]: string };
  price: number;
  regular_price: number;
  sale_price?: number;
  stock_quantity?: number;
  stock_status: string;
  image_url?: string;
  sku?: string;
}

interface Product {
  _id: string;
  title: string;
  price: number;
  inventory: number;
  description: string;
  category?: string;
  image_url?: string;
  slug: string;
  type?: string;
  attributes?: Array<{
    name: string;
    slug: string;
    options: string[];
  }>;
  variations?: ProductVariant[];
}

class WordPressAPI {
  private baseUrl: string;
  private consumerKey: string;
  private consumerSecret: string;

  constructor() {
    this.baseUrl = process.env.WORDPRESS_SITE_URL || 'https://chatbot.ijkstaging.com';
    this.consumerKey = process.env.WC_CONSUMER_KEY || '';
    this.consumerSecret = process.env.WC_CONSUMER_SECRET || '';
  }

  private getAuthString(): string {
    return Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
  }

  private async makeRequest(endpoint: string, params: Record<string, any> = {}, useAdminAPI: boolean = false): Promise<any> {
    // Use WooCommerce Store API (public access) or Admin API for variations
    const baseEndpoint = useAdminAPI ? 'wp-json/wc/v3' : 'wp-json/wc/store';
    const url = new URL(`${this.baseUrl}/${baseEndpoint}/${endpoint}`);
    
    // Add query parameters
    Object.keys(params).forEach(key => {
      url.searchParams.append(key, params[key].toString());
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      // WooCommerce Store API doesn't require authentication, but Admin API does
      const fetchOptions: any = {
        headers: {
          'Content-Type': 'application/json',
          ...(useAdminAPI && this.consumerKey && this.consumerSecret ? {
            'Authorization': `Basic ${this.getAuthString()}`
          } : {})
        },
        signal: controller.signal,
      };
      
      const response = await fetch(url.toString(), fetchOptions);
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`WordPress API error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.error('WordPress API request timed out after 5 seconds');
        throw new Error('WordPress API timeout - falling back to static products');
      } else if (error.message.includes('fetch failed') || error.code === 'ENOTFOUND') {
        console.error('WordPress site is not accessible:', error.message);
        throw new Error('WordPress site unreachable - falling back to static products');
      }
      console.error('WordPress API request failed:', error.message);
      throw error;
    }
  }

  async getAllProducts(): Promise<Product[]> {
    try {
      const products: WooCommerceStoreProduct[] = await this.makeRequest('products', {
        per_page: 100
      });

      return this.transformProducts(products);
    } catch (error) {
      console.error('Failed to fetch products from WordPress:', error);
      throw error; // Let the calling function handle the error
    }
  }

  async getProductVariations(productId: string): Promise<ProductVariant[]> {
    try {
      const variations: WooCommerceVariation[] = await this.makeRequest(
        `products/${productId}/variations`,
        { per_page: 100 },
        true // Use Admin API for variations
      );

      return variations.map(variation => ({
        id: variation.id.toString(),
        attributes: variation.attributes.reduce((acc, attr) => {
          acc[attr.name] = attr.option;
          return acc;
        }, {} as { [key: string]: string }),
        price: parseFloat(variation.price) || parseFloat(variation.regular_price) || 0,
        regular_price: parseFloat(variation.regular_price) || 0,
        sale_price: variation.sale_price ? parseFloat(variation.sale_price) : undefined,
        stock_quantity: variation.stock_quantity,
        stock_status: variation.stock_status,
        image_url: variation.image?.src,
        sku: variation.sku
      }));
    } catch (error) {
      console.error(`Failed to fetch variations for product ${productId}:`, error);
      return []; // Return empty array if variations can't be fetched
    }
  }

  async searchProducts(searchTerm: string): Promise<Product[]> {
    try {
      // Note: Store API doesn't support search parameter, so we get all products and filter
      const products: WooCommerceStoreProduct[] = await this.makeRequest('products', {
        per_page: 100
      });

      const transformedProducts = this.transformProducts(products);
      
      // Filter products by search term
      return transformedProducts.filter(p => 
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    } catch (error) {
      console.error('Failed to search products:', error);
      throw error; // Let the calling function handle the error
    }
  }

  private transformProducts(wooProducts: WooCommerceStoreProduct[]): Product[] {
    return wooProducts.map(product => {
      // Convert price from cents to dollars based on currency_minor_unit
      const divisor = Math.pow(10, product.prices.currency_minor_unit || 2);
      const price = parseFloat(product.prices.price) / divisor;
      const regularPrice = parseFloat(product.prices.regular_price) / divisor;
      
      return {
        _id: product.id.toString(),
        title: product.name,
        price: price || regularPrice || 0,
        inventory: product.is_in_stock ? 100 : 0, // Store API doesn't provide exact inventory
        description: this.stripHtml(product.short_description || product.description || ''),
        category: product.categories.map(cat => cat.name).join(', ') || 'General',
        image_url: product.images[0]?.src || undefined,
        slug: product.slug,
        type: product.type,
        attributes: product.attributes?.filter(attr => attr.variation).map(attr => ({
          name: attr.name,
          slug: attr.slug,
          options: attr.options
        }))
      };
    });
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').trim();
  }

}

export const wordpressAPI = new WordPressAPI();
export type { Product };
