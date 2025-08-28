import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { wordpressAPI } from '@/libs/wordpress-api';

// Product Interface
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

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AssistantResponse {
  reply: string;
  redirect?: string;
  history?: ChatMessage[];
  error?: string;
  phase?: 'general' | 'recommendation';
  lastShownProducts?: Product[];
  sessionId?: string;
}

interface ChatSession {
  id: string;
  history: ChatMessage[];
  lastShownProducts?: Product[];
  createdAt: number;
  updatedAt: number;
  timeout?: NodeJS.Timeout;
  currentMode?: 'menu' | 'recommendation' | 'filter' | 'comparison';
  modeStep?: number;
  modeData?: any;
}

export const sessions = new Map<string, ChatSession>();

function generateSessionId(): string {
  return Math.random().toString(36).substring(2, 15) +
    Math.random().toString(36).substring(2, 15);
}

function getOrCreateSession(sessionId?: string): ChatSession {
  if (sessionId && sessions.has(sessionId)) {
    const session = sessions.get(sessionId)!;
    session.updatedAt = Date.now();
    return session;
  }

  const newSession: ChatSession = {
    id: generateSessionId(),
    history: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  sessions.set(newSession.id, newSession);
  return newSession;
}

const requestSchema = z.object({
  query: z.string().min(1).max(500),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string()
  })).optional(),
  lastShownProducts: z.array(z.any()).optional(),
  sessionId: z.string().nullable().optional()
});

function generateModeSelectionMenu(): string {
  return `
<div style="max-width: 600px; margin: 0 auto; padding: 2rem; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); border: 1px solid #e5e7eb;">
  <h2 style="color: #1f2937; text-align: center; margin-bottom: 2rem; font-size: 1.5rem; font-weight: 600; letter-spacing: -0.025em;">How can I help you today?</h2>
  
  <div style="display: grid; gap: 1rem; margin-bottom: 1.5rem;">
    <div style="background: #fafafa; padding: 1.5rem; border-radius: 12px; border: 1px solid #e5e7eb; transition: all 0.2s ease;">
      <div style="display: flex; align-items: center; gap: 1rem;">
        <div style="width: 48px; height: 48px; background: #10b981; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.25rem; color: white;">🎯</div>
        <div style="flex: 1;">
          <h3 style="margin: 0 0 0.5rem 0; color: #1f2937; font-size: 1.1rem; font-weight: 600;">Product Recommendations</h3>
          <p style="margin: 0; color: #6b7280; font-size: 0.9rem; line-height: 1.4;">Get personalized suggestions based on your preferences</p>
        </div>
      </div>
    </div>

    <div style="background: #fafafa; padding: 1.5rem; border-radius: 12px; border: 1px solid #e5e7eb; transition: all 0.2s ease;">
      <div style="display: flex; align-items: center; gap: 1rem;">
        <div style="width: 48px; height: 48px; background: #3b82f6; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.25rem; color: white;">🔍</div>
        <div style="flex: 1;">
          <h3 style="margin: 0 0 0.5rem 0; color: #1f2937; font-size: 1.1rem; font-weight: 600;">Smart Filter</h3>
          <p style="margin: 0; color: #6b7280; font-size: 0.9rem; line-height: 1.4;">Filter products by price, category, and preferences</p>
        </div>
      </div>
    </div>

    <div style="background: #fafafa; padding: 1.5rem; border-radius: 12px; border: 1px solid #e5e7eb; transition: all 0.2s ease;">
      <div style="display: flex; align-items: center; gap: 1rem;">
        <div style="width: 48px; height: 48px; background: #f59e0b; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 1.25rem; color: white;">⚖️</div>
        <div style="flex: 1;">
          <h3 style="margin: 0 0 0.5rem 0; color: #1f2937; font-size: 1.1rem; font-weight: 600;">Product Comparison</h3>
          <p style="margin: 0; color: #6b7280; font-size: 0.9rem; line-height: 1.4;">Compare products side-by-side with detailed analysis</p>
        </div>
      </div>
    </div>
  </div>
  
  <div style="background: #f8f9fa; padding: 1.5rem; border-radius: 10px; text-align: center;">
    <p style="color: #6b7280; font-size: 0.9rem; font-weight: 500; margin: 0 0 0.5rem 0;">Quick Start</p>
    <p style="color: #9ca3af; font-size: 0.85rem; margin: 0; line-height: 1.4;">Type <strong>1</strong>, <strong>2</strong>, or <strong>3</strong> to select a mode, or use keywords like "recommend", "filter", "compare"</p>
  </div>
</div>
  `.trim();
}

function detectModeSelection(query: string): string | null {
  const lowerQuery = query.toLowerCase().trim();
  if (lowerQuery === '1' || lowerQuery.includes('recommendation') || lowerQuery.includes('suggest')) return 'recommendation';
  if (lowerQuery === '2' || lowerQuery.includes('filter') || lowerQuery.includes('search')) return 'filter';
  if (lowerQuery === '3' || lowerQuery.includes('comparison') || lowerQuery.includes('compare')) return 'comparison';
  return null;
}

function isNavigationCommand(query: string): string | null {
  const lowerQuery = query.toLowerCase().trim();
  if (lowerQuery === 'menu' || lowerQuery === 'main menu' || lowerQuery === 'back' || lowerQuery === 'home') return 'menu';
  if (lowerQuery === 'restart' || lowerQuery === 'start over') return 'restart';
  return null;
}

function manageConversationHistory(history: ChatMessage[] = [], newUserMessage: string, newAssistantMessage?: string): ChatMessage[] {
  let updatedHistory = [...history];
  updatedHistory.push({ role: 'user', content: newUserMessage });
  if (newAssistantMessage) updatedHistory.push({ role: 'assistant', content: newAssistantMessage });
  const maxLength = 12;
  if (updatedHistory.length > maxLength) updatedHistory = updatedHistory.slice(updatedHistory.length - maxLength);
  return updatedHistory;
}

