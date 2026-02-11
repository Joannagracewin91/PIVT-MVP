import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckSquare,
  Mail,
  Zap,
  RefreshCw,
  Plus,
  Search,
  Filter,
  ChevronRight,
  Clock,
  User,
  Calendar,
  AlertCircle,
  CheckCircle,
  Send,
  Inbox,
  Star,
  Archive,
  Trash2,
  Reply,
  Forward,
  MoreHorizontal,
  ExternalLink,
  Settings,
  Link2,
  Activity,
  Database,
  Terminal,
  Play,
  Loader2,
  Check,
  X,
  FileText,
  Users,
  Target,
  Briefcase,
  DollarSign,
  Shield,
  Bell,
  MessageSquare,
} from 'lucide-react';
import { getMcpTools } from '@/lib/mcp';

interface AsanaTask {
  id: string;
  name: string;
  assignee: string;
  dueDate: string;
  project: string;
  status: 'not_started' | 'in_progress' | 'completed';
  priority: 'high' | 'medium' | 'low';
}

interface GmailMessage {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  snippet: string;
  date: string;
  isRead: boolean;
  isStarred: boolean;
  labels: string[];
}

interface MCPTool {
  name: string;
  description: string;
  category: string;
  input_schema?: any;
}

// Demo data
const demoAsanaTasks: AsanaTask[] = [
  {
    id: 'task-1',
    name: 'Complete KYC verification for Thornwood Holdings',
    assignee: 'Sarah Chen',
    dueDate: '2026-01-05',
    project: 'Project ATLAS',
    status: 'in_progress',
    priority: 'high',
  },
  {
    id: 'task-2',
    name: 'Review wire instructions for Apex Capital',
    assignee: 'Michael Rodriguez',
    dueDate: '2026-01-03',
    project: 'Project ATLAS',
    status: 'not_started',
    priority: 'high',
  },
  {
    id: 'task-3',
    name: 'Prepare closing documents',
    assignee: 'Jennifer Walsh',
    dueDate: '2026-01-10',
    project: 'Project ATLAS',
    status: 'in_progress',
    priority: 'medium',
  },
  {
    id: 'task-4',
    name: 'Schedule signing ceremony',
    assignee: 'David Kim',
    dueDate: '2026-01-15',
    project: 'Project ATLAS',
    status: 'not_started',
    priority: 'low',
  },
  {
    id: 'task-5',
    name: 'Verify escrow account setup',
    assignee: 'Sarah Chen',
    dueDate: '2026-01-02',
    project: 'Project ATLAS',
    status: 'completed',
    priority: 'high',
  },
];

const demoGmailMessages: GmailMessage[] = [
  {
    id: 'msg-1',
    threadId: 'thread-1',
    from: 'legal@kirkland.com',
    subject: 'RE: Project ATLAS - Closing Documents Ready',
    snippet: 'Please find attached the final closing documents for your review. All parties have signed...',
    date: '2026-01-01T14:30:00Z',
    isRead: false,
    isStarred: true,
    labels: ['INBOX', 'IMPORTANT'],
  },
  {
    id: 'msg-2',
    threadId: 'thread-2',
    from: 'compliance@firstrepublic.com',
    subject: 'Wire Verification Complete - Thornwood Holdings',
    snippet: 'We have successfully verified the wire instructions for Thornwood Holdings. The account...',
    date: '2026-01-01T12:15:00Z',
    isRead: false,
    isStarred: false,
    labels: ['INBOX'],
  },
  {
    id: 'msg-3',
    threadId: 'thread-3',
    from: 'sarah.chen@acme.com',
    subject: 'KYC Documents Submitted',
    snippet: 'I have uploaded all required KYC documents to the portal. Please let me know if you need...',
    date: '2026-01-01T10:00:00Z',
    isRead: true,
    isStarred: false,
    labels: ['INBOX'],
  },
  {
    id: 'msg-4',
    threadId: 'thread-4',
    from: 'notifications@pivt.com',
    subject: 'Payment Approved: $45.0M to First National Bank',
    snippet: 'A payment of $45,000,000 has been approved and is scheduled for processing...',
    date: '2025-12-31T16:45:00Z',
    isRead: true,
    isStarred: true,
    labels: ['INBOX', 'PIVT'],
  },
  {
    id: 'msg-5',
    threadId: 'thread-5',
    from: 'escrow@firstrepublic.com',
    subject: 'Escrow Account Statement - December 2025',
    snippet: 'Please find attached your monthly escrow account statement. Current balance: $14,300,000...',
    date: '2025-12-31T09:00:00Z',
    isRead: true,
    isStarred: false,
    labels: ['INBOX'],
  },
];

