import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import dotenv from 'dotenv';
import { wordpressAPI, Product } from '../../../libs/wordpress-api';

dotenv.config();

// Interfaces remain the same
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AssistantResponse {
  reply: string;
  redirect?: string;
  product?: string;
  addToCart?: { id: string; title: string; price: number; image_url?: string };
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
}

const SESSION_TIMEOUT = 5 * 60 * 1000;
export const sessions = new Map<string, ChatSession>();

// Helper function to get or create session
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

function generateSessionId(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
}

// Clean up old sessions periodically
setInterval(() => {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  
  for (const [id, session] of sessions.entries()) {
    if (now - session.updatedAt > oneHour) {
      sessions.delete(id);
    }
  }
}, 30 * 60 * 1000);

const requestSchema = z.object({
  query: z.string().min(1).max(500),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string()
  })).optional(),
  lastShownProducts: z.array(z.object({
    _id: z.string(),
    title: z.string(),
    price: z.number(),
    inventory: z.number(),
    description: z.string(),
    slug: z.any(),
    category: z.string().optional(),
    image_url: z.string().optional()
  })).optional(),
  sessionId: z.string().nullable().optional()
});

const config = {
  maxHistoryLength: 10,
  generalAiModel: "gpt-3.5-turbo" as const,
  recommendationAiModel: "gpt-3.5-turbo" as const,
  baseUrl: "https://plugin.ijkstaging.com",
  storeName: process.env.STORE_NAME || "Plugin Store",
  timeoutMs: 10000,
  
  semanticKeywords: {
    'printer': ['printer', 'card printer', 'id printer', 'badge printer', 'printing machine'],
    'projector': ['projector', 'video projector', 'presentation projector', 'digital projector', 'lcd projector', 'led projector'],
    'electronics': ['electronic', 'device', 'machine', 'equipment'],
    'mobile': ['mobile', 'phone', 'smartphone', 'cell phone', 'cellular'],
  },
  
  fallbackResponses: [
    "I'm not quite sure I understand. Could you rephrase that or tell me more about what you're looking for?",
    "I want to help you with that. Could you provide more details about what you need?",
    "I'm still learning! Could you try asking that in a different way?",
    "Let me connect you with a human agent who can better assist with that request.",
    "I'm not certain about that. Would you like me to show you our available products instead?",
  ],
  
  vagueProductQuestions: [
    "I'd be happy to show you products! Could you please specify what type of product you're looking for? For example: card printers, projectors, electronics, or something specific?",
    "Sure! To help you better, could you tell me what kind of product you need? We have card printers, projectors, electronics, and more.",
    "I can show you products, but it would help if you could be more specific. What type of product are you interested in buying?",
  ]
};

// Initialize OpenAI with better error handling
let openai: OpenAI;
try {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || '',
    timeout: 30000,
    maxRetries: 2,
  });
} catch (error) {
  console.error('Failed to initialize OpenAI:', error);
}

function manageConversationHistory(history: ChatMessage[] = [], newUserMessage: string, newAssistantMessage?: string): ChatMessage[] {
  let updatedHistory = [...history];
  updatedHistory.push({ role: 'user', content: newUserMessage });
  
  if (newAssistantMessage) {
    updatedHistory.push({ role: 'assistant', content: newAssistantMessage });
  }
  
  const maxLength = 12;
  if (updatedHistory.length > maxLength) {
    updatedHistory = updatedHistory.slice(updatedHistory.length - maxLength);
  }
  
  return updatedHistory;
}

function isVagueProductRequest(query: string): boolean {
  const lowerQuery = query.toLowerCase();
  const vaguePatterns = [
    /^show me products?$/,
    /^what products? do you have$/,
    /^(do you )?have any products?$/,
    /^show me what you have$/,
    /^what do you sell$/,
    /^products$/,
  ];
  
  return vaguePatterns.some(pattern => pattern.test(lowerQuery.trim()));
}

