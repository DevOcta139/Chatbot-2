"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Sparkles, Send, RotateCw, X, MessageCircle } from "lucide-react";
import DOMPurify from 'dompurify';
import { useChat } from "../app/context/ChatContext";
import { useRouter } from 'next/navigation';

// React Button Components
const ModeSelectionButtons = ({ onSelect }: { onSelect: (query: string) => void }) => (
  <div className="max-w-2xl mx-auto p-8 bg-white rounded-xl shadow-lg border border-gray-200">
    <h2 className="text-gray-800 text-center mb-8 text-2xl font-semibold">How can I help you today?</h2>
    
    <div className="grid gap-4 mb-6">
      <button 
        onClick={() => {
          console.log('Recommendation button clicked!');
          onSelect('recommendation');
        }}
        className="bg-gray-50 p-6 rounded-xl border border-gray-200 cursor-pointer w-full text-left transition-all hover:bg-gray-100 hover:shadow-md"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center text-xl text-white">🎯</div>
          <div className="flex-1">
            <h3 className="text-gray-800 text-lg font-semibold mb-1">Product Recommendations</h3>
            <p className="text-gray-600 text-sm">Get personalized suggestions based on your preferences</p>
          </div>
        </div>
      </button>

      <button 
        onClick={() => onSelect('filter')}
        className="bg-gray-50 p-6 rounded-xl border border-gray-200 cursor-pointer w-full text-left transition-all hover:bg-gray-100 hover:shadow-md"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center text-xl text-white">🔍</div>
          <div className="flex-1">
            <h3 className="text-gray-800 text-lg font-semibold mb-1">Smart Filter</h3>
            <p className="text-gray-600 text-sm">Filter products by price, category, and preferences</p>
          </div>
        </div>
      </button>

      <button 
        onClick={() => onSelect('comparison')}
        className="bg-gray-50 p-6 rounded-xl border border-gray-200 cursor-pointer w-full text-left transition-all hover:bg-gray-100 hover:shadow-md"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center text-xl text-white">⚖️</div>
          <div className="flex-1">
            <h3 className="text-gray-800 text-lg font-semibold mb-1">Product Comparison</h3>
            <p className="text-gray-600 text-sm">Compare products side-by-side with detailed analysis</p>
          </div>
        </div>
      </button>
    </div>
    
    <div className="bg-gray-50 p-6 rounded-lg text-center">
      <p className="text-gray-600 text-sm font-medium mb-1">Quick Start</p>
      <p className="text-gray-500 text-xs">Click any option above or type keywords like "recommend", "filter", "compare"</p>
    </div>
  </div>
);

const CategorySelectionButtons = ({ onSelect }: { onSelect: (query: string) => void }) => (
  <div className="max-w-2xl mx-auto p-8 bg-white rounded-xl shadow-lg">
    <h2 className="text-gray-800 text-center mb-6 text-2xl font-semibold">Product Recommendations</h2>
    
    <div className="bg-gray-50 p-6 rounded-lg mb-6 border border-gray-200">
      <h3 className="text-gray-800 text-lg text-center mb-4">What are you shopping for today?</h3>
      
      <div className="grid gap-3">
        <button 
          onClick={() => onSelect('clothing')}
          className="p-4 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-gray-50 hover:border-blue-300"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">👕</span>
            <div>
              <strong className="text-gray-800 text-sm">Clothing & Apparel</strong>
              <p className="text-gray-600 text-xs mt-1">Click to find shirts, apparel & clothing</p>
            </div>
          </div>
        </button>
        
        <button 
          onClick={() => onSelect('athletic')}
          className="p-4 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-gray-50 hover:border-blue-300"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">🏃</span>
            <div>
              <strong className="text-gray-800 text-sm">Athletic & Sportswear</strong>
              <p className="text-gray-600 text-xs mt-1">Click to find athletic & workout gear</p>
            </div>
          </div>
        </button>
        
        <button 
          onClick={() => onSelect('outerwear')}
          className="p-4 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-gray-50 hover:border-blue-300"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">🧥</span>
            <div>
              <strong className="text-gray-800 text-sm">Outerwear & Jackets</strong>
              <p className="text-gray-600 text-xs mt-1">Click to find jackets & hoodies</p>
            </div>
          </div>
        </button>

        <button 
          onClick={() => onSelect('pants')}
          className="p-4 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-gray-50 hover:border-blue-300"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">👖</span>
            <div>
              <strong className="text-gray-800 text-sm">Pants & Bottoms</strong>
              <p className="text-gray-600 text-xs mt-1">Click to find pants & bottoms</p>
            </div>
          </div>
        </button>
      </div>
    </div>
    
    <div className="bg-gray-50 p-5 rounded-lg text-center">
      <p className="text-gray-600 text-sm mb-1">How to continue</p>
      <p className="text-gray-500 text-xs">Click any category above or type what you're looking for</p>
    </div>
  </div>
);