function isVagueProductRequest(query: string): boolean {
  const lowerQuery = query.toLowerCase().trim();
  const vaguePatterns = [
    /^products?$/, /^show me products?$/, /^show me some products?$/,
    /^what products? do you have$/, /^(do you )?have any products?$/,
    /^show me what you have$/, /^what do you sell$/, /^list products?$/
  ];
  return vaguePatterns.some(pattern => pattern.test(lowerQuery));
}

function extractPriceFilter(query: string): { min?: number; max?: number } | null {
  const lowerQuery = query.toLowerCase();
  const underMatch = lowerQuery.match(/(?:under|below|less than)\s*\$?(\d+)/);
  if (underMatch) return { max: parseFloat(underMatch[1]) };
  const overMatch = lowerQuery.match(/(?:over|above|more than)\s*\$?(\d+)/);
  if (overMatch) return { min: parseFloat(overMatch[1]) };
  const rangeMatch = lowerQuery.match(/(?:between\s*)?\$?(\d+)(?:\s*(?:to|-|and)\s*)\$?(\d+)/);
  if (rangeMatch) return { min: parseFloat(rangeMatch[1]), max: parseFloat(rangeMatch[2]) };
  return null;
}

function isProductComparisonQuery(query: string): { products: string[] } | null {
  const lowerQuery = query.toLowerCase();
  if (lowerQuery.includes('difference') || lowerQuery.includes('compare') || lowerQuery.includes('vs') || lowerQuery.includes('versus')) {
    const products: string[] = [];
    const splitPatterns = /\s+(?:and|vs|versus)\s+/i;
    const parts = query.split(splitPatterns);
    if (parts.length >= 2) {
      parts.forEach(part => {
        const productMatch = part.match(/([A-Z][a-z]*(?:\s+[A-Z][a-z]*)*(?:\s+[A-Z][a-z]*-[A-Z][a-z]*)*(?:\s+[A-Z][a-z]*)*)/);
        if (productMatch) products.push(productMatch[1].trim());
      });
    }
    const uniqueProducts = [...new Set(products)];
    if (uniqueProducts.length >= 2) return { products: uniqueProducts };
  }
  return null;
}

function extractProductKeywords(query: string): string[] {
  const lowerQuery = query.toLowerCase();
  const fillerWords = ['is', 'there', 'any', 'do', 'you', 'have', 'show', 'me', 'some', 'find', 'looking', 'for', 'need', 'want', 'what', 'the', 'a', 'an', 'under', 'over', 'below', 'above', 'between', 'to', 'and', 'less', 'more', 'than'];
  const cleanQuery = lowerQuery.replace(/\$?\d+/g, '').replace(/(?:under|below|over|above|less than|more than|between|to|and)/g, '');
  const words = cleanQuery.split(/\s+/)
    .filter(word => word.length > 2 && !fillerWords.includes(word))
    .filter((word, index, self) => self.indexOf(word) === index);
  return words;
}

function filterProductsByPrice(products: Product[], priceFilter: { min?: number; max?: number }): Product[] {
  return products.filter(product => {
    if (priceFilter.min && product.price < priceFilter.min) return false;
    if (priceFilter.max && product.price > priceFilter.max) return false;
    return true;
  });
}

function findMatchingProducts(query: string, products: Product[]): Product[] {
  const productKeywords = extractProductKeywords(query);
  const priceFilter = extractPriceFilter(query);
  let filteredProducts = products;
  if (priceFilter) filteredProducts = filterProductsByPrice(products, priceFilter);
  if (productKeywords.length === 0) return filteredProducts.slice(0, 6);
  const matchedProducts: Product[] = [];
  filteredProducts.forEach(product => {
    const productText = `${product.title} ${product.description} ${product.category}`.toLowerCase();
    const hasMatch = productKeywords.some(keyword =>
      productText.includes(keyword) ||
      keyword.includes('shirt') && productText.includes('shirt') ||
      keyword.includes('hoodie') && productText.includes('hoodie') ||
      keyword.includes('pant') && productText.includes('pant') ||
      keyword.includes('sweatshirt') && productText.includes('sweatshirt')
    );
    if (hasMatch) matchedProducts.push(product);
  });
  return matchedProducts.length > 0 ? matchedProducts.slice(0, 6) : filteredProducts.slice(0, 6);
}

function generateQuickResponse(query: string): string | null {
  const lowerQuery = query.toLowerCase().trim();
  if (/^(hi|hello|hey|greetings|good (morning|afternoon|evening))/.test(lowerQuery)) {
    return `Hello! Welcome to our store. How can I assist you today?`;
  }
  if (/^(thanks|thank you|appreciate it|cheers)/.test(lowerQuery)) {
    return "You're welcome! Is there anything else I can help you with?";
  }
  if (/^(bye|goodbye|see you|farewell)/.test(lowerQuery)) {
    return "Goodbye! Feel free to return if you need more assistance.";
  }
  return null;
}

