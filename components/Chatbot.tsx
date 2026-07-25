
import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { startChat } from '../services/geminiService';
import { ChatMessage } from '../types';
import { LoadingSpinner, SendIcon, CloseIcon, ChatbotIcon } from './icons/Icons';
import { Chat } from '@google/genai';

interface ChatbotProps {
    isOpen: boolean;
    onClose: () => void;
}

const Chatbot: React.FC<ChatbotProps> = ({ isOpen, onClose }) => {
    const [chat, setChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const chatSession = startChat();
        setChat(chatSession);
        setMessages([
            { role: 'model', text: 'Ẹ kú àbọ̀! Welcome to OoduaVerse. I am YorubaGPT, your cultural and linguistic assistant. How can I assist you in your journey today?' }
        ]);
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !chat || isLoading) return;

        const userMessage: ChatMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setError(null);

        try {
            const stream = await chat.sendMessageStream({ message: input });
            let modelResponse = '';
            setMessages(prev => [...prev, { role: 'model', text: '' }]);

            for await (const chunk of stream) {
                modelResponse += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1].text = modelResponse;
                    return newMessages;
                });
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    if (!isOpen) return null;

    return (
        <div className="fixed bottom-24 right-6 w-full max-w-md h-[70vh] max-h-[600px] z-50 shadow-2xl rounded-lg bg-slate-900/80 backdrop-blur-xl border border-slate-700 flex flex-col animate-slide-up">
            <header className="flex items-center justify-between p-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                    <ChatbotIcon />
                    <h3 className="text-lg font-bold text-white">YorubaGPT Assistant</h3>
                </div>
                <button onClick={onClose} className="text-slate-400 hover:text-white">
                    <CloseIcon />
                </button>
            </header>

            <div className="flex-1 p-4 overflow-y-auto">
                <div className="flex flex-col gap-4">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>
                                <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                         <div className="flex justify-start">
                            <div className="max-w-[80%] p-3 rounded-lg bg-slate-800 text-slate-200">
                                <LoadingSpinner />
                            </div>
                        </div>
                    )}
                    {error && <p className="text-red-400 text-sm">Error: {error}</p>}
                </div>
                <div ref={messagesEndRef} />
            </div>

            <footer className="p-4 border-t border-slate-800">
                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask anything..."
                        className="flex-1 bg-slate-800 border border-slate-700 text-white rounded-md p-2 focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none transition"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="p-2 bg-yellow-400 text-slate-950 rounded-md font-semibold hover:bg-yellow-300 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                        aria-label="Send message"
                    >
                        <SendIcon />
                    </button>
                </form>
            </footer>
        </div>
    );
};

export default Chatbot;