const FilterMenuButtons = ({ onSelect }: { onSelect: (query: string) => void }) => (
  <div className="max-w-2xl mx-auto p-8 bg-white rounded-xl shadow-lg">
    <h2 className="text-gray-800 text-center mb-6 text-2xl font-semibold">Smart Filter</h2>
    
    <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
      <h3 className="text-gray-800 text-lg text-center mb-4">Filter products by your criteria</h3>
      
      <div className="mb-6">
        <h4 className="text-gray-800 mb-3 text-base">Price Range</h4>
        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={() => onSelect('under $30')}
            className="p-3 bg-white border border-gray-200 rounded-lg text-center cursor-pointer transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800 text-sm">Under $30</strong>
          </button>
          <button 
            onClick={() => onSelect('$30 to $60')}
            className="p-3 bg-white border border-gray-200 rounded-lg text-center cursor-pointer transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800 text-sm">$30 - $60</strong>
          </button>
          <button 
            onClick={() => onSelect('$60 to $100')}
            className="p-3 bg-white border border-gray-200 rounded-lg text-center cursor-pointer transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800 text-sm">$60 - $100</strong>
          </button>
          <button 
            onClick={() => onSelect('over $100')}
            className="p-3 bg-white border border-gray-200 rounded-lg text-center cursor-pointer transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800 text-sm">Over $100</strong>
          </button>
        </div>
      </div>
      
      <div>
        <h4 className="text-gray-800 mb-3 text-base">Categories</h4>
        <div className="grid gap-2">
          <button 
            onClick={() => onSelect('shirts')}
            className="p-3 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800">👕 Shirts & Tops</strong>
          </button>
          <button 
            onClick={() => onSelect('pants')}
            className="p-3 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800">👖 Pants & Bottoms</strong>
          </button>
          <button 
            onClick={() => onSelect('hoodies')}
            className="p-3 bg-white border border-gray-200 rounded-lg cursor-pointer w-full text-left transition-all hover:bg-blue-50 hover:border-blue-300"
          >
            <strong className="text-gray-800">🧥 Hoodies & Sweatshirts</strong>
          </button>
        </div>
      </div>
    </div>
    
    <div className="bg-gray-50 p-5 rounded-lg text-center mt-4">
      <p className="text-gray-600 text-sm mb-1">How to Filter</p>
      <p className="text-gray-500 text-xs">Click any button above or type: "hoodies under $50" • "pants $30-70" • "shirts over $20"</p>
    </div>
  </div>
);