async function handleRecommendationMode(session: ChatSession, query: string): Promise<string> {
  if (!session.modeStep) session.modeStep = 1;

  if (session.modeStep === 1) {
    session.modeStep = 2;
    return `
<div style="max-width: 600px; margin: 0 auto; padding: 2rem; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);">
  <h2 style="color: #1f2937; text-align: center; margin-bottom: 1.5rem; font-size: 1.5rem; font-weight: 600;">Product Recommendations</h2>
  
  <div style="background: #fafafa; padding: 1.5rem; border-radius: 10px; margin-bottom: 1.5rem; border: 1px solid #e5e7eb;">
    <h3 style="margin: 0 0 1rem 0; color: #1f2937; font-size: 1.1rem; text-align: center;">What are you shopping for today?</h3>
    
    <div style="display: grid; gap: 0.75rem;">
      <div style="padding: 1rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-size: 1.1rem;">👕</span>
          <div>
            <strong style="color: #1f2937; font-size: 0.95rem;">Clothing & Apparel</strong>
            <p style="color: #6b7280; font-size: 0.85rem; margin: 0.25rem 0 0 0;">Type: "clothing", "shirts"</p>
          </div>
        </div>
      </div>
      
      <div style="padding: 1rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-size: 1.1rem;">🏃</span>
          <div>
            <strong style="color: #1f2937; font-size: 0.95rem;">Athletic & Sportswear</strong>
            <p style="color: #6b7280; font-size: 0.85rem; margin: 0.25rem 0 0 0;">Type: "athletic", "workout"</p>
          </div>
        </div>
      </div>
      
      <div style="padding: 1rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-size: 1.1rem;">🧥</span>
          <div>
            <strong style="color: #1f2937; font-size: 0.95rem;">Outerwear & Jackets</strong>
            <p style="color: #6b7280; font-size: 0.85rem; margin: 0.25rem 0 0 0;">Type: "jackets", "hoodies"</p>
          </div>
        </div>
      </div>
    </div>
  </div>
  
  <div style="background: #f8f9fa; padding: 1.25rem; border-radius: 8px; text-align: center;">
    <p style="color: #6b7280; font-size: 0.9rem; margin: 0 0 0.5rem 0;">How to continue</p>
    <p style="color: #9ca3af; font-size: 0.85rem; margin: 0;">Simply type what you're looking for or use the keywords above</p>
  </div>
</div>
    `.trim();
  }

  if (session.modeStep === 2) {
    try {
      const allProducts = await wordpressAPI.getAllProducts();
      let matchedProducts: Product[] = [];
      const lowerQuery = query.toLowerCase();

      if (lowerQuery.includes('clothing') || lowerQuery.includes('apparel') || lowerQuery.includes('shirt')) {
        matchedProducts = allProducts.filter(p =>
          p.title.toLowerCase().includes('shirt') ||
          p.title.toLowerCase().includes('hoodie') ||
          p.title.toLowerCase().includes('sweatshirt')
        );
      } else if (lowerQuery.includes('athletic') || lowerQuery.includes('sport') || lowerQuery.includes('workout')) {
        matchedProducts = allProducts.filter(p =>
          p.title.toLowerCase().includes('gym') ||
          p.title.toLowerCase().includes('sport') ||
          p.title.toLowerCase().includes('active')
        );
      } else if (lowerQuery.includes('outerwear') || lowerQuery.includes('jacket')) {
        matchedProducts = allProducts.filter(p =>
          p.title.toLowerCase().includes('jacket') ||
          p.title.toLowerCase().includes('hoodie')
        );
      } else if (lowerQuery.includes('pants') || lowerQuery.includes('bottom')) {
        matchedProducts = allProducts.filter(p =>
          p.title.toLowerCase().includes('pant')
        );
      } else {
        const keywords = extractProductKeywords(query);
        matchedProducts = allProducts.filter(p =>
          keywords.some(keyword =>
            p.title.toLowerCase().includes(keyword) ||
            p.description.toLowerCase().includes(keyword)
          )
        );
      }

      if (matchedProducts.length === 0) matchedProducts = allProducts.slice(0, 6);
      else matchedProducts = matchedProducts.slice(0, 6);

      session.lastShownProducts = matchedProducts;
      session.modeStep = 3;
      return await generateProductCards(matchedProducts, "Based on your preferences:");

    } catch (error) {
      return "I'm having trouble accessing our products right now. Please try again later.";
    }
  }

  if (session.modeStep === 3) {
    if (query.toLowerCase().includes('more') || query.toLowerCase().includes('other') || query.toLowerCase().includes('different')) {
      session.modeStep = 2;
      return await handleRecommendationMode(session, "show me more options");
    } else {
      return "Would you like to see more products, start a new search, or return to the main menu?";
    }
  }

  return "Type 'menu' to return to the main menu.";
}