// Categorize MCP tools
const categorizeMcpTools = (tools: any[]): Record<string, MCPTool[]> => {
  const categories: Record<string, MCPTool[]> = {
    'Deal Management': [],
    'Stakeholders': [],
    'Payments': [],
    'Compliance': [],
    'Analytics': [],
  };

  tools.forEach((tool) => {
    const mcpTool: MCPTool = {
      name: tool.name,
      description: tool.description,
      category: 'Deal Management',
      input_schema: tool.input_schema,
    };

    if (tool.name.includes('stakeholder') || tool.name.includes('portal')) {
      mcpTool.category = 'Stakeholders';
      categories['Stakeholders'].push(mcpTool);
    } else if (tool.name.includes('payment') || tool.name.includes('wire') || tool.name.includes('funds')) {
      mcpTool.category = 'Payments';
      categories['Payments'].push(mcpTool);
    } else if (tool.name.includes('audit') || tool.name.includes('reconciliation') || tool.name.includes('blocker')) {
      mcpTool.category = 'Compliance';
      categories['Compliance'].push(mcpTool);
    } else if (tool.name.includes('analyze') || tool.name.includes('suggest') || tool.name.includes('explain')) {
      mcpTool.category = 'Analytics';
      categories['Analytics'].push(mcpTool);
    } else {
      categories['Deal Management'].push(mcpTool);
    }
  });

  return categories;
};

