/**
 * NEWTON AI Chat Panel
 * Intelligent chat interface for deal queries
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Send,
  X,
  Minimize2,
  Maximize2,
  Bot,
  User,
  Sparkles,
  Loader2,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  FileText,
  DollarSign,
  Users,
  Clock,
  Zap,
  RefreshCw,
  Copy,
  ThumbsUp,
  ThumbsDown,
  MoreHorizontal,
} from 'lucide-react';
import { processQuery, QueryResult } from '@/lib/newton/newtonQueryEngine';
import { useDiscrepancyStore } from '@/stores/discrepancyStore';
import ReactMarkdown from 'react-markdown';

// Message types
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  result?: QueryResult;
  isLoading?: boolean;
}

// Quick action suggestions
const quickActions = [
  { label: "What's blocking closing?", icon: AlertTriangle },
  { label: "Show all discrepancies", icon: FileText },
  { label: "Payment status", icon: DollarSign },
  { label: "KYC status", icon: Users },
];

// Chat Panel Component
interface NewtonChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize?: () => void;
  isMinimized?: boolean;
}

export const NewtonChatPanel: React.FC<NewtonChatPanelProps> = ({
  isOpen,
  onClose,
  onMinimize,
  isMinimized = false,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hi! I'm **NEWTON**, your AI deal intelligence assistant. I can help you understand deal status, find discrepancies, and answer questions about your data.\n\nTry asking me something like \"What's blocking closing?\" or \"Show me all bank inconsistencies.\"",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { runFullScan, isScanning } = useDiscrepancyStore();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, isMinimized]);

  // Handle sending a message
  const handleSend = useCallback(async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || isProcessing) return;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    const loadingMessage: Message = {
      id: `loading_${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isLoading: true,
    };

    setMessages(prev => [...prev, userMessage, loadingMessage]);
    setInput('');
    setIsProcessing(true);

    // Simulate processing delay for better UX
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

    // Process the query
    const result = processQuery(messageText);

    const assistantMessage: Message = {
      id: `assistant_${Date.now()}`,
      role: 'assistant',
      content: result.response,
      timestamp: new Date(),
      result,
    };

    setMessages(prev => [
      ...prev.filter(m => !m.isLoading),
      assistantMessage,
    ]);
    setIsProcessing(false);
  }, [input, isProcessing]);

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle quick action click
  const handleQuickAction = (action: string) => {
    handleSend(action);
  };

  // Handle follow-up question click
  const handleFollowUp = (question: string) => {
    handleSend(question);
  };

  // Handle scan trigger
  const handleRunScan = async () => {
    await runFullScan();
    handleSend("Show me all discrepancies");
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ 
          opacity: 1, 
          y: 0, 
          scale: 1,
          height: isMinimized ? 'auto' : '600px',
        }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className={`
          fixed bottom-4 right-4 w-[420px] bg-zinc-900 rounded-2xl border border-zinc-800
          shadow-2xl shadow-black/50 flex flex-col overflow-hidden z-50
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-gradient-to-r from-blue-500/10 to-purple-500/10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-zinc-900" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100 flex items-center gap-1.5">
                NEWTON
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              </h3>
              <p className="text-xs text-zinc-500">AI Deal Intelligence</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            {onMinimize && (
              <button
                onClick={onMinimize}
                className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  onFollowUp={handleFollowUp}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions (show only at start) */}
            {messages.length <= 2 && (
              <div className="px-4 pb-2">
                <div className="text-xs text-zinc-500 mb-2">Quick actions</div>
                <div className="flex flex-wrap gap-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => handleQuickAction(action.label)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors"
                    >
                      <action.icon className="w-3.5 h-3.5" />
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Scan Button */}
            <div className="px-4 pb-2">
              <button
                onClick={handleRunScan}
                disabled={isScanning}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-sm transition-colors disabled:opacity-50"
              >
                {isScanning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4" />
                )}
                {isScanning ? 'Scanning...' : 'Run Document Scan'}
              </button>
            </div>

            {/* Input */}
            <div className="p-4 border-t border-zinc-800">
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask NEWTON anything..."
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isProcessing}
                  className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
                >
                  {isProcessing ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between mt-2 text-xs text-zinc-600">
                <span>Press Enter to send</span>
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Powered by NEWTON AI
                </span>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

// Message Bubble Component
interface MessageBubbleProps {
  message: Message;
  onFollowUp: (question: string) => void;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onFollowUp }) => {
  const [showFeedback, setShowFeedback] = useState(false);
  const isUser = message.role === 'user';

  if (message.isLoading) {
    return (
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-zinc-800">
          <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
          <span className="text-sm text-zinc-400">Thinking...</span>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
    >
      {/* Avatar */}
      <div className={`
        w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
        ${isUser 
          ? 'bg-zinc-700' 
          : 'bg-gradient-to-br from-blue-500 to-purple-600'
        }
      `}>
        {isUser ? (
          <User className="w-4 h-4 text-zinc-300" />
        ) : (
          <Bot className="w-4 h-4 text-white" />
        )}
      </div>

      {/* Content */}
      <div className={`flex-1 max-w-[85%] ${isUser ? 'text-right' : ''}`}>
        <div className={`
          inline-block px-4 py-3 rounded-2xl text-sm
          ${isUser 
            ? 'bg-blue-600 text-white rounded-tr-sm' 
            : 'bg-zinc-800 text-zinc-200 rounded-tl-sm'
          }
        `}>
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown
                components={{
                  h2: ({ children }) => (
                    <h2 className="text-base font-semibold text-zinc-100 mt-0 mb-2">{children}</h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-sm font-medium text-zinc-200 mt-3 mb-1">{children}</h3>
                  ),
                  p: ({ children }) => (
                    <p className="text-zinc-300 my-1">{children}</p>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-none pl-0 my-1 space-y-0.5">{children}</ul>
                  ),
                  li: ({ children }) => (
                    <li className="text-zinc-300">{children}</li>
                  ),
                  strong: ({ children }) => (
                    <strong className="font-semibold text-zinc-100">{children}</strong>
                  ),
                  em: ({ children }) => (
                    <em className="text-zinc-400 not-italic">{children}</em>
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Follow-up Questions */}
        {!isUser && message.result?.followUpQuestions && message.result.followUpQuestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.result.followUpQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => onFollowUp(q)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs transition-colors"
              >
                <ChevronRight className="w-3 h-3" />
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Feedback */}
        {!isUser && (
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-[10px] text-zinc-600">
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="p-1 rounded hover:bg-zinc-800 text-zinc-600 hover:text-zinc-400">
                <Copy className="w-3 h-3" />
              </button>
              <button className="p-1 rounded hover:bg-zinc-800 text-zinc-600 hover:text-emerald-400">
                <ThumbsUp className="w-3 h-3" />
              </button>
              <button className="p-1 rounded hover:bg-zinc-800 text-zinc-600 hover:text-red-400">
                <ThumbsDown className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// Floating Chat Button Component
export const NewtonChatButton: React.FC<{ onClick: () => void; hasUnread?: boolean }> = ({
  onClick,
  hasUnread = false,
}) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="fixed bottom-4 right-4 w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/25 flex items-center justify-center text-white z-40"
    >
      <Bot className="w-6 h-6" />
      {hasUnread && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
          <span className="text-[10px] font-bold">1</span>
        </div>
      )}
    </motion.button>
  );
};

export default NewtonChatPanel;