async function handleFilterMode(session: ChatSession, query: string): Promise<string> {
  if (!session.modeStep) session.modeStep = 1;
  if (!session.modeData) session.modeData = {};

  if (session.modeStep === 1) {
    session.modeStep = 2;
    return `
<div style="max-width: 600px; margin: 0 auto; padding: 2rem; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);">
  <h2 style="color: #1f2937; text-align: center; margin-bottom: 1.5rem; font-size: 1.5rem; font-weight: 600;">Smart Filter</h2>
  
  <div style="background: #fafafa; padding: 1.5rem; border-radius: 10px; margin-bottom: 1.5rem; border: 1px solid #e5e7eb;">
    <h3 style="margin: 0 0 1rem 0; color: #1f2937; font-size: 1.1rem; text-align: center;">Filter products by your criteria</h3>
    
    <div style="margin-bottom: 1.5rem;">
      <h4 style="color: #1f2937; margin-bottom: 0.75rem; font-size: 1rem;">Price Range</h4>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; text-align: center;">
          <strong style="color: #1f2937; font-size: 0.9rem;">Under $30</strong>
        </div>
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; text-align: center;">
          <strong style="color: #1f2937; font-size: 0.9rem;">$30 - $60</strong>
        </div>
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; text-align: center;">
          <strong style="color: #1f2937; font-size: 0.9rem;">$60 - $100</strong>
        </div>
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; text-align: center;">
          <strong style="color: #1f2937; font-size: 0.9rem;">Over $100</strong>
        </div>
      </div>
    </div>
    
    <div>
      <h4 style="color: #1f2937; margin-bottom: 0.75rem; font-size: 1rem;">Categories</h4>
      <div style="display: grid; gap: 0.5rem;">
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
          <strong style="color: #1f2937;">Shirts & Tops</strong>
        </div>
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
          <strong style="color: #1f2937;">Pants & Bottoms</strong>
        </div>
        <div style="padding: 0.75rem; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
          <strong style="color: #1f2937;">Hoodies & Sweatshirts</strong>
        </div>
      </div>
    </div>
  </div>
  
  <div style="background: #f8f9fa; padding: 1.25rem; border-radius: 8px; text-align: center;">
    <p style="color: #6b7280; font-size: 0.9rem; margin: 0 0 0.5rem 0;">Example Filters</p>
    <p style="color: #9ca3af; font-size: 0.85rem; margin: 0;">"hoodies under $50" • "pants $30-70" • "shirts over $20"</p>
  </div>
</div>
    `.trim();
  }

  if (session.modeStep >= 2) {
    try {
      const allProducts = await wordpressAPI.getAllProducts();
      const priceFilter = extractPriceFilter(query);
      const keywords = extractProductKeywords(query);
      let filteredProducts = allProducts;

      if (priceFilter) {
        filteredProducts = filterProductsByPrice(filteredProducts, priceFilter);
        session.modeData.priceFilter = priceFilter;
      }

      if (keywords.length > 0) {
        filteredProducts = filteredProducts.filter(p =>
          keywords.some(keyword =>
            p.title.toLowerCase().includes(keyword) ||
            p.description.toLowerCase().includes(keyword) ||
            p.category && p.category.toLowerCase().includes(keyword)
          )
        );
        session.modeData.keywords = keywords;
      }

      if (filteredProducts.length === 0) {
        return `
<div style="padding: 1.5rem; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
  <h3 style="color: #92400e; margin-top: 0; font-size: 1.1rem;">No products found</h3>
  <p style="color: #92400e; margin-bottom: 0.5rem;">No products match your current filters. Try:</p>
  <ul style="color: #92400e; margin: 0; padding-left: 1.2rem;">
    <li>Adjusting your price range</li>
    <li>Using different keywords</li>
  </ul>
</div>
        `.trim();
      }

      session.lastShownProducts = filteredProducts.slice(0, 8);
      session.modeStep = 3;

      let filterSummary = "Filtered results";
      if (session.modeData.priceFilter) {
        if (session.modeData.priceFilter.max) filterSummary += ` under $${session.modeData.priceFilter.max}`;
        else if (session.modeData.priceFilter.min) filterSummary += ` over $${session.modeData.priceFilter.min}`;
      }
      if (session.modeData.keywords) filterSummary += ` for "${session.modeData.keywords.join(' ')}"`;
      filterSummary += ":";

      return await generateProductCards(filteredProducts.slice(0, 8), filterSummary);

    } catch (error) {
      return "I'm having trouble filtering products right now. Please try again later.";
    }
  }

  return "Type 'menu' to return to the main menu.";
}

async function handleComparisonMode(session: ChatSession, query: string): Promise<string> {
  if (!session.modeStep) session.modeStep = 1;
  if (!session.modeData) session.modeData = { products: [] };

  if (session.modeStep === 1) {
    session.modeStep = 2;
    return `
<div style="max-width: 600px; margin: 0 auto; padding: 2rem; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);">
  <h2 style="color: #1f2937; text-align: center; margin-bottom: 1.5rem; font-size: 1.5rem; font-weight: 600;">Product Comparison</h2>
  
  <div style="background: #fafafa; padding: 1.5rem; border-radius: 10px; border: 1px solid #e5e7eb;">
    <h3 style="margin: 0 0 1rem 0; color: #1f2937; font-size: 1.1rem;">Step 1: First product</h3>
    <p style="color: #6b7280; margin-bottom: 1rem;">What's the first product you'd like to compare?</p>
    
    <div style="background: #fffbeb; padding: 1rem; border-radius: 8px; border-left: 4px solid #f59e0b;">
      <p style="color: #92400e; margin: 0; font-size: 0.9rem;">💡 Use the exact or partial product name</p>
    </div>
  </div>
</div>
    `.trim();
  }

  if (session.modeStep === 2) {
    try {
      const allProducts = await wordpressAPI.getAllProducts();
      const keywords = query.toLowerCase().split(' ');
      const firstProduct = allProducts.find(p =>
        keywords.some(keyword => p.title.toLowerCase().includes(keyword))
      );

      if (!firstProduct) {
        return `
<div style="padding: 1.5rem; background: #fef2f2; border-radius: 8px; border-left: 4px solid #ef4444;">
  <h3 style="color: #b91c1c; margin-top: 0; font-size: 1.1rem;">Product not found</h3>
  <p style="color: #b91c1c; margin-bottom: 0;">I couldn't find a product matching "${query}". Please try different keywords.</p>
</div>
        `.trim();
      }

      session.modeData.products = [firstProduct];
      session.modeStep = 3;

      return `
<div style="max-width: 600px; margin: 0 auto; padding: 2rem; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);">
  <h2 style="color: #1f2937; text-align: center; margin-bottom: 1.5rem; font-size: 1.5rem; font-weight: 600;">Product Comparison</h2>
  
  <div style="background: #f0fdf4; padding: 1.5rem; border-radius: 10px; border: 1px solid #bbf7d0; margin-bottom: 1rem;">
    <h3 style="margin: 0 0 0.5rem 0; color: #166534; font-size: 1.1rem;">First Product Selected:</h3>
    <p style="color: #166534; margin: 0; font-weight: 600;">${firstProduct.title} - $${firstProduct.price.toFixed(2)}</p>
  </div>
  
  <div style="background: #fafafa; padding: 1.5rem; border-radius: 10px; border: 1px solid #e5e7eb;">
    <h3 style="margin: 0 0 1rem 0; color: #1f2937; font-size: 1.1rem;">Step 2: Second product</h3>
    <p style="color: #6b7280; margin: 0;">What's the second product you'd like to compare it with?</p>
  </div>
</div>
      `.trim();

    } catch (error) {
      return "I'm having trouble accessing products. Please try again.";
    }
  }

  if (session.modeStep === 3) {
    try {
      const allProducts = await wordpressAPI.getAllProducts();
      const keywords = query.toLowerCase().split(' ');
      const secondProduct = allProducts.find(p =>
        keywords.some(keyword => p.title.toLowerCase().includes(keyword)) &&
        p._id !== session.modeData.products[0]._id
      );

      if (!secondProduct) {
        return `
<div style="padding: 1.5rem; background: #fef2f2; border-radius: 8px; border-left: 4px solid #ef4444;">
  <h3 style="color: #b91c1c; margin-top: 0; font-size: 1.1rem;">Second product not found</h3>
  <p style="color: #b91c1c; margin-bottom: 0;">Make sure it's different from the first product.</p>
</div>
        `.trim();
      }

      session.modeData.products.push(secondProduct);
      session.lastShownProducts = session.modeData.products;
      session.modeStep = 4;
      return generateProductComparison(session.modeData.products[0], secondProduct);

    } catch (error) {
      return "I'm having trouble accessing products. Please try again.";
    }
  }

  if (session.modeStep === 4) {
    if (query.toLowerCase().includes('new') || query.toLowerCase().includes('different') || query.toLowerCase().includes('other')) {
      session.modeStep = 1;
      session.modeData = { products: [] };
      return await handleComparisonMode(session, "start");
    } else {
      return `
<div style="max-width: 500px; margin: 0 auto; padding: 2rem; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08); text-align: center;">
  <h3 style="color: #1f2937; font-size: 1.2rem; margin: 0 0 1rem 0;">What would you like to do next?</h3>
  
  <div style="display: grid; gap: 0.75rem; margin-bottom: 1rem;">
    <div style="padding: 1rem; background: #fffbeb; border: 1px solid #fef3c7; border-radius: 8px;">
      <p style="color: #92400e; margin: 0; font-size: 0.95rem;">🔄 Compare different products</p>
    </div>
    
    <div style="padding: 1rem; background: #eff6ff; border: 1px solid #dbeafe; border-radius: 8px;">
      <p style="color: #1e40af; margin: 0; font-size: 0.95rem;">🏠 Return to main menu</p>
    </div>
  </div>
</div>
      `.trim();
    }
  }

  return "Type 'menu' to return to the main menu.";
}

