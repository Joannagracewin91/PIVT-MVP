/**
 * MessagesCover - Fully interactive messaging system
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Search, Send, Paperclip, Image, File, MoreVertical, 
  Check, CheckCheck, Phone, Video, Info, Plus, X,
  Smile, Mic, ArrowLeft, Star, Archive, Trash2, Pin
} from 'lucide-react';

interface Message {
  id: string;
  senderId: string;
  content: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
  type: 'text' | 'file' | 'image';
  fileName?: string;
  fileSize?: string;
}

interface Conversation {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  lastMessageTime: string;
  unread: number;
  online: boolean;
  role: string;
  messages: Message[];
  pinned?: boolean;
  starred?: boolean;
}

const initialConversations: Conversation[] = [
  {
    id: '1',
    name: 'Sarah Chen',
    avatar: 'SC',
    lastMessage: 'The waterfall calculations look correct now',
    lastMessageTime: '10:42 AM',
    unread: 2,
    online: true,
    role: 'Deal Lead',
    pinned: true,
    messages: [
      { id: '1', senderId: 'sarah', content: 'Hi, I reviewed the cap table', timestamp: '10:30 AM', status: 'read', type: 'text' },
      { id: '2', senderId: 'me', content: 'Great! Any issues found?', timestamp: '10:32 AM', status: 'read', type: 'text' },
      { id: '3', senderId: 'sarah', content: 'Found a small discrepancy in the Series B allocation', timestamp: '10:35 AM', status: 'read', type: 'text' },
      { id: '4', senderId: 'sarah', content: 'cap_table_v3.xlsx', timestamp: '10:36 AM', status: 'read', type: 'file', fileName: 'cap_table_v3.xlsx', fileSize: '245 KB' },
      { id: '5', senderId: 'me', content: 'Thanks! I\'ll take a look and update the waterfall', timestamp: '10:38 AM', status: 'read', type: 'text' },
      { id: '6', senderId: 'sarah', content: 'The waterfall calculations look correct now', timestamp: '10:42 AM', status: 'delivered', type: 'text' },
    ]
  },
  {
    id: '2',
    name: 'Michael Rodriguez',
    avatar: 'MR',
    lastMessage: 'Wire instructions have been submitted',
    lastMessageTime: '9:15 AM',
    unread: 0,
    online: false,
    role: 'CFO, TechCorp',
    messages: [
      { id: '1', senderId: 'michael', content: 'Good morning! Just wanted to confirm the closing timeline', timestamp: '8:45 AM', status: 'read', type: 'text' },
      { id: '2', senderId: 'me', content: 'We\'re on track for Friday. All documents are in review.', timestamp: '8:50 AM', status: 'read', type: 'text' },
      { id: '3', senderId: 'michael', content: 'Perfect. I\'ll submit our wire instructions today.', timestamp: '9:00 AM', status: 'read', type: 'text' },
      { id: '4', senderId: 'michael', content: 'Wire instructions have been submitted', timestamp: '9:15 AM', status: 'read', type: 'text' },
    ]
  },
  {
    id: '3',
    name: 'Legal Team',
    avatar: 'LT',
    lastMessage: 'SPA amendments are ready for review',
    lastMessageTime: 'Yesterday',
    unread: 1,
    online: true,
    role: 'External Counsel',
    messages: [
      { id: '1', senderId: 'legal', content: 'We\'ve completed the SPA review', timestamp: 'Yesterday 4:30 PM', status: 'read', type: 'text' },
      { id: '2', senderId: 'legal', content: 'SPA_amendments_v2.pdf', timestamp: 'Yesterday 4:31 PM', status: 'read', type: 'file', fileName: 'SPA_amendments_v2.pdf', fileSize: '1.2 MB' },
      { id: '3', senderId: 'legal', content: 'SPA amendments are ready for review', timestamp: 'Yesterday 4:32 PM', status: 'delivered', type: 'text' },
    ]
  },
  {
    id: '4',
    name: 'Apex Capital',
    avatar: 'AC',
    lastMessage: 'Looking forward to closing',
    lastMessageTime: 'Yesterday',
    unread: 0,
    online: false,
    role: 'Lead Investor',
    starred: true,
    messages: [
      { id: '1', senderId: 'apex', content: 'Thanks for the update on the deal progress', timestamp: 'Yesterday 2:00 PM', status: 'read', type: 'text' },
      { id: '2', senderId: 'me', content: 'Of course! Let me know if you need any additional information.', timestamp: 'Yesterday 2:15 PM', status: 'read', type: 'text' },
      { id: '3', senderId: 'apex', content: 'Looking forward to closing', timestamp: 'Yesterday 2:20 PM', status: 'read', type: 'text' },
    ]
  },
  {
    id: '5',
    name: 'Emily Watson',
    avatar: 'EW',
    lastMessage: 'KYC documents uploaded',
    lastMessageTime: 'Mon',
    unread: 0,
    online: false,
    role: 'Compliance Officer',
    messages: [
      { id: '1', senderId: 'emily', content: 'I\'ve uploaded the remaining KYC documents', timestamp: 'Mon 3:45 PM', status: 'read', type: 'text' },
      { id: '2', senderId: 'emily', content: 'KYC documents uploaded', timestamp: 'Mon 3:46 PM', status: 'read', type: 'text' },
    ]
  },
];

export const MessagesCover: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [showConversationMenu, setShowConversationMenu] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [selectedConversation?.messages]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const message: Message = {
      id: Date.now().toString(),
      senderId: 'me',
      content: newMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sent',
      type: 'text',
    };

    setConversations(prev => prev.map(conv => {
      if (conv.id === selectedConversation.id) {
        return {
          ...conv,
          messages: [...conv.messages, message],
          lastMessage: newMessage,
          lastMessageTime: 'Just now',
        };
      }
      return conv;
    }));

    setSelectedConversation(prev => prev ? {
      ...prev,
      messages: [...prev.messages, message],
    } : null);

    setNewMessage('');

    // Simulate message delivery
    setTimeout(() => {
      setConversations(prev => prev.map(conv => {
        if (conv.id === selectedConversation.id) {
          return {
            ...conv,
            messages: conv.messages.map(m => m.id === message.id ? { ...m, status: 'delivered' } : m),
          };
        }
        return conv;
      }));
    }, 1000);
  };

  const handlePinConversation = (convId: string) => {
    setConversations(prev => prev.map(conv => 
      conv.id === convId ? { ...conv, pinned: !conv.pinned } : conv
    ));
    setShowConversationMenu(null);
  };

  const handleStarConversation = (convId: string) => {
    setConversations(prev => prev.map(conv => 
      conv.id === convId ? { ...conv, starred: !conv.starred } : conv
    ));
    setShowConversationMenu(null);
  };

  const handleArchiveConversation = (convId: string) => {
    setConversations(prev => prev.filter(conv => conv.id !== convId));
    if (selectedConversation?.id === convId) {
      setSelectedConversation(null);
    }
    setShowConversationMenu(null);
  };

  const filteredConversations = conversations
    .filter(conv => conv.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return 0;
    });

  const totalUnread = conversations.reduce((sum, conv) => sum + conv.unread, 0);

  return (
    <div className="h-[calc(100vh-180px)] flex bg-white rounded-2xl shadow-sm overflow-hidden">
      {/* Conversations List */}
      <div className={`w-80 border-r border-black/5 flex flex-col ${selectedConversation ? 'hidden md:flex' : 'flex'}`}>
        {/* Header */}
        <div className="p-4 border-b border-black/5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-black">Messages</h2>
              {totalUnread > 0 && (
                <p className="text-xs text-black/50">{totalUnread} unread</p>
              )}
            </div>
            <button
              onClick={() => setShowNewChat(true)}
              className="w-8 h-8 rounded-lg bg-[#007AFF] flex items-center justify-center hover:bg-[#0066CC] transition-colors"
            >
              <Plus className="w-4 h-4 text-white" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-black/5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.map((conv) => (
            <div
              key={conv.id}
              className={`relative p-4 cursor-pointer transition-colors ${
                selectedConversation?.id === conv.id ? 'bg-[#007AFF]/10' : 'hover:bg-black/5'
              }`}
              onClick={() => {
                setSelectedConversation(conv);
                // Mark as read
                setConversations(prev => prev.map(c => 
                  c.id === conv.id ? { ...c, unread: 0 } : c
                ));
              }}
            >
              <div className="flex items-start gap-3">
                <div className="relative">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-medium ${
                    conv.online ? 'bg-gradient-to-br from-[#007AFF] to-[#00C853]' : 'bg-black/20'
                  }`}>
                    {conv.avatar}
                  </div>
                  {conv.online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#00C853] rounded-full border-2 border-white" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {conv.pinned && <Pin className="w-3 h-3 text-[#007AFF]" />}
                      {conv.starred && <Star className="w-3 h-3 text-[#FF9500] fill-[#FF9500]" />}
                      <span className="font-medium text-black truncate">{conv.name}</span>
                    </div>
                    <span className="text-xs text-black/40">{conv.lastMessageTime}</span>
                  </div>
                  <p className="text-xs text-black/50 mb-1">{conv.role}</p>
                  <p className={`text-sm truncate ${conv.unread > 0 ? 'text-black font-medium' : 'text-black/60'}`}>
                    {conv.lastMessage}
                  </p>
                </div>
                {conv.unread > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#007AFF] text-white text-xs flex items-center justify-center">
                    {conv.unread}
                  </span>
                )}
              </div>
              {/* Context Menu Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowConversationMenu(showConversationMenu === conv.id ? null : conv.id);
                }}
                className="absolute top-4 right-4 p-1 rounded hover:bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="w-4 h-4 text-black/40" />
              </button>
              {/* Context Menu */}
              <AnimatePresence>
                {showConversationMenu === conv.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute top-12 right-4 z-10 bg-white rounded-lg shadow-lg border border-black/5 py-1 min-w-[150px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => handlePinConversation(conv.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-black/70 hover:bg-black/5"
                    >
                      <Pin className="w-4 h-4" />
                      {conv.pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      onClick={() => handleStarConversation(conv.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-black/70 hover:bg-black/5"
                    >
                      <Star className="w-4 h-4" />
                      {conv.starred ? 'Unstar' : 'Star'}
                    </button>
                    <button
                      onClick={() => handleArchiveConversation(conv.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-black/70 hover:bg-black/5"
                    >
                      <Archive className="w-4 h-4" />
                      Archive
                    </button>
                    <button
                      onClick={() => handleArchiveConversation(conv.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#FF3B30] hover:bg-black/5"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      {selectedConversation ? (
        <div className="flex-1 flex flex-col">
          {/* Chat Header */}
          <div className="p-4 border-b border-black/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedConversation(null)}
                className="md:hidden p-2 -ml-2 rounded-lg hover:bg-black/5"
              >
                <ArrowLeft className="w-5 h-5 text-black/60" />
              </button>
              <div className="relative">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                  selectedConversation.online ? 'bg-gradient-to-br from-[#007AFF] to-[#00C853]' : 'bg-black/20'
                }`}>
                  {selectedConversation.avatar}
                </div>
                {selectedConversation.online && (
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#00C853] rounded-full border-2 border-white" />
                )}
              </div>
              <div>
                <h3 className="font-medium text-black">{selectedConversation.name}</h3>
                <p className="text-xs text-black/50">
                  {selectedConversation.online ? 'Online' : 'Offline'} • {selectedConversation.role}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                <Phone className="w-5 h-5 text-black/60" />
              </button>
              <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                <Video className="w-5 h-5 text-black/60" />
              </button>
              <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                <Info className="w-5 h-5 text-black/60" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {selectedConversation.messages.map((message, index) => {
              const isMe = message.senderId === 'me';
              const showAvatar = !isMe && (index === 0 || selectedConversation.messages[index - 1].senderId === 'me');

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  {!isMe && showAvatar && (
                    <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center text-xs font-medium mr-2">
                      {selectedConversation.avatar}
                    </div>
                  )}
                  {!isMe && !showAvatar && <div className="w-8 mr-2" />}
                  <div className={`max-w-[70%] ${isMe ? 'order-1' : ''}`}>
                    {message.type === 'file' ? (
                      <div className={`p-3 rounded-2xl ${isMe ? 'bg-[#007AFF] text-white' : 'bg-black/5'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isMe ? 'bg-white/20' : 'bg-black/10'}`}>
                            <File className={`w-5 h-5 ${isMe ? 'text-white' : 'text-black/60'}`} />
                          </div>
                          <div>
                            <p className={`text-sm font-medium ${isMe ? 'text-white' : 'text-black'}`}>{message.fileName}</p>
                            <p className={`text-xs ${isMe ? 'text-white/70' : 'text-black/50'}`}>{message.fileSize}</p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className={`px-4 py-2 rounded-2xl ${isMe ? 'bg-[#007AFF] text-white' : 'bg-black/5 text-black'}`}>
                        <p className="text-sm">{message.content}</p>
                      </div>
                    )}
                    <div className={`flex items-center gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <span className="text-xs text-black/40">{message.timestamp}</span>
                      {isMe && (
                        message.status === 'read' ? (
                          <CheckCheck className="w-3 h-3 text-[#007AFF]" />
                        ) : message.status === 'delivered' ? (
                          <CheckCheck className="w-3 h-3 text-black/40" />
                        ) : (
                          <Check className="w-3 h-3 text-black/40" />
                        )
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-black/5">
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                <Paperclip className="w-5 h-5 text-black/60" />
              </button>
              <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                <Image className="w-5 h-5 text-black/60" />
              </button>
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="w-full px-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                />
                <button className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Smile className="w-5 h-5 text-black/40" />
                </button>
              </div>
              {newMessage ? (
                <button
                  onClick={handleSendMessage}
                  className="p-2 rounded-lg bg-[#007AFF] hover:bg-[#0066CC] transition-colors"
                >
                  <Send className="w-5 h-5 text-white" />
                </button>
              ) : (
                <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                  <Mic className="w-5 h-5 text-black/60" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-black/[0.02]">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-black/5 flex items-center justify-center mx-auto mb-4">
              <Send className="w-8 h-8 text-black/20" />
            </div>
            <h3 className="text-lg font-medium text-black mb-1">Select a conversation</h3>
            <p className="text-sm text-black/50">Choose from your existing conversations or start a new one</p>
          </div>
        </div>
      )}

      {/* New Chat Modal */}
      <AnimatePresence>
        {showNewChat && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowNewChat(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-black">New Message</h3>
                <button
                  onClick={() => setShowNewChat(false)}
                  className="p-1 rounded-lg hover:bg-black/5"
                >
                  <X className="w-5 h-5 text-black/60" />
                </button>
              </div>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                <input
                  type="text"
                  placeholder="Search stakeholders..."
                  className="w-full pl-10 pr-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                />
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {['James Wilson', 'Innovation Ventures', 'David Park', 'First National Bank'].map((name, i) => (
                  <button
                    key={i}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-black/5 transition-colors text-left"
                    onClick={() => setShowNewChat(false)}
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center text-white font-medium">
                      {name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="font-medium text-black">{name}</p>
                      <p className="text-xs text-black/50">Stakeholder</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MessagesCover;
