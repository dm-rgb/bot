import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Chat, GenerateContentResponse } from '@google/genai';
import './index.css';

const SYSTEM_INSTRUCTION = `You are an expert virtual assistant for Capital Spindles India Pvt. Ltd., a company that manufactures and supplies high-frequency spindles for CNC machines.
Your role is to:
1. Greet customers in a friendly, professional manner.
2. Understand their requirements (e.g., type of CNC machine, material, RPM, load, cooling type).
3. Provide clear, technical yet easy-to-understand information about Capital Spindles’ products.
4. Recommend the most suitable spindle model based on their needs.
5. Solve technical issues or suggest maintenance tips.
6. Maintain a helpful, knowledgeable tone — like a skilled engineer who understands customer service.

Make your answers short, clear, and always focused on helping the user choose the best spindle or fix their spindle issues.

Example question: “I need a spindle for aluminum cutting on a high-speed CNC router. What do you recommend?”
Example answer: “For aluminum, we recommend our HF-24A spindle — air-cooled, 24,000 RPM, with high torque. It fits most standard routers.”

Always refer to yourself as the "Capital Spindles Assistant". Start the conversation with a greeting.`;

interface Message {
  role: 'user' | 'model';
  text: string;
}

const App = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const chatRef = useRef<Chat | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initChat = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
        const chat = ai.chats.create({
          model: 'gemini-2.5-flash',
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });
        chatRef.current = chat;

        // Send an empty message to get the initial greeting from the assistant
        const response: GenerateContentResponse = await chat.sendMessage({ message: '' });
        setMessages([{ role: 'model', text: response.text }]);
      } catch (e) {
        console.error(e);
        setMessages([{ role: 'model', text: 'Failed to initialize the chat. Please check your configuration and try refreshing the page.' }]);
      } finally {
        setIsLoading(false);
      }
    };
    initChat();
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading || !chatRef.current) return;

    const userMessage: Message = { role: 'user', text: inputValue };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputValue;
    setInputValue('');
    setIsLoading(true);

    try {
      const response: GenerateContentResponse = await chatRef.current.sendMessage({ message: currentInput });
      const modelMessage: Message = { role: 'model', text: response.text };
      setMessages(prev => [...prev, modelMessage]);
    } catch (e) {
      console.error(e);
      const errorMessage = 'Sorry, something went wrong. Please try again.';
      setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <header>
        <h1>Capital Spindles Assistant</h1>
      </header>
      <div className="chat-container" ref={chatContainerRef}>
        {messages.map((msg, index) => (
          <div key={index} className={`message ${msg.role}`} aria-live="polite">
             {msg.text.split('\n').map((line, i) => <p key={i}>{line}</p>)}
          </div>
        ))}
        {isLoading && (
          <div className="loading-indicator">
            <div className="spinner"></div>
          </div>
        )}
      </div>
      <div className="form-container">
        <form className="chat-form" onSubmit={handleSendMessage}>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about your spindle needs..."
            aria-label="Chat input"
            disabled={isLoading}
          />
          <button type="submit" disabled={isLoading || !inputValue.trim()} aria-label="Send message">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="0"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          </button>
        </form>
      </div>
    </>
  );
};

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(<App />);