async function generateProductCards(products: Product[], title: string): Promise<string> {
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';

  let html = `<div style="margin: 20px 0;"><h2 style="color: #333; text-align: center;">${title}</h2></div>`;

  html += `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin: 20px 0;">`;

  for (const product of products) {
    // For variable products, try to fetch variations but handle failures gracefully
    if (product.type === 'variable') {
      try {
        console.log(`Fetching variations for product ${product._id}`);
        const variations = await wordpressAPI.getProductVariations(product._id);
        if (variations.length > 0) {
          product.variations = variations;
          console.log(`Found ${variations.length} variations for product ${product._id}`);
        }
      } catch (error) {
        console.error(`Failed to fetch variations for product ${product._id}:`, error);
        // Don't set variations, so we'll show the fallback interface
      }
    }

    html += `
<div style="background: #fff; padding: 20px; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; transition: transform 0.2s;">
  ${product.image_url ? `
    <img src="${product.image_url}" loading="lazy" 
         style="width: 100%; height: 200px; object-fit: contain; border-radius: 12px; margin-bottom: 15px; background: #f8f9fa;"
         onerror="this.style.display='none'"/>
  ` : ''}
  <h3 style="color: #2d3748; font-size: 20px; margin: 0 0 10px 0; font-weight: 600;">${product.title}</h3>
  <p style="color: #4a5568; font-size: 14px; line-height: 1.5; margin-bottom: 15px;">
    ${product.description.substring(0, 100)}${product.description.length > 100 ? '...' : ''}
  </p>
  
  ${product.variations && product.variations.length > 0 ? 
    generateVariantSelector(product) : 
    product.type === 'variable' ? 
      generateVariableProductFallback(product) :
      `<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
        <span style="font-size: 24px; color: #2b6cb0; font-weight: 700;">$${product.price.toFixed(2)}</span>
        <span style="font-size: 12px; color: ${product.inventory > 0 ? '#38a169' : '#e53e3e'}; font-weight: 600;">
          ${product.inventory > 0 ? '✅ In Stock' : '❌ Out of Stock'}
        </span>
      </div>`
  }
  
  <div style="display: flex; gap: 8px; flex-wrap: wrap;">
    <a href="${siteUrl}/product/${product.slug}" 
       target="_blank"
       style="flex: 1; text-align: center; background: #edf2f7; color: #2d3748; padding: 10px 16px; border-radius: 8px; 
              text-decoration: none; font-size: 14px; font-weight: 500; transition: background 0.2s;">
      View Details
    </a>
    ${product.variations && product.variations.length > 0 ? 
      generateVariantBuyButton(product, siteUrl) :
      product.type === 'variable' ?
        `<div style="flex: 1; text-align: center; background: #f59e0b; color: #fff; padding: 10px 16px; border-radius: 8px; 
                      font-size: 13px; font-weight: 500;">
          Select Options on Product Page
        </div>` :
        `<a href="${siteUrl}/checkout/?add-to-cart=${product._id}" 
           target="_blank"
           style="flex: 1; text-align: center; background: #3182ce; color: #fff; padding: 10px 16px; border-radius: 8px; 
                  text-decoration: none; font-size: 14px; font-weight: 500;">
          Buy Now
        </a>`
    }
  </div>
</div>
    `.trim();
  }

  html += `</div>`;

  html += `
<div style="text-align: center; margin: 30px 0; padding: 20px; background: #f7fafc; border-radius: 12px;">
  <p style="color: #4a5568; margin-bottom: 10px;">Need help choosing or have questions?</p>
  <p style="color: #718096; font-size: 14px;">Type 'menu' to return to main menu or ask me anything about these products!</p>
</div>
  `;

  return html;
}