export default function MCPIntegrationsCover() {
  const [activeTab, setActiveTab] = useState<'asana' | 'gmail' | 'pivt' | 'zapier'>('asana');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTask, setSelectedTask] = useState<AsanaTask | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessage | null>(null);
  const [selectedTool, setSelectedTool] = useState<MCPTool | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<string | null>(null);
  const [mcpTools, setMcpTools] = useState<Record<string, MCPTool[]>>({});

  useEffect(() => {
    // Load MCP tools
    const tools = getMcpTools();
    setMcpTools(categorizeMcpTools(tools));
  }, []);

  const tabs = [
    { id: 'asana', label: 'Asana', icon: CheckSquare, count: demoAsanaTasks.filter(t => t.status !== 'completed').length },
    { id: 'gmail', label: 'Gmail', icon: Mail, count: demoGmailMessages.filter(m => !m.isRead).length },
    { id: 'pivt', label: 'PIVT MCP', icon: Terminal, count: Object.values(mcpTools).flat().length },
    { id: 'zapier', label: 'Zapier', icon: Zap, count: 0 },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/10 text-green-600';
      case 'in_progress': return 'bg-blue-500/10 text-blue-600';
      case 'not_started': return 'bg-gray-500/10 text-gray-600';
      default: return 'bg-gray-500/10 text-gray-600';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500/10 text-red-600';
      case 'medium': return 'bg-yellow-500/10 text-yellow-600';
      case 'low': return 'bg-green-500/10 text-green-600';
      default: return 'bg-gray-500/10 text-gray-600';
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const executeTool = async (tool: MCPTool) => {
    setIsExecuting(true);
    setExecutionResult(null);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Demo response based on tool
    let result = '';
    if (tool.name.includes('deal')) {
      result = JSON.stringify({
        deal: {
          id: 'deal-001',
          name: 'Project ATLAS',
          status: 'execution',
          value: '$142.5M',
          progress: '77%',
          stakeholders: 8,
          verified: 6,
        }
      }, null, 2);
    } else if (tool.name.includes('stakeholder')) {
      result = JSON.stringify({
        stakeholders: [
          { name: 'Sarah Chen', status: 'verified', ownership: '25.5%' },
          { name: 'Thornwood Holdings', status: 'pending_kyc', ownership: '20.0%' },
          { name: 'Acme Ventures', status: 'verified', ownership: '18.0%' },
        ]
      }, null, 2);
    } else if (tool.name.includes('payment') || tool.name.includes('wire')) {
      result = JSON.stringify({
        payments: [
          { recipient: 'Thornwood Holdings', amount: '$28.5M', status: 'pending' },
          { recipient: 'Acme Ventures', amount: '$24.0M', status: 'ready' },
        ],
        totalPending: '$52.5M'
      }, null, 2);
    } else {
      result = JSON.stringify({
        success: true,
        message: `Tool ${tool.name} executed successfully`,
        timestamp: new Date().toISOString()
      }, null, 2);
    }
    
    setExecutionResult(result);
    setIsExecuting(false);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Deal Management': return <Briefcase className="w-4 h-4" />;
      case 'Stakeholders': return <Users className="w-4 h-4" />;
      case 'Payments': return <DollarSign className="w-4 h-4" />;
      case 'Compliance': return <Shield className="w-4 h-4" />;
      case 'Analytics': return <Activity className="w-4 h-4" />;
      default: return <Database className="w-4 h-4" />;
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-6 border-b border-black/5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold text-black">MCP Integrations</h1>
            <p className="text-sm text-black/50 mt-1">Connect and manage external services</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-2 text-sm bg-black/5 hover:bg-black/10 rounded-lg transition-colors">
              <Settings className="w-4 h-4" />
              Configure
            </button>
            <button className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors">
              <Plus className="w-4 h-4" />
              Add Integration
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-black/5 p-1 rounded-lg w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-black shadow-sm'
                  : 'text-black/50 hover:text-black/70'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.count > 0 && (
                <span className={`px-1.5 py-0.5 text-xs rounded-full ${
                  activeTab === tab.id ? 'bg-blue-100 text-blue-600' : 'bg-black/10 text-black/50'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {/* Asana Tab */}
          {activeTab === 'asana' && (
            <motion.div
              key="asana"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="h-full flex"
            >
              {/* Task List */}
              <div className="flex-1 border-r border-black/5 overflow-auto">
                <div className="p-4 border-b border-black/5 sticky top-0 bg-white z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                      <input
                        type="text"
                        placeholder="Search tasks..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 bg-black/5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                    <button className="p-2 hover:bg-black/5 rounded-lg">
                      <Filter className="w-4 h-4 text-black/50" />
                    </button>
                    <button className="p-2 hover:bg-black/5 rounded-lg">
                      <RefreshCw className="w-4 h-4 text-black/50" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-black/5">
                  {demoAsanaTasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTask(task)}
                      className={`p-4 cursor-pointer hover:bg-black/[0.02] transition-colors ${
                        selectedTask?.id === task.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center mt-0.5 ${
                          task.status === 'completed' ? 'bg-green-500 border-green-500' : 'border-black/20'
                        }`}>
                          {task.status === 'completed' && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium ${task.status === 'completed' ? 'text-black/40 line-through' : 'text-black'}`}>
                            {task.name}
                          </p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-black/50">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {task.assignee}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(task.dueDate)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(task.status)}`}>
                              {task.status.replace('_', ' ')}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(task.priority)}`}>
                              {task.priority}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-black/20" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Task Detail */}
              {selectedTask && (
                <div className="w-96 p-6 overflow-auto">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">Task Details</h3>
                    <button
                      onClick={() => setSelectedTask(null)}
                      className="p-1 hover:bg-black/5 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-black/50 uppercase tracking-wide">Task Name</label>
                      <p className="mt-1 font-medium">{selectedTask.name}</p>
                    </div>
                    <div>
                      <label className="text-xs text-black/50 uppercase tracking-wide">Project</label>
                      <p className="mt-1">{selectedTask.project}</p>
                    </div>
                    <div>
                      <label className="text-xs text-black/50 uppercase tracking-wide">Assignee</label>
                      <p className="mt-1">{selectedTask.assignee}</p>
                    </div>
                    <div>
                      <label className="text-xs text-black/50 uppercase tracking-wide">Due Date</label>
                      <p className="mt-1">{formatDate(selectedTask.dueDate)}</p>
                    </div>
                    <div className="flex gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(selectedTask.status)}`}>
                        {selectedTask.status.replace('_', ' ')}
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(selectedTask.priority)}`}>
                        {selectedTask.priority} priority
                      </span>
                    </div>
                    <div className="pt-4 border-t border-black/5">
                      <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        <ExternalLink className="w-4 h-4" />
                        Open in Asana
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Gmail Tab */}
          {activeTab === 'gmail' && (
            <motion.div
              key="gmail"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="h-full flex"
            >
              {/* Message List */}
              <div className="flex-1 border-r border-black/5 overflow-auto">
                <div className="p-4 border-b border-black/5 sticky top-0 bg-white z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                      <input
                        type="text"
                        placeholder="Search emails..."
                        className="w-full pl-9 pr-4 py-2 bg-black/5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                    <button className="p-2 hover:bg-black/5 rounded-lg">
                      <RefreshCw className="w-4 h-4 text-black/50" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-black/5">
                  {demoGmailMessages.map((message) => (
                    <div
                      key={message.id}
                      onClick={() => setSelectedMessage(message)}
                      className={`p-4 cursor-pointer hover:bg-black/[0.02] transition-colors ${
                        selectedMessage?.id === message.id ? 'bg-blue-50' : ''
                      } ${!message.isRead ? 'bg-blue-50/50' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1"
                        >
                          <Star className={`w-4 h-4 ${message.isStarred ? 'fill-yellow-400 text-yellow-400' : 'text-black/20'}`} />
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className={`text-sm ${!message.isRead ? 'font-semibold' : 'font-medium'} text-black truncate`}>
                              {message.from}
                            </p>
                            <span className="text-xs text-black/40 whitespace-nowrap ml-2">
                              {formatTime(message.date)}
                            </span>
                          </div>
                          <p className={`text-sm ${!message.isRead ? 'font-semibold' : ''} text-black truncate mt-0.5`}>
                            {message.subject}
                          </p>
                          <p className="text-xs text-black/50 truncate mt-1">
                            {message.snippet}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Message Detail */}
              {selectedMessage && (
                <div className="w-[500px] flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-black/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button className="p-2 hover:bg-black/5 rounded-lg">
                        <Archive className="w-4 h-4 text-black/50" />
                      </button>
                      <button className="p-2 hover:bg-black/5 rounded-lg">
                        <Trash2 className="w-4 h-4 text-black/50" />
                      </button>
                      <button className="p-2 hover:bg-black/5 rounded-lg">
                        <Mail className="w-4 h-4 text-black/50" />
                      </button>
                    </div>
                    <button
                      onClick={() => setSelectedMessage(null)}
                      className="p-1 hover:bg-black/5 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-auto p-6">
                    <h2 className="text-xl font-semibold mb-4">{selectedMessage.subject}</h2>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-blue-600 font-medium">
                          {selectedMessage.from.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium">{selectedMessage.from}</p>
                        <p className="text-xs text-black/50">
                          {new Date(selectedMessage.date).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="prose prose-sm">
                      <p>{selectedMessage.snippet}</p>
                      <p className="text-black/50 mt-4">[Full message content would appear here]</p>
                    </div>
                  </div>
                  <div className="p-4 border-t border-black/5 flex gap-2">
                    <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      <Reply className="w-4 h-4" />
                      Reply
                    </button>
                    <button className="flex items-center justify-center gap-2 px-4 py-2 bg-black/5 rounded-lg hover:bg-black/10 transition-colors">
                      <Forward className="w-4 h-4" />
                      Forward
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* PIVT MCP Tab */}
          {activeTab === 'pivt' && (
            <motion.div
              key="pivt"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="h-full flex"
            >
              {/* Tool Categories */}
              <div className="flex-1 border-r border-black/5 overflow-auto">
                <div className="p-4 border-b border-black/5 sticky top-0 bg-white z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                      <input
                        type="text"
                        placeholder="Search MCP tools..."
                        className="w-full pl-9 pr-4 py-2 bg-black/5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-6">
                  {Object.entries(mcpTools).map(([category, tools]) => (
                    tools.length > 0 && (
                      <div key={category}>
                        <div className="flex items-center gap-2 mb-3">
                          {getCategoryIcon(category)}
                          <h3 className="font-semibold text-sm">{category}</h3>
                          <span className="text-xs text-black/40">({tools.length})</span>
                        </div>
                        <div className="space-y-2">
                          {tools.map((tool) => (
                            <div
                              key={tool.name}
                              onClick={() => setSelectedTool(tool)}
                              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                                selectedTool?.name === tool.name
                                  ? 'border-blue-500 bg-blue-50'
                                  : 'border-black/10 hover:border-black/20 hover:bg-black/[0.02]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <code className="text-xs font-mono text-blue-600">{tool.name}</code>
                                <ChevronRight className="w-4 h-4 text-black/20" />
                              </div>
                              <p className="text-xs text-black/50 mt-1 line-clamp-2">
                                {tool.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  ))}
                </div>
              </div>

              {/* Tool Executor */}
              {selectedTool && (
                <div className="w-[500px] flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-black/5 flex items-center justify-between">
                    <h3 className="font-semibold">Tool Executor</h3>
                    <button
                      onClick={() => {
                        setSelectedTool(null);
                        setExecutionResult(null);
                      }}
                      className="p-1 hover:bg-black/5 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-auto p-6">
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs text-black/50 uppercase tracking-wide">Tool Name</label>
                        <code className="block mt-1 text-sm font-mono text-blue-600">{selectedTool.name}</code>
                      </div>
                      <div>
                        <label className="text-xs text-black/50 uppercase tracking-wide">Description</label>
                        <p className="mt-1 text-sm">{selectedTool.description}</p>
                      </div>
                      <div>
                        <label className="text-xs text-black/50 uppercase tracking-wide">Category</label>
                        <p className="mt-1 text-sm">{selectedTool.category}</p>
                      </div>

                      {/* Input Parameters */}
                      {selectedTool.input_schema?.properties && (
                        <div>
                          <label className="text-xs text-black/50 uppercase tracking-wide">Parameters</label>
                          <div className="mt-2 space-y-2">
                            {Object.entries(selectedTool.input_schema.properties).map(([key, value]: [string, any]) => (
                              <div key={key} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  placeholder={key}
                                  defaultValue={key === 'dealId' ? 'deal-001' : ''}
                                  className="flex-1 px-3 py-2 bg-black/5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                                {selectedTool.input_schema.required?.includes(key) && (
                                  <span className="text-xs text-red-500">*</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Execution Result */}
                      {executionResult && (
                        <div>
                          <label className="text-xs text-black/50 uppercase tracking-wide">Result</label>
                          <pre className="mt-2 p-4 bg-black/5 rounded-lg text-xs font-mono overflow-auto max-h-64">
                            {executionResult}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-4 border-t border-black/5">
                    <button
                      onClick={() => executeTool(selectedTool)}
                      disabled={isExecuting}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {isExecuting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Executing...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          Execute Tool
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Zapier Tab */}
          {activeTab === 'zapier' && (
            <motion.div
              key="zapier"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="h-full flex items-center justify-center"
            >
              <div className="text-center max-w-md">
                <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-orange-500" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Connect Zapier</h3>
                <p className="text-black/50 mb-6">
                  Automate workflows between PIVT and 5,000+ apps. Set up triggers for payment approvals, KYC completions, and more.
                </p>
                <button className="flex items-center justify-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors mx-auto">
                  <Link2 className="w-4 h-4" />
                  Connect Zapier Account
                </button>
                <p className="text-xs text-black/40 mt-4">
                  Requires Zapier account with MCP integration enabled
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