const CustomerAssistant = () => {
  const { isOpen, toggleChat, messages, addMessage } = useChat();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Helper to send a programmatic query (used by assistant buttons)
  const sendQuery = useCallback(async (query: string) => {
    const userMessage = {
      id: Date.now().toString(),
      content: query,
      isUser: true,
      timestamp: new Date()
    };

    addMessage(userMessage);
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/customer-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          history: messages.filter(m => !m.isUser).map(m => ({
            role: "assistant",
            content: m.content
          }))
        }),
      });

      if (!res.ok) throw new Error("Network response was not ok");

      const data = await res.json();

      const aiMessage = {
        id: Date.now().toString(),
        content: data.reply,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(aiMessage);
    } catch (err) {
      setError("Failed to get response. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [messages, addMessage]);

  // Add global functions for button interactions
  useEffect(() => {
    (window as any).addToCartAndCheckout = (productId: number) => {
      console.log('Buy Now clicked for product ID:', productId);
      // Direct redirect to add-to-cart URL - this bypasses CORS issues
      window.location.href = `http://plugin.ijkstaging.com/shop/?add-to-cart=${productId}`;
    };

    (window as any).selectMode = (mode: string) => {
      console.log('Mode selected:', mode);
      sendQuery(mode);
    };

    (window as any).selectCategory = (category: string) => {
      console.log('Category selected:', category);
      sendQuery(category);
    };

    (window as any).selectPriceRange = (priceRange: string) => {
      console.log('Price range selected:', priceRange);
      const mapping: Record<string, string> = {
        'under-30': 'under $30',
        '30-60': '$30 to $60',
        '60-100': '$60 to $100',
        'over-100': 'over $100'
      };
      sendQuery(mapping[priceRange] || priceRange);
    };
    
    console.log('Global functions attached to window');
    
    return () => {
      delete (window as any).addToCartAndCheckout;
      delete (window as any).selectMode;
      delete (window as any).selectCategory;
      delete (window as any).selectPriceRange;
    };
  }, [sendQuery]);

  // Add custom event listener for button clicks
  useEffect(() => {
    const handleButtonClick = (event: CustomEvent) => {
      console.log('Custom event received:', event.detail);
      const { action, value } = event.detail;
      
      if (action === 'select-mode') {
        console.log('Sending mode query:', value);
        sendQuery(value);
      } else if (action === 'select-category') {
        console.log('Sending category query:', value);
        sendQuery(value);
      } else if (action === 'select-price') {
        const mapping: Record<string, string> = {
          'under-30': 'under $30',
          '30-60': '$30 to $60',
          '60-100': '$60 to $100',
          'over-100': 'over $100'
        };
        const mappedValue = mapping[value] || value;
        console.log('Sending price query:', mappedValue);
        sendQuery(mappedValue);
      }
    };

    document.addEventListener('assistantButtonClick', handleButtonClick as EventListener);
    
    return () => {
      document.removeEventListener('assistantButtonClick', handleButtonClick as EventListener);
    };
  }, [sendQuery]);

  // Add starting message when the chat is opened
useEffect(() => {
  // Check if the chat is open and there are no messages yet
  if (isOpen && messages.length === 0) {
    // Only add if there isn't already a welcome message
    const hasWelcomeMessage = messages.some(msg => 
      msg.content.includes("Hello! How can I assist you today?") && !msg.isUser
    );
    
    if (!hasWelcomeMessage) {
      addMessage({
        id: Date.now().toString(),
        content: "Hello! How can I assist you today?",
        isUser: false,
        timestamp: new Date(),
      });
    }
  }
}, [isOpen, messages, addMessage]);


  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const renderMessageContent = (content: string) => {
    console.log('Rendering message content:', content.substring(0, 100) + '...');
    
    // Check if this is a mode selection menu
    if (content.includes('How can I help you today?')) {
      console.log('Detected mode selection menu - rendering React buttons');
      return <ModeSelectionButtons onSelect={sendQuery} />;
    }
    
    // Check if this is a recommendation category selection
    if (content.includes('What are you shopping for today?')) {
      console.log('Detected category selection - rendering React buttons');
      return <CategorySelectionButtons onSelect={sendQuery} />;
    }
    
    // Check if this is a filter menu
    if (content.includes('Filter products by your criteria')) {
      console.log('Detected filter menu - rendering React buttons');
      return <FilterMenuButtons onSelect={sendQuery} />;
    }
    
    console.log('Rendering as HTML content');
    const sanitized = DOMPurify.sanitize(content, {
      ADD_TAGS: ['img', 'button'],
      ADD_ATTR: ['style', 'src', 'alt', 'data-action', 'data-value', 'onclick', 'onmouseover', 'onmouseout']
    });
    return <div dangerouslySetInnerHTML={{ __html: sanitized }} />;
  };

  const handleSubmit = async () => {
    if (!input.trim()) {
      setError("Please enter a message");
      return;
    }

    const userMessage = {
      id: Date.now().toString(),
      content: input,
      isUser: true,
      timestamp: new Date()
    };

    addMessage(userMessage);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/customer-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: input,
          history: messages.filter(m => !m.isUser).map(m => ({
            role: "assistant",
            content: m.content
          }))
        }),
      });

      if (!res.ok) throw new Error("Network response was not ok");

      const data = await res.json();

      // Handle addToCart from backend (confirmation flow)
      if (data.addToCart) {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        if (!cart.some((item: any) => item.id === data.addToCart.id)) {
          cart.push(data.addToCart);
          localStorage.setItem('cart', JSON.stringify(cart));
          addMessage({
            id: Date.now().toString(),
            content: `<span style="color:green;">Added <b>${data.addToCart.title}</b> to your cart!</span>`,
            isUser: false,
            timestamp: new Date()
          });
        } else {
          addMessage({
            id: Date.now().toString(),
            content: `<span style="color:orange;">${data.addToCart.title} is already in your cart.</span>`,
            isUser: false,
            timestamp: new Date()
          });
        }
        return;
      }

      if (data.redirect) {
        const aiMessage = {
          id: Date.now().toString(),
          content: data.reply,
          isUser: false,
          timestamp: new Date()
        };
        addMessage(aiMessage);

        // Store messages in sessionStorage before redirecting
        sessionStorage.setItem('chatMessages', JSON.stringify([
          ...messages,
          userMessage,
          aiMessage
        ]));
        sessionStorage.setItem('chatOpen', 'true');

        setTimeout(() => {
          window.location.href = data.redirect;
        }, 1500);
        return;
      }

      const aiMessage = {
        id: Date.now().toString(),
        content: data.reply,
        isUser: false,
        timestamp: new Date()
      };
      addMessage(aiMessage);

    } catch (err) {
      setError("Failed to get response. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  

  useEffect(() => {
    const savedMessages = sessionStorage.getItem('chatMessages');
    if (savedMessages) {
      JSON.parse(savedMessages).forEach((msg: any) => addMessage(msg));
      sessionStorage.removeItem('chatMessages');
    }
  }, []);

  // Intercept clicks on product card links
  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      console.log('Click detected on:', target.tagName, target);
      
      if (target.tagName === 'A' && target.closest('.assistant-product-link')) {
        e.preventDefault();
        const href = (target as HTMLAnchorElement).getAttribute('href');
        if (href) {
          // Persist chat state
          sessionStorage.setItem('chatMessages', JSON.stringify(messages));
          sessionStorage.setItem('chatOpen', 'true');
          router.push(href);
        }
      }

      // Handle assistant-rendered buttons via data attributes or inline onclick
      const actionEl = (target as HTMLElement).closest('[data-action]') as HTMLElement | null;
      const button = target.closest('button');
      
      console.log('Button detection:', { actionEl, button, target: target.tagName });
      
      if (actionEl || button) {
        const el = (actionEl || (button as HTMLElement)) as HTMLElement;
        const action = el.getAttribute('data-action');
        const value = el.getAttribute('data-value') || '';
        
        console.log('Button clicked:', { action, value, element: el });
        
        if (action) {
          e.preventDefault();
          if (action === 'select-mode') {
            console.log('Sending mode query:', value);
            sendQuery(value);
            return;
          }
          if (action === 'select-category') {
            console.log('Sending category query:', value);
            sendQuery(value);
            return;
          }
          if (action === 'select-price') {
            const mapping: Record<string, string> = {
              'under-30': 'under $30',
              '30-60': '$30 to $60',
              '60-100': '$60 to $100',
              'over-100': 'over $100'
            };
            const mappedValue = mapping[value] || value;
            console.log('Sending price query:', mappedValue);
            sendQuery(mappedValue);
            return;
          }
          if (action === 'go-menu') {
            sendQuery('menu');
            return;
          }
          if (action === 'see-more') {
            sendQuery('more');
            return;
          }
        }
        const onclickAttr = el.getAttribute('onclick') || '';
        if (onclickAttr) {
          e.preventDefault();
          // Map known onclick handlers to queries
          // selectMode('recommendation'|'filter'|'comparison')
          const modeMatch = onclickAttr.match(/selectMode\(['"](recommendation|filter|comparison)['"]\)/i);
          if (modeMatch) {
            const mode = modeMatch[1];
            sendQuery(mode);
            return;
          }

          // selectCategory('clothing'|'athletic'|'outerwear'|'pants')
          const categoryMatch = onclickAttr.match(/selectCategory\(['"]([a-z-]+)['"]\)/i);
          if (categoryMatch) {
            sendQuery(categoryMatch[1]);
            return;
          }

          // selectPriceRange('under-30'|'30-60'|'60-100'|'over-100')
          const priceMatch = onclickAttr.match(/selectPriceRange\(['"]([a-z0-9-]+)['"]\)/i);
          if (priceMatch) {
            const key = priceMatch[1];
            const mapping: Record<string, string> = {
              'under-30': 'under $30',
              '30-60': '$30 to $60',
              '60-100': '$60 to $100',
              'over-100': 'over $100'
            };
            sendQuery(mapping[key] || key);
            return;
          }

          // selectFilterCategory('shirts'|'pants'|'hoodies'|'jackets')
          const filterCatMatch = onclickAttr.match(/selectFilterCategory\(['"]([a-z-]+)['"]\)/i);
          if (filterCatMatch) {
            sendQuery(filterCatMatch[1]);
            return;
          }

          // goToMenu()
          if (/goToMenu\(\)/i.test(onclickAttr)) {
            sendQuery('menu');
            return;
          }

          // seeMoreRecommendations()
          if (/seeMoreRecommendations\(\)/i.test(onclickAttr)) {
            sendQuery('more');
            return;
          }
        }
      }
    };
    const chatArea = document.getElementById('assistant-chat-area');
    if (chatArea) {
      chatArea.addEventListener('click', handleLinkClick);
    }
    return () => {
      if (chatArea) {
        chatArea.removeEventListener('click', handleLinkClick);
      }
    };
  }, [messages, router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-8 right-8 z-50">
        <button
          onClick={toggleChat}
          className="bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition transform hover:scale-110"
          aria-label="Open chat"
        >
          <MessageCircle size={28} />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-full max-w-[calc(100%-2rem)] sm:max-w-md md:max-w-lg lg:max-w-xl xl:max-w-2xl">
  <div className="w-full h-[calc(100vh-8rem)] sm:h-[600px] bg-gradient-to-t from-white via-blue-50 to-blue-100 shadow-xl rounded-2xl overflow-hidden border border-gray-300 flex flex-col transition-all duration-300 ease-in-out transform hover:scale-105">
    {/* Chat header */}
    <div className="bg-blue-600 text-white p-4 flex items-center justify-between rounded-t-xl transition-all duration-300 ease-in-out hover:bg-blue-700">
      <div className="flex items-center gap-2 sm:gap-3">
        <Sparkles className="text-yellow-300 w-6 h-6 sm:w-7 sm:h-7" />
        <h2 className="text-lg sm:text-xl font-semibold">Shopping Assistant</h2>
      </div>
      <button
        onClick={toggleChat}
        className="text-white hover:text-gray-200 transition"
        aria-label="Close chat"
      >
        <X className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>
    </div>

    {/* Messages area */}
    <div id="assistant-chat-area" className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[85%] rounded-xl p-3 sm:p-4 text-sm sm:text-base transition-all duration-300 ease-in-out ${message.isUser
              ? 'bg-blue-600 text-white rounded-br-none shadow-lg'
              : 'bg-gray-100 text-gray-800 rounded-bl-none shadow-md'}`}
          >
            {!message.isUser ? (
              renderMessageContent(message.content.replace(/\u003ca /g, '\u003ca class="assistant-product-link" '))
            ) : (
              <p>{message.content}</p>
            )}
            <p className="text-xs opacity-70 mt-1 sm:mt-2">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        </div>
      ))}
      {loading && (
        <div className="flex justify-start">
          <div className="bg-gray-100 text-gray-800 rounded-xl rounded-bl-none p-2 sm:p-3 max-w-[85%]">
            <div className="flex items-center gap-2 sm:gap-3">
              <RotateCw className="animate-spin w-5 h-5 sm:w-[22px] sm:h-[22px]" />
              <span className="text-sm sm:text-base">Thinking...</span>
            </div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>

    {/* Input area */}
    <div className="border-t border-gray-300 p-4 bg-white shadow-inner rounded-b-xl">
      {error && (
        <div className="mb-2 sm:mb-3 p-3 bg-red-100 text-red-700 rounded-lg text-sm sm:text-base shadow-md">
          {error}
        </div>
      )}
      <div className="flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base transition-all duration-300"
          disabled={loading}
        />
        <button
          onClick={handleSubmit}
          disabled={loading || !input.trim()}
          className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition disabled:opacity-50"
        >
          <Send className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>
    </div>
  </div>
</div>

  );
};

export default CustomerAssistant;