function generateVariantSelector(product: Product): string {
  if (!product.variations || product.variations.length === 0) {
    return `<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
      <span style="font-size: 24px; color: #2b6cb0; font-weight: 700;">$${product.price.toFixed(2)}</span>
      <span style="font-size: 12px; color: ${product.inventory > 0 ? '#38a169' : '#e53e3e'}; font-weight: 600;">
        ${product.inventory > 0 ? '✅ In Stock' : '❌ Out of Stock'}
      </span>
    </div>`;
  }

  const priceRange = {
    min: Math.min(...product.variations.map(v => v.price)),
    max: Math.max(...product.variations.map(v => v.price))
  };

  let html = `
  <div style="margin-bottom: 15px;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
      <span style="font-size: 20px; color: #2b6cb0; font-weight: 700;">
        ${priceRange.min === priceRange.max ? `$${priceRange.min.toFixed(2)}` : `$${priceRange.min.toFixed(2)} - $${priceRange.max.toFixed(2)}`}
      </span>
      <span style="font-size: 12px; color: #38a169; font-weight: 600;">🎯 ${product.variations.length} Variants</span>
    </div>
    
    <div style="background: #f0f9ff; padding: 12px; border-radius: 8px; margin-bottom: 10px; border-left: 4px solid #3b82f6;">
      <h4 style="margin: 0 0 12px 0; color: #1e40af; font-size: 14px; font-weight: 600;">📋 Available Variants:</h4>
      <div style="display: grid; gap: 8px;">`;

  // Show each variant as a separate option with its own buy button
  product.variations.forEach((variation, index) => {
    const attributeStr = Object.entries(variation.attributes)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
    
    const stockStatus = variation.stock_status === 'instock';
    
    html += `
      <div style="background: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px; padding: 10px; display: flex; justify-content: space-between; align-items: center;">
        <div style="flex: 1;">
          <div style="color: #374151; font-size: 13px; font-weight: 500; margin-bottom: 2px;">${attributeStr}</div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="color: #1f2937; font-size: 16px; font-weight: 600;">$${variation.price.toFixed(2)}</span>
            <span style="font-size: 11px; color: ${stockStatus ? '#059669' : '#dc2626'}; font-weight: 500;">
              ${stockStatus ? '✅ In Stock' : '❌ Out of Stock'}
            </span>
          </div>
        </div>
        <div style="margin-left: 10px;">
          ${stockStatus ? 
            generateVariantBuyButtonForVariation(product, variation) :
            `<span style="background: #f3f4f6; color: #6b7280; padding: 6px 12px; border-radius: 4px; font-size: 12px; font-weight: 500;">Unavailable</span>`
          }
        </div>
      </div>`;
  });

  html += `
      </div>
    </div>
  </div>`;

  return html;
}

function generateVariantBuyButton(product: Product, siteUrl: string): string {
  if (!product.variations || product.variations.length === 0) {
    return `<a href="${siteUrl}/checkout/?add-to-cart=${product._id}" 
       target="_blank"
       style="flex: 1; text-align: center; background: #3182ce; color: #fff; padding: 10px 16px; border-radius: 8px; 
              text-decoration: none; font-size: 14px; font-weight: 500;">
      Buy Now
    </a>`;
  }

  // For variable products, show a message to select variants above
  return `<div style="flex: 1; text-align: center; background: #f3f4f6; color: #6b7280; padding: 10px 16px; border-radius: 8px; 
                    font-size: 13px; font-weight: 500; border: 2px dashed #d1d5db;">
    👆 Choose variant above to add to cart
  </div>`;
}

function generateVariantBuyButtonForVariation(product: Product, variation: ProductVariant): string {
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  
  // Generate the cart URL with variation and attributes
  let cartUrl = `${siteUrl}/cart/?add-to-cart=${product._id}&variation_id=${variation.id}`;
  
  // Add attribute parameters
  Object.entries(variation.attributes).forEach(([key, value]) => {
    cartUrl += `&attribute_${key.toLowerCase().replace(/\s+/g, '_')}=${encodeURIComponent(value)}`;
  });
  
  return `<a href="${cartUrl}" 
     target="_blank"
     style="background: #10b981; color: #fff; padding: 6px 12px; border-radius: 4px; 
            text-decoration: none; font-size: 12px; font-weight: 500; transition: background 0.2s;
            display: inline-block;">
    Add to Cart
  </a>`;
}

function generateVariableProductFallback(product: Product): string {
  return `
  <div style="margin-bottom: 15px;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
      <span style="font-size: 20px; color: #2b6cb0; font-weight: 700;">From $${product.price.toFixed(2)}</span>
      <span style="font-size: 12px; color: #f59e0b; font-weight: 600;">🎯 Has Variants</span>
    </div>
    
    <div style="background: #fefce8; padding: 12px; border-radius: 8px; margin-bottom: 10px; border-left: 4px solid #f59e0b;">
      <h4 style="margin: 0 0 8px 0; color: #92400e; font-size: 14px; font-weight: 600;">📋 Multiple Options Available</h4>
      <p style="margin: 0; color: #92400e; font-size: 13px; line-height: 1.4;">
        This product has different variants (size, color, etc.). Click "View Details" to see all available options and select your preferred variant.
      </p>
    </div>
  </div>`;
}