function extractProductKeywords(query: string): string[] {
  const lowerQuery = query.toLowerCase();
  const fillerWords = [
    'is', 'there', 'any', 'do', 'you', 'have', 'show', 'me', 'some', 'find',
    'looking', 'for', 'need', 'want', 'what', 'where', 'when', 'how', 'why',
    'can', 'could', 'would', 'should', 'the', 'a', 'an'
  ];
  
  const words = lowerQuery.split(/\s+/)
    .filter(word => word.length > 2 && !fillerWords.includes(word))
    .filter((word, index, self) => self.indexOf(word) === index);
  
  return words;
}

async function findMatchingProducts(query: string): Promise<Product[]> {
  const productKeywords = extractProductKeywords(query);
  
  if (productKeywords.length === 0) {
    return [];
  }
  
  try {
    // Use WordPress API to search for products
    const searchTerm = productKeywords.join(' ');
    const products = await wordpressAPI.searchProducts(searchTerm);
    return products.slice(0, 6); // Limit to 6 products
  } catch (error) {
    console.error('Error searching products:', error);
    return [];
  }
}

async function generateQuickResponse(query: string): Promise<string | null> {
  const lowerQuery = query.toLowerCase().trim();
  
  if (/^(hi|hello|hey|greetings|good (morning|afternoon|evening))/.test(lowerQuery)) {
    return `Hello! Welcome to ${config.storeName}. How can I assist you today?`;
  }
  
  if (/^(thanks|thank you|appreciate it|cheers)/.test(lowerQuery)) {
    return "You're welcome! Is there anything else I can help you with?";
  }
  
  if (/^(bye|goodbye|see you|farewell)/.test(lowerQuery)) {
    return "Goodbye! Feel free to come back if you need any more assistance.";
  }
  
  return null;
}

async function handleGeneralQuestion(query: string, history: ChatMessage[] = []): Promise<string> {
  if (!openai) {
    return config.fallbackResponses[Math.floor(Math.random() * config.fallbackResponses.length)];
  }

  try {
    const recentHistory = history.slice(-12);
    
    const prompt = `You are a helpful shopping assistant for store named Plugin. 
    The user has asked: "${query}". 
    -Plugin is a store that only sells card printers, projectors, customer services and electronics if user about products apart of these, politely decline to answer.
    -Please provide a helpful response to this general question. 
    -Keep your response concise and friendly, and focus on being helpful to the shopper.
    -If you don't know the answer, suggest they rephrase or ask for more details.
    -If query is not about greeting, you, store, products, or shopping, politely decline to answer.
    `;

    const completion = await Promise.race([
      openai.chat.completions.create({
        model: config.generalAiModel,
        messages: [
          { role: "system", content: "You are a helpful shopping assistant." },
          ...recentHistory,
          { role: "user", content: prompt }
        ],
        max_tokens: 200,
        temperature: 0.7,
      }),
      new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('OpenAI API timeout')), 25000)
      )
    ]);

    return completion.choices[0]?.message?.content?.trim() ||
      "I'm not sure how to answer that. Could you rephrase your question?";
      
  } catch (error: any) {
    console.error("AI General Question Error:", error.message);
    return config.fallbackResponses[Math.floor(Math.random() * config.fallbackResponses.length)];
  }
}

