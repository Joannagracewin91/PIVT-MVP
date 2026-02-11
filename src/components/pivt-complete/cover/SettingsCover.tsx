import React from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Users, Zap, Settings, Plus, Check, X, RefreshCw, Shield, Sliders } from 'lucide-react';

interface SettingsCoverProps {
  section: 'team' | 'integrations' | 'autonomy';
}

// Mock data
const teamMembers = [
  { id: 1, name: 'Sarah Chen', email: 'sarah@company.com', role: 'Admin', status: 'active', lastActive: 'Now' },
  { id: 2, name: 'Mike Ross', email: 'mike@company.com', role: 'Approver', status: 'active', lastActive: '1 hour ago' },
  { id: 3, name: 'Rachel Zane', email: 'rachel@company.com', role: 'Editor', status: 'active', lastActive: '3 hours ago' },
  { id: 4, name: 'Louis Litt', email: 'louis@outside-counsel.com', role: 'Viewer', status: 'pending', lastActive: 'Invited' },
];

const integrations = [
  { id: 'docusign', name: 'DocuSign', category: 'E-Signature', status: 'connected', lastSync: '5 min ago' },
  { id: 'plaid', name: 'Plaid', category: 'Banking', status: 'connected', lastSync: '1 hour ago' },
  { id: 'carta', name: 'Carta', category: 'Cap Table', status: 'connected', lastSync: '1 day ago' },
  { id: 'datasite', name: 'Datasite', category: 'Data Room', status: 'disconnected', lastSync: null },
  { id: 'quickbooks', name: 'QuickBooks', category: 'Accounting', status: 'disconnected', lastSync: null },
  { id: 'salesforce', name: 'Salesforce', category: 'CRM', status: 'disconnected', lastSync: null },
];

const autonomySettings = [
  { id: 'auto-kyc', name: 'Auto-approve KYC', description: 'Automatically approve KYC when all documents are verified', enabled: true },
  { id: 'auto-match', name: 'Auto-match invoices', description: 'Match incoming invoices to budget line items', enabled: true },
  { id: 'auto-escalate', name: 'Auto-escalate approvals', description: 'Escalate if approval takes > 2 hours', enabled: false },
  { id: 'auto-notify', name: 'Smart notifications', description: 'AI-prioritized notification delivery', enabled: true },
];

export const SettingsCover: React.FC<SettingsCoverProps> = ({ section }) => {
  if (section === 'team') {
    return <TeamSettings />;
  }
  if (section === 'integrations') {
    return <IntegrationsSettings />;
  }
  return <AutonomySettings />;
};

const TeamSettings: React.FC = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-black">Team & Roles</h1>
        <p className="text-sm text-black/60 mt-1">{teamMembers.length} team members</p>
      </div>
      <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors">
        <Plus className="w-4 h-4" />
        <span>Invite</span>
      </button>
    </div>

    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springConfig.standard}
      className="bg-white rounded-2xl shadow-sm overflow-hidden"
    >
      {teamMembers.map((member, index) => (
        <motion.div
          key={member.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...springConfig.standard, delay: index * 0.03 }}
          className="p-5 flex items-center justify-between border-b border-black/5 last:border-0"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center">
              <span className="text-white text-sm font-medium text-black">
                {member.name.split(' ').map(n => n[0]).join('')}
              </span>
            </div>
            <div>
              <p className="text-[14px] font-medium text-black">{member.name}</p>
              <p className="text-[12px] text-black/60">{member.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
              member.status === 'active' ? 'bg-[#00C853]/10 text-[#00C853]' : 'bg-[#FF9500]/10 text-[#FF9500]'
            }`}>
              {member.role}
            </span>
            <span className="text-[12px] text-black/50">{member.lastActive}</span>
          </div>
        </motion.div>
      ))}
    </motion.div>
  </div>
);

const IntegrationsSettings: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-semibold text-black">Integrations</h1>
      <p className="text-sm text-black/60 mt-1">Connect your tools and services</p>
    </div>

    <div className="grid grid-cols-2 gap-4">
      {integrations.map((integration, index) => (
        <motion.div
          key={integration.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: index * 0.05 }}
          className="bg-white rounded-xl p-5 shadow-sm"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
              <Zap className="w-5 h-5 text-black/60" />
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
              integration.status === 'connected'
                ? 'bg-[#00C853]/10 text-[#00C853]'
                : 'bg-black/5 text-black/60'
            }`}>
              {integration.status}
            </span>
          </div>
          <h3 className="text-[15px] font-medium text-black mb-1">{integration.name}</h3>
          <p className="text-[12px] text-black/60 mb-4">{integration.category}</p>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-black/50">
              {integration.lastSync ? `Synced ${integration.lastSync}` : 'Not connected'}
            </span>
            <button className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
              integration.status === 'connected'
                ? 'bg-black/5 text-black/60 hover:bg-black/10'
                : 'bg-black text-white hover:bg-black/90'
            }`}>
              {integration.status === 'connected' ? (
                <>
                  <RefreshCw className="w-3 h-3" />
                  Sync
                </>
              ) : (
                'Connect'
              )}
            </button>
          </div>
        </motion.div>
      ))}
    </div>
  </div>
);

const AutonomySettings: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-semibold text-black">Autonomy Settings</h1>
      <p className="text-sm text-black/60 mt-1">Configure AI agent behavior</p>
    </div>

    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={springConfig.standard}
      className="bg-white rounded-2xl shadow-sm overflow-hidden"
    >
      {autonomySettings.map((setting, index) => (
        <motion.div
          key={setting.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...springConfig.standard, delay: index * 0.03 }}
          className="p-5 flex items-center justify-between border-b border-black/5 last:border-0"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
              <Sliders className="w-5 h-5 text-black/60" />
            </div>
            <div>
              <p className="text-[14px] font-medium text-black">{setting.name}</p>
              <p className="text-[12px] text-black/60">{setting.description}</p>
            </div>
          </div>
          <button
            className={`w-12 h-7 rounded-full transition-colors relative ${
              setting.enabled ? 'bg-[#00C853]' : 'bg-black/10'
            }`}
          >
            <motion.div
              initial={false}
              animate={{ x: setting.enabled ? 20 : 2 }}
              transition={springConfig.standard}
              className="absolute top-1 w-5 h-5 rounded-full bg-white shadow"
            />
          </button>
        </motion.div>
      ))}
    </motion.div>

    {/* Autonomy Level */}
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...springConfig.standard, delay: 0.2 }}
      className="bg-white rounded-2xl p-6 shadow-sm"
    >
      <div className="flex items-center gap-3 mb-4">
        <Shield className="w-5 h-5 text-[#007AFF]" />
        <h3 className="text-[15px] font-medium text-black">Autonomy Level</h3>
      </div>
      <div className="flex items-center gap-4">
        {['Conservative', 'Balanced', 'Aggressive'].map((level, i) => (
          <button
            key={level}
            className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
              i === 1
                ? 'bg-black text-white'
                : 'bg-black/5 text-black/60 hover:bg-black/10'
            }`}
          >
            {level}
          </button>
        ))}
      </div>
      <p className="text-[12px] text-black/60 mt-3">
        Balanced: Agents prepare and stage work, but require human approval for payments over $1M.
      </p>
    </motion.div>
  </div>
);