function generateProductComparison(product1: Product, product2: Product): string {
  const siteUrl = process.env.WORDPRESS_SITE_URL || 'http://chatbot.ijkstaging.com';
  const priceDiff = Math.abs(product1.price - product2.price);
  const cheaper = product1.price < product2.price ? product1 : product2;
  const moreExpensive = product1.price > product2.price ? product1 : product2;

  return `
<div style="max-width: 900px; margin: 0 auto; padding: 30px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; background: #fafafa; border-radius: 12px;">
  <h2 style="text-align: center; color: #111; margin-bottom: 35px; font-size: 28px; font-weight: 700; letter-spacing: -0.5px;">⚖️ Product Comparison</h2>
  
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 35px;">
    
    <div style="background: white; padding: 25px; border-radius: 16px; color: #111; box-shadow: 0 4px 20px rgba(0,0,0,0.05); border: 1px solid #eee;">
      <div style="padding: 0;">
        <h3 style="margin: 0 0 15px 0; font-size: 20px; font-weight: 600; color: #111;">${product1.title}</h3>
        ${product1.image_url ? `
          <div style="width: 100%; height: 200px; display: flex; align-items: center; justify-content: center; background: #f9f9f9; border-radius: 10px; margin: 15px 0; overflow: hidden;">
            <img src="${product1.image_url}" style="max-width: 90%; max-height: 180px; object-fit: contain;" />
          </div>
        ` : ''}
        <div style="margin: 20px 0;">
          <p style="font-size: 26px; font-weight: 700; margin: 0; color: #111;">$${product1.price.toFixed(2)}</p>
        </div>
        <p style="font-size: 14px; line-height: 1.6; color: #444; margin-bottom: 20px;">${product1.description.substring(0, 120)}${product1.description.length > 120 ? '...' : ''}</p>
        <div style="font-size: 13px; color: #555;">
          <p style="margin: 8px 0; display: flex; align-items: center;"><span style="font-weight: 600; min-width: 80px;">Category:</span> ${product1.category}</p>
          <p style="margin: 8px 0; display: flex; align-items: center;"><span style="font-weight: 600; min-width: 80px;">Stock:</span> ${product1.inventory > 0 ? '<span style="color: #22c55e; margin-left: 4px;">✅ Available</span>' : '<span style="color: #ef4444; margin-left: 4px;">❌ Out of Stock</span>'}</p>
        </div>
        <div style="margin-top: 20px;">
          <a href="${siteUrl}/product/${product1.slug}" 
             target="_blank"
             style="display: block; text-align: center; background: #3b82f6; color: white; padding: 12px 20px; border-radius: 8px; 
                    text-decoration: none; font-size: 14px; font-weight: 500; transition: background 0.2s;">
            View Product
          </a>
        </div>
      </div>
    </div>

    <div style="background: white; padding: 25px; border-radius: 16px; color: #111; box-shadow: 0 4px 20px rgba(0,0,0,0.05); border: 1px solid #eee;">
      <div style="padding: 0;">
        <h3 style="margin: 0 0 15px 0; font-size: 20px; font-weight: 600; color: #111;">${product2.title}</h3>
        ${product2.image_url ? `
          <div style="width: 100%; height: 200px; display: flex; align-items: center; justify-content: center; background: #f9f9f9; border-radius: 10px; margin: 15px 0; overflow: hidden;">
            <img src="${product2.image_url}" style="max-width: 90%; max-height: 180px; object-fit: contain;" />
          </div>
        ` : ''}
        <div style="margin: 20px 0;">
          <p style="font-size: 26px; font-weight: 700; margin: 0; color: #111;">$${product2.price.toFixed(2)}</p>
        </div>
        <p style="font-size: 14px; line-height: 1.6; color: #444; margin-bottom: 20px;">${product2.description.substring(0, 120)}${product2.description.length > 120 ? '...' : ''}</p>
        <div style="font-size: 13px; color: #555;">
          <p style="margin: 8px 0; display: flex; align-items: center;"><span style="font-weight: 600; min-width: 80px;">Category:</span> ${product2.category}</p>
          <p style="margin: 8px 0; display: flex; align-items: center;"><span style="font-weight: 600; min-width: 80px;">Stock:</span> ${product2.inventory > 0 ? '<span style="color: #22c55e; margin-left: 4px;">✅ Available</span>' : '<span style="color: #ef4444; margin-left: 4px;">❌ Out of Stock</span>'}</p>
        </div>
        <div style="margin-top: 20px;">
          <a href="${siteUrl}/product/${product2.slug}" 
             target="_blank"
             style="display: block; text-align: center; background: #3b82f6; color: white; padding: 12px 20px; border-radius: 8px; 
                    text-decoration: none; font-size: 14px; font-weight: 500; transition: background 0.2s;">
            View Product
          </a>
        </div>
      </div>
    </div>

  </div>

  <div style="background: white; padding: 25px; border-radius: 16px; color: #111; margin-bottom: 25px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); border: 1px solid #eee;">
    <h3 style="margin: 0 0 20px 0; font-size: 20px; text-align: center; font-weight: 600; color: #111;">📊 Quick Analysis</h3>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
      <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; border-left: 4px solid #3b82f6;">
        <h4 style="margin: 0 0 12px 0; color: #111; font-weight: 600; font-size: 16px;">💰 Price Difference</h4>
        <p style="margin: 0; font-size: 20px; font-weight: 700; color: #111;">$${priceDiff.toFixed(2)}</p>
        <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">${cheaper.title.split(' ').slice(0, 2).join(' ')} is cheaper</p>
      </div>
      <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; border-left: 4px solid #10b981;">
        <h4 style="margin: 0 0 12px 0; color: #111; font-weight: 600; font-size: 16px;">🏷️ Categories</h4>
        <p style="margin: 0; font-size: 14px; color: #555;">${product1.title.split(' ').slice(0, 2).join(' ')}: <span style="font-weight: 500;">${product1.category}</span></p>
        <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">${product2.title.split(' ').slice(0, 2).join(' ')}: <span style="font-weight: 500;">${product2.category}</span></p>
      </div>
    </div>
  </div>

  <div style="background: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; box-shadow: 0 4px 20px rgba(0,0,0,0.05); border-left: 4px solid #6366f1; border: 1px solid #eee;">
    <h3 style="margin: 0 0 15px 0; color: #111; font-size: 20px; font-weight: 600;">🎯 My Recommendation</h3>
    <div style="color: #374151; font-size: 16px; line-height: 1.6;">
      ${priceDiff > 20
      ? `<p style="margin-bottom: 12px;"><strong style="color: #111;">Budget Choice:</strong> ${cheaper.title} saves you $${priceDiff.toFixed(2)}</p><p style="margin-bottom: 0;"><strong style="color: #111;">Premium Choice:</strong> ${moreExpensive.title} offers potential additional features for the higher price.</p>`
      : `<p style="margin-bottom: 12px;">Both products are similarly priced (within $${priceDiff.toFixed(2)}), so your choice can be based on personal preference, design, or specific features that matter to you.</p>`
    }
      <p style="margin-top: 15px; margin-bottom: 0; padding-top: 15px; border-top: 1px solid #eee;"><strong style="color: #111;">Consider:</strong> Style preferences, intended use, and brand preference.</p>
    </div>
  </div>

  <div style="text-align: center; margin: 30px 0;">
    <p style="color: #555; margin-bottom: 20px; font-size: 16px;">Ready to make a decision or need more help?</p>
    
    <div style="display: flex; gap: 12px; justify-content: center; margin-bottom: 20px;">
      <a href="${siteUrl}/product/${product1.slug}" 
         target="_blank"
         style="background: #3b82f6; color: white; padding: 12px 24px; border-radius: 8px; 
                text-decoration: none; font-size: 14px; font-weight: 500; transition: background 0.2s;">
        View ${product1.title.split(' ').slice(0, 2).join(' ')}
      </a>
      <a href="${siteUrl}/product/${product2.slug}" 
         target="_blank"
         style="background: #10b981; color: white; padding: 12px 24px; border-radius: 8px; 
                text-decoration: none; font-size: 14px; font-weight: 500; transition: background 0.2s;">
        View ${product2.title.split(' ').slice(0, 2).join(' ')}
      </a>
    </div>
    
    <p style="color: #777; font-size: 14px; margin-top: 20px;">Type 'menu' to go on Main Menu!</p>
  </div>
</div>
  `.trim();
}

