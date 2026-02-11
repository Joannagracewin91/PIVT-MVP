/**
 * IntegrationsCover - Fully interactive integrations management with connection status and configuration
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Plug, Check, X, Settings, RefreshCw, ExternalLink,
  AlertTriangle, Clock, Zap, Shield, Database, Mail,
  CreditCard, FileText, Building, Users, Key, Link2,
  ChevronRight, ToggleLeft, ToggleRight
} from 'lucide-react';

interface Integration {
  id: string;
  name: string;
  description: string;
  category: 'banking' | 'documents' | 'communication' | 'compliance' | 'data';
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  icon: string;
  lastSync?: string;
  features: string[];
  configurable: boolean;
  popular?: boolean;
}

const integrations: Integration[] = [
  {
    id: 'plaid',
    name: 'Plaid',
    description: 'Bank account verification and balance checks',
    category: 'banking',
    status: 'connected',
    icon: '🏦',
    lastSync: '2 minutes ago',
    features: ['Account verification', 'Balance checks', 'Transaction history'],
    configurable: true,
    popular: true,
  },
  {
    id: 'docusign',
    name: 'DocuSign',
    description: 'Electronic signature and document management',
    category: 'documents',
    status: 'connected',
    icon: '✍️',
    lastSync: '15 minutes ago',
    features: ['E-signatures', 'Document tracking', 'Templates'],
    configurable: true,
    popular: true,
  },
  {
    id: 'carta',
    name: 'Carta',
    description: 'Cap table management and equity tracking',
    category: 'data',
    status: 'connected',
    icon: '📊',
    lastSync: '1 hour ago',
    features: ['Cap table sync', 'Stakeholder data', 'Equity tracking'],
    configurable: true,
    popular: true,
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Team notifications and deal updates',
    category: 'communication',
    status: 'connected',
    icon: '💬',
    lastSync: '5 minutes ago',
    features: ['Deal notifications', 'Approval alerts', 'Team mentions'],
    configurable: true,
  },
  {
    id: 'sendgrid',
    name: 'SendGrid',
    description: 'Email delivery for stakeholder communications',
    category: 'communication',
    status: 'connected',
    icon: '📧',
    lastSync: '30 minutes ago',
    features: ['Email delivery', 'Templates', 'Tracking'],
    configurable: true,
  },
  {
    id: 'middesk',
    name: 'Middesk',
    description: 'Business verification and KYB checks',
    category: 'compliance',
    status: 'error',
    icon: '🔍',
    features: ['Business verification', 'KYB checks', 'Risk assessment'],
    configurable: true,
  },
  {
    id: 'stripe',
    name: 'Stripe',
    description: 'Payment processing and disbursements',
    category: 'banking',
    status: 'disconnected',
    icon: '💳',
    features: ['Payment processing', 'ACH transfers', 'Wire transfers'],
    configurable: true,
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks',
    description: 'Accounting and financial reporting',
    category: 'data',
    status: 'disconnected',
    icon: '📒',
    features: ['Financial sync', 'Invoice tracking', 'Reports'],
    configurable: true,
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    description: 'CRM integration for deal tracking',
    category: 'data',
    status: 'pending',
    icon: '☁️',
    features: ['Deal sync', 'Contact management', 'Pipeline tracking'],
    configurable: true,
  },
  {
    id: 'ofac',
    name: 'OFAC Screening',
    description: 'Sanctions and compliance screening',
    category: 'compliance',
    status: 'connected',
    icon: '🛡️',
    lastSync: '1 hour ago',
    features: ['SDN list checks', 'Sanctions screening', 'Risk flags'],
    configurable: false,
  },
];

const categories = [
  { id: 'all', name: 'All', icon: Plug },
  { id: 'banking', name: 'Banking', icon: CreditCard },
  { id: 'documents', name: 'Documents', icon: FileText },
  { id: 'communication', name: 'Communication', icon: Mail },
  { id: 'compliance', name: 'Compliance', icon: Shield },
  { id: 'data', name: 'Data', icon: Database },
];

export const IntegrationsCover: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedIntegration, setSelectedIntegration] = useState<Integration | null>(null);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectingIntegration, setConnectingIntegration] = useState<Integration | null>(null);

  const statusColors: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    connected: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]', icon: <Check className="w-4 h-4" /> },
    disconnected: { bg: 'bg-[#8E8E93]/10', text: 'text-[#8E8E93]', icon: <X className="w-4 h-4" /> },
    error: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]', icon: <AlertTriangle className="w-4 h-4" /> },
    pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]', icon: <Clock className="w-4 h-4" /> },
  };

  const filteredIntegrations = selectedCategory === 'all'
    ? integrations
    : integrations.filter(i => i.category === selectedCategory);

  const connectedCount = integrations.filter(i => i.status === 'connected').length;
  const errorCount = integrations.filter(i => i.status === 'error').length;

  const handleConnect = (integration: Integration) => {
    setConnectingIntegration(integration);
    setShowConnectModal(true);
  };

  const handleDisconnect = (integration: Integration) => {
    // Simulate disconnect
    console.log('Disconnecting:', integration.name);
  };

  const handleSync = (integration: Integration) => {
    // Simulate sync
    console.log('Syncing:', integration.name);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Integrations</h1>
          <p className="text-sm text-black/60 mt-1">Connect your tools and services</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <span className="flex items-center gap-1 text-[#00C853]">
              <Check className="w-4 h-4" />
              {connectedCount} connected
            </span>
            {errorCount > 0 && (
              <span className="flex items-center gap-1 text-[#FF3B30]">
                <AlertTriangle className="w-4 h-4" />
                {errorCount} error
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
              <Plug className="w-5 h-5 text-[#00C853]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{connectedCount}</p>
              <p className="text-xs text-black/50">Connected</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#007AFF]/10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-[#007AFF]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{integrations.length}</p>
              <p className="text-xs text-black/50">Available</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF9500]/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#FF9500]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{integrations.filter(i => i.status === 'pending').length}</p>
              <p className="text-xs text-black/50">Pending</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF3B30]/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-[#FF3B30]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{errorCount}</p>
              <p className="text-xs text-black/50">Errors</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-white text-black/70 hover:bg-black/5 shadow-sm'
              }`}
            >
              <Icon className="w-4 h-4" />
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-2 gap-4">
        {filteredIntegrations.map((integration, index) => (
          <motion.div
            key={integration.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig.standard, delay: index * 0.05 }}
            className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-black/5 flex items-center justify-center text-2xl">
                  {integration.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-black">{integration.name}</h3>
                    {integration.popular && (
                      <span className="px-2 py-0.5 bg-[#007AFF]/10 text-[#007AFF] rounded-full text-xs font-medium">
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-black/50">{integration.description}</p>
                </div>
              </div>
              <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusColors[integration.status].bg} ${statusColors[integration.status].text}`}>
                {statusColors[integration.status].icon}
                {integration.status.charAt(0).toUpperCase() + integration.status.slice(1)}
              </span>
            </div>

            {/* Features */}
            <div className="flex flex-wrap gap-1 mb-4">
              {integration.features.slice(0, 3).map((feature, i) => (
                <span key={i} className="px-2 py-1 bg-black/5 rounded-lg text-xs text-black/60">
                  {feature}
                </span>
              ))}
            </div>

            {/* Last Sync */}
            {integration.lastSync && (
              <p className="text-xs text-black/40 mb-4 flex items-center gap-1">
                <RefreshCw className="w-3 h-3" />
                Last sync: {integration.lastSync}
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-2">
              {integration.status === 'connected' ? (
                <>
                  <button
                    onClick={() => handleSync(integration)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-black/5 text-black/70 text-sm font-medium hover:bg-black/10 transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Sync
                  </button>
                  {integration.configurable && (
                    <button
                      onClick={() => setSelectedIntegration(integration)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-black/5 text-black/70 text-sm font-medium hover:bg-black/10 transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      Configure
                    </button>
                  )}
                </>
              ) : integration.status === 'error' ? (
                <>
                  <button
                    onClick={() => setSelectedIntegration(integration)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FF3B30]/10 text-[#FF3B30] text-sm font-medium hover:bg-[#FF3B30]/20 transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Fix Issue
                  </button>
                </>
              ) : integration.status === 'pending' ? (
                <button
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#FF9500]/10 text-[#FF9500] text-sm font-medium"
                  disabled
                >
                  <Clock className="w-4 h-4" />
                  Pending Approval
                </button>
              ) : (
                <button
                  onClick={() => handleConnect(integration)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#007AFF] text-white text-sm font-medium hover:bg-[#0066CC] transition-colors"
                >
                  <Link2 className="w-4 h-4" />
                  Connect
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Connect Modal */}
      <AnimatePresence>
        {showConnectModal && connectingIntegration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowConnectModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-xl bg-black/5 flex items-center justify-center text-3xl">
                  {connectingIntegration.icon}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-black">Connect {connectingIntegration.name}</h3>
                  <p className="text-sm text-black/60">{connectingIntegration.description}</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">API Key</label>
                  <input
                    type="password"
                    placeholder="Enter your API key"
                    className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  />
                </div>
                {connectingIntegration.id === 'stripe' && (
                  <div>
                    <label className="block text-sm font-medium text-black/70 mb-1">Secret Key</label>
                    <input
                      type="password"
                      placeholder="Enter your secret key"
                      className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                    />
                  </div>
                )}
              </div>

              <div className="p-3 bg-black/5 rounded-xl mb-6">
                <p className="text-xs text-black/50 mb-2">This integration will have access to:</p>
                <div className="space-y-1">
                  {connectingIntegration.features.map((feature, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check className="w-3 h-3 text-[#00C853]" />
                      <span className="text-xs text-black/70">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowConnectModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowConnectModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
                >
                  Connect
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Configuration Modal */}
      <AnimatePresence>
        {selectedIntegration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedIntegration(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-black/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-black/5 flex items-center justify-center text-2xl">
                      {selectedIntegration.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-black">{selectedIntegration.name}</h3>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${statusColors[selectedIntegration.status].text}`}>
                        {statusColors[selectedIntegration.status].icon}
                        {selectedIntegration.status.charAt(0).toUpperCase() + selectedIntegration.status.slice(1)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedIntegration(null)}
                    className="p-2 rounded-lg hover:bg-black/5"
                  >
                    <X className="w-5 h-5 text-black/60" />
                  </button>
                </div>
              </div>

              {/* Error State */}
              {selectedIntegration.status === 'error' && (
                <div className="p-4 bg-[#FF3B30]/10 m-6 rounded-xl">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#FF3B30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-[#FF3B30]">Connection Error</p>
                      <p className="text-sm text-[#FF3B30]/80">API key expired or invalid. Please reconnect.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Settings */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-black">Auto-sync</p>
                    <p className="text-xs text-black/50">Automatically sync data every hour</p>
                  </div>
                  <button className="text-[#007AFF]">
                    <ToggleRight className="w-8 h-8" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-black">Notifications</p>
                    <p className="text-xs text-black/50">Get notified on sync errors</p>
                  </div>
                  <button className="text-[#007AFF]">
                    <ToggleRight className="w-8 h-8" />
                  </button>
                </div>

                {selectedIntegration.lastSync && (
                  <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                    <div>
                      <p className="text-sm font-medium text-black">Last Sync</p>
                      <p className="text-xs text-black/50">{selectedIntegration.lastSync}</p>
                    </div>
                    <button
                      onClick={() => handleSync(selectedIntegration)}
                      className="px-3 py-1.5 bg-white rounded-lg text-sm font-medium text-[#007AFF] hover:bg-black/5 transition-colors"
                    >
                      Sync Now
                    </button>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-black/5 flex gap-3">
                <button
                  onClick={() => setSelectedIntegration(null)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Close
                </button>
                {selectedIntegration.status === 'connected' && (
                  <button
                    onClick={() => {
                      handleDisconnect(selectedIntegration);
                      setSelectedIntegration(null);
                    }}
                    className="flex-1 px-4 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] font-medium hover:bg-[#FF3B30]/20 transition-colors"
                  >
                    Disconnect
                  </button>
                )}
                {selectedIntegration.status === 'error' && (
                  <button
                    onClick={() => setSelectedIntegration(null)}
                    className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
                  >
                    Reconnect
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IntegrationsCover;