export async function POST(req: NextRequest): Promise<NextResponse<AssistantResponse>> {
  let session: ChatSession | undefined;

  try {
    const body = await req.json();
    const { query, history = [], lastShownProducts, sessionId } = requestSchema.parse(body);

    // Get or create session
    session = getOrCreateSession(sessionId ?? undefined);
    
    if (session.timeout) clearTimeout(session.timeout);
    session.timeout = setTimeout(() => {
      sessions.delete(session!.id);
    }, SESSION_TIMEOUT);
    session.updatedAt = Date.now();
    
    const currentHistory = history.length > 0 ? 
      manageConversationHistory(history, query) : 
      manageConversationHistory(session.history, query);

    console.log('User query:', query);

    // Try quick response for common queries
    const quickResponse = await generateQuickResponse(query);
    if (quickResponse) {
      session.history = manageConversationHistory(currentHistory, quickResponse);
      return NextResponse.json({
        reply: quickResponse,
        history: session.history,
        phase: 'general',
        sessionId: session.id
      });
    }

    // Handle vague product requests
    if (isVagueProductRequest(query)) {
      const randomQuestion = config.vagueProductQuestions[
        Math.floor(Math.random() * config.vagueProductQuestions.length)
      ];

      session.history = manageConversationHistory(currentHistory, randomQuestion);
      return NextResponse.json({
        reply: randomQuestion,
        history: session.history,
        phase: 'recommendation',
        sessionId: session.id
      });
    }

    // Check if it's a general question first
    const productKeywords = extractProductKeywords(query);
    if (productKeywords.length === 0) {
      const aiResponse = await handleGeneralQuestion(query, currentHistory);
      session.history = manageConversationHistory(currentHistory, aiResponse);
      return NextResponse.json({
        reply: aiResponse,
        history: session.history,
        phase: 'general',
        sessionId: session.id
      });
    }

    // Handle product search
    const matchingProducts = await findMatchingProducts(query);

    if (matchingProducts.length === 0) {
      const reply = `We don't have "${productKeywords.join(' ')}" in stock right now. Is there something else I can help you find?`;
      session.history = manageConversationHistory(currentHistory, reply);
      return NextResponse.json({
        reply,
        history: session.history,
        phase: 'recommendation',
        sessionId: session.id
      });
    }

    // Display products
    let reply = `Here are some products you might be interested in:\n\n`;

    const productHTML = matchingProducts.map(product => `
<div style="background: #fff; padding: 16px; border-radius: 12px; margin-bottom: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); border: 1px solid #eee;">
  ${product.image_url ? `
    <img src="${product.image_url}" loading="lazy" 
         style="width: 100%; height: 180px; object-fit: contain; border-radius: 8px; margin-bottom: 12px;"/>
  ` : ''}
  <h3 style="color: #2d3748; font-size: 18px; margin-top: 0; margin-bottom: 8px;">${product.title}</h3>
  <p style="color: #666; font-size: 14px; margin-bottom: 12px;">
    ${product.description ? product.description.substring(0, 100) + (product.description.length > 100 ? '...' : '') : ''}
  </p>
  <p style="font-size: 20px; color: #2b6cb0; font-weight: 600; margin: 12px 0;">$${product.price}</p>
  <div style="display: flex; gap: 8px; flex-wrap: wrap;">
    <a href="${config.baseUrl}/product/${product.slug}" 
       target="_blank"
       style="background: #f8fafc; color: #2563EB; padding: 8px 12px; border-radius: 6px; 
              text-decoration: none; border: 1px solid #e2e8f0; font-size: 14px;">
      View Details
    </a>
    <a href="${config.baseUrl}/checkout/?add-to-cart=${product._id}" 
       target="_blank"
       style="background: #2563EB; color: #fff; padding: 8px 12px; border-radius: 6px; 
              text-decoration: none; font-size: 14px;">
      Buy Now
    </a>
    <a href="${config.baseUrl}/shop/?add-to-cart=${product._id}" 
       target="_blank"
       style="background: #059669; color: #fff; padding: 8px 12px; border-radius: 6px; 
              text-decoration: none; font-size: 14px;">
      Add to Cart
    </a>
  </div>
</div>
`).join('');

    reply += productHTML;
    reply += `\n\nNeed help choosing or have questions about any of these? Just ask!`;

    session.history = manageConversationHistory(currentHistory, reply);
    return NextResponse.json({
      reply,
      history: session.history,
      phase: 'recommendation',
      lastShownProducts: matchingProducts,
      sessionId: session.id
    });

  } catch (err: any) {
    console.error("Customer Assistant Error:", err);
    const randomFallback = config.fallbackResponses[
      Math.floor(Math.random() * config.fallbackResponses.length)
    ];

    return NextResponse.json(
      {
        reply: randomFallback,
        error: err.message,
        phase: 'general',
        sessionId: session?.id
      },
      { status: 500 }
    );
  }
}