export async function POST(req: NextRequest): Promise<NextResponse<AssistantResponse>> {
  try {
    const body = await req.json();
    const { query, history = [], sessionId } = requestSchema.parse(body);

    console.log('User query:', query);

    // Get or create session
    const session = getOrCreateSession(sessionId ?? undefined);

    const currentHistory = history.length > 0 ?
      manageConversationHistory(history, query) :
      manageConversationHistory(session.history, query);

    // Check for navigation commands first
    const navigationCommand = isNavigationCommand(query);
    if (navigationCommand) {
      if (navigationCommand === 'menu' || navigationCommand === 'restart') {
        session.currentMode = 'menu';
        session.modeStep = 0;
        session.modeData = {};

        const menuResponse = generateModeSelectionMenu();
        session.history = manageConversationHistory(currentHistory, menuResponse);
        return NextResponse.json({
          reply: menuResponse,
          history: session.history,
          phase: 'general',
          sessionId: session.id
        });
      }
    }

    // For greetings, show menu instead of quick response
    const lowerQuery = query.toLowerCase().trim();
    if (/^(hi|hello|hey|greetings|good (morning|afternoon|evening))/.test(lowerQuery)) {
      session.currentMode = 'menu';
      const menuResponse = generateModeSelectionMenu();
      session.history = manageConversationHistory(currentHistory, menuResponse);
      return NextResponse.json({
        reply: menuResponse,
        history: session.history,
        phase: 'general',
        sessionId: session.id
      });
    }

    // Try quick response for other common queries (thanks, bye, etc.)
    const quickResponse = generateQuickResponse(query);
    if (quickResponse) {
      session.history = manageConversationHistory(currentHistory, quickResponse);
      return NextResponse.json({
        reply: quickResponse,
        history: session.history,
        phase: 'general',
        sessionId: session.id
      });
    }

    // If no current mode or first interaction, show mode selection menu
    if (!session.currentMode || session.currentMode === 'menu') {
      const modeSelection = detectModeSelection(query);

      if (modeSelection) {
        session.currentMode = modeSelection as any;
        session.modeStep = 1;
        session.modeData = {};

        // Handle each mode's first step
        let response = "";

        switch (modeSelection) {
          case 'recommendation':
            response = await handleRecommendationMode(session, query);
            break;
          case 'filter':
            response = await handleFilterMode(session, query);
            break;
          case 'comparison':
            response = await handleComparisonMode(session, query);
            break;
        }

        session.history = manageConversationHistory(currentHistory, response);
        return NextResponse.json({
          reply: response,
          history: session.history,
          phase: 'recommendation',
          sessionId: session.id
        });
      } else {
        // Show mode selection menu
        const menuResponse = generateModeSelectionMenu();
        session.currentMode = 'menu';
        session.history = manageConversationHistory(currentHistory, menuResponse);
        return NextResponse.json({
          reply: menuResponse,
          history: session.history,
          phase: 'general',
          sessionId: session.id
        });
      }
    }

    // Handle ongoing mode interactions
    let response = "";

    switch (session.currentMode) {
      case 'recommendation':
        response = await handleRecommendationMode(session, query);
        break;
      case 'filter':
        response = await handleFilterMode(session, query);
        break;
      case 'comparison':
        response = await handleComparisonMode(session, query);
        break;
      default:
        response = generateModeSelectionMenu();
        session.currentMode = 'menu';
        break;
    }

    session.history = manageConversationHistory(currentHistory, response);
    return NextResponse.json({
      reply: response,
      history: session.history,
      phase: 'recommendation',
      lastShownProducts: session.lastShownProducts,
      sessionId: session.id
    });

  } catch (err: any) {
    console.error("Customer Assistant Error:", err);

    return NextResponse.json(
      {
        reply: "I apologize, but I'm having some technical difficulties right now. Please type 'menu' to see the available options.",
        error: "Service temporarily unavailable",
        phase: 'general'
      },
      { status: 200 }
    );
  }
}