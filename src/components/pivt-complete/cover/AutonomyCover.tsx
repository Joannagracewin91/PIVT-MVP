/**
 * AutonomyCover - Fully interactive autonomy settings for NEWTON AI automation levels
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Zap, Shield, AlertTriangle, Check, Info, ChevronRight,
  ToggleLeft, ToggleRight, Sliders, Clock, Bell, Lock,
  Eye, Play, Pause, Settings, RefreshCw, Brain, Bot
} from 'lucide-react';

interface AutomationRule {
  id: string;
  name: string;
  description: string;
  category: 'verification' | 'communication' | 'payments' | 'documents' | 'alerts';
  enabled: boolean;
  autonomyLevel: 'manual' | 'suggest' | 'auto-with-approval' | 'full-auto';
  riskLevel: 'low' | 'medium' | 'high';
  lastTriggered?: string;
  triggerCount: number;
}

const automationRules: AutomationRule[] = [
  {
    id: '1',
    name: 'Auto-verify stakeholder data',
    description: 'Automatically verify stakeholder information against source documents',
    category: 'verification',
    enabled: true,
    autonomyLevel: 'auto-with-approval',
    riskLevel: 'medium',
    lastTriggered: '2 hours ago',
    triggerCount: 45,
  },
  {
    id: '2',
    name: 'Send KYC reminders',
    description: 'Automatically send reminder emails to stakeholders with incomplete KYC',
    category: 'communication',
    enabled: true,
    autonomyLevel: 'full-auto',
    riskLevel: 'low',
    lastTriggered: '1 day ago',
    triggerCount: 23,
  },
  {
    id: '3',
    name: 'Flag discrepancies',
    description: 'Automatically detect and flag discrepancies between documents',
    category: 'verification',
    enabled: true,
    autonomyLevel: 'full-auto',
    riskLevel: 'low',
    lastTriggered: '30 minutes ago',
    triggerCount: 156,
  },
  {
    id: '4',
    name: 'Auto-approve small payments',
    description: 'Automatically approve payments under $10,000 threshold',
    category: 'payments',
    enabled: false,
    autonomyLevel: 'manual',
    riskLevel: 'high',
    triggerCount: 0,
  },
  {
    id: '5',
    name: 'Document classification',
    description: 'Automatically classify and categorize uploaded documents',
    category: 'documents',
    enabled: true,
    autonomyLevel: 'full-auto',
    riskLevel: 'low',
    lastTriggered: '15 minutes ago',
    triggerCount: 89,
  },
  {
    id: '6',
    name: 'Escalation alerts',
    description: 'Automatically escalate unresolved issues after 24 hours',
    category: 'alerts',
    enabled: true,
    autonomyLevel: 'auto-with-approval',
    riskLevel: 'medium',
    lastTriggered: '3 days ago',
    triggerCount: 12,
  },
  {
    id: '7',
    name: 'Wire instruction validation',
    description: 'Automatically validate bank routing numbers and account formats',
    category: 'verification',
    enabled: true,
    autonomyLevel: 'full-auto',
    riskLevel: 'low',
    lastTriggered: '1 hour ago',
    triggerCount: 67,
  },
  {
    id: '8',
    name: 'Generate closing documents',
    description: 'Automatically generate closing package when all verifications complete',
    category: 'documents',
    enabled: true,
    autonomyLevel: 'suggest',
    riskLevel: 'medium',
    lastTriggered: '1 week ago',
    triggerCount: 3,
  },
];

const autonomyLevels = [
  { id: 'manual', name: 'Manual', description: 'All actions require manual initiation', icon: '🖐️', color: '#8E8E93' },
  { id: 'suggest', name: 'Suggest', description: 'NEWTON suggests actions, you approve', icon: '💡', color: '#007AFF' },
  { id: 'auto-with-approval', name: 'Auto + Approval', description: 'Executes automatically, notifies for review', icon: '⚡', color: '#FF9500' },
  { id: 'full-auto', name: 'Full Auto', description: 'Fully autonomous execution', icon: '🤖', color: '#00C853' },
];

export const AutonomyCover: React.FC = () => {
  const [rules, setRules] = useState(automationRules);
  const [selectedRule, setSelectedRule] = useState<AutomationRule | null>(null);
  const [globalAutonomy, setGlobalAutonomy] = useState<string>('auto-with-approval');
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);

  const riskColors: Record<string, { bg: string; text: string }> = {
    low: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]' },
    medium: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]' },
    high: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]' },
  };

  const categoryIcons: Record<string, React.ReactNode> = {
    verification: <Shield className="w-4 h-4" />,
    communication: <Bell className="w-4 h-4" />,
    payments: <Zap className="w-4 h-4" />,
    documents: <Eye className="w-4 h-4" />,
    alerts: <AlertTriangle className="w-4 h-4" />,
  };

  const toggleRule = (ruleId: string) => {
    setRules(prev => prev.map(rule => 
      rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
    ));
  };

  const updateRuleAutonomy = (ruleId: string, level: string) => {
    setRules(prev => prev.map(rule => 
      rule.id === ruleId ? { ...rule, autonomyLevel: level as any } : rule
    ));
  };

  const enabledCount = rules.filter(r => r.enabled).length;
  const fullAutoCount = rules.filter(r => r.autonomyLevel === 'full-auto' && r.enabled).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Autonomy Settings</h1>
          <p className="text-sm text-black/60 mt-1">Configure NEWTON AI automation levels</p>
        </div>
        <button
          onClick={() => setShowGlobalSettings(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#007AFF] text-white rounded-xl text-sm font-medium hover:bg-[#0066CC] transition-colors"
        >
          <Sliders className="w-4 h-4" />
          Global Settings
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#007AFF]/10 flex items-center justify-center">
              <Bot className="w-5 h-5 text-[#007AFF]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{enabledCount}</p>
              <p className="text-xs text-black/50">Active Rules</p>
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
            <div className="w-10 h-10 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
              <Zap className="w-5 h-5 text-[#00C853]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{fullAutoCount}</p>
              <p className="text-xs text-black/50">Full Auto</p>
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
              <p className="text-2xl font-bold text-black">{rules.reduce((sum, r) => sum + r.triggerCount, 0)}</p>
              <p className="text-xs text-black/50">Total Triggers</p>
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
            <div className="w-10 h-10 rounded-xl bg-[#8E8E93]/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-[#8E8E93]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">
                {Math.round((enabledCount / rules.length) * 100)}%
              </p>
              <p className="text-xs text-black/50">Automation Rate</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Global Autonomy Level */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-[#007AFF]/10 to-[#00C853]/10 rounded-2xl p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/80 flex items-center justify-center">
              <Brain className="w-6 h-6 text-[#007AFF]" />
            </div>
            <div>
              <h3 className="font-semibold text-black">Global Autonomy Level</h3>
              <p className="text-sm text-black/60">Default automation behavior for new rules</p>
            </div>
          </div>
          <span className="text-2xl">
            {autonomyLevels.find(l => l.id === globalAutonomy)?.icon}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {autonomyLevels.map((level) => (
            <button
              key={level.id}
              onClick={() => setGlobalAutonomy(level.id)}
              className={`p-3 rounded-xl text-left transition-all ${
                globalAutonomy === level.id
                  ? 'bg-white shadow-sm ring-2 ring-[#007AFF]'
                  : 'bg-white/50 hover:bg-white/80'
              }`}
            >
              <span className="text-xl mb-2 block">{level.icon}</span>
              <p className="text-sm font-medium text-black">{level.name}</p>
              <p className="text-xs text-black/50 mt-1">{level.description}</p>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Automation Rules */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-black/50 uppercase">Automation Rules</h3>
        {rules.map((rule, index) => (
          <motion.div
            key={rule.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig.standard, delay: index * 0.03 }}
            className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  rule.enabled ? 'bg-[#007AFF]/10 text-[#007AFF]' : 'bg-black/5 text-black/30'
                }`}>
                  {categoryIcons[rule.category]}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className={`font-medium ${rule.enabled ? 'text-black' : 'text-black/40'}`}>
                      {rule.name}
                    </h4>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${riskColors[rule.riskLevel].bg} ${riskColors[rule.riskLevel].text}`}>
                      {rule.riskLevel} risk
                    </span>
                  </div>
                  <p className={`text-sm ${rule.enabled ? 'text-black/60' : 'text-black/30'}`}>
                    {rule.description}
                  </p>
                  {rule.lastTriggered && rule.enabled && (
                    <p className="text-xs text-black/40 mt-2 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Last triggered: {rule.lastTriggered} • {rule.triggerCount} total
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Autonomy Level Selector */}
                <select
                  value={rule.autonomyLevel}
                  onChange={(e) => updateRuleAutonomy(rule.id, e.target.value)}
                  disabled={!rule.enabled}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border-0 focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 ${
                    rule.enabled ? 'bg-black/5 text-black' : 'bg-black/5 text-black/30'
                  }`}
                >
                  {autonomyLevels.map((level) => (
                    <option key={level.id} value={level.id}>
                      {level.icon} {level.name}
                    </option>
                  ))}
                </select>

                {/* Toggle */}
                <button
                  onClick={() => toggleRule(rule.id)}
                  className={rule.enabled ? 'text-[#007AFF]' : 'text-black/20'}
                >
                  {rule.enabled ? (
                    <ToggleRight className="w-10 h-10" />
                  ) : (
                    <ToggleLeft className="w-10 h-10" />
                  )}
                </button>

                {/* Settings */}
                <button
                  onClick={() => setSelectedRule(rule)}
                  className="p-2 rounded-lg hover:bg-black/5 transition-colors"
                >
                  <Settings className="w-5 h-5 text-black/40" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Rule Detail Modal */}
      <AnimatePresence>
        {selectedRule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedRule(null)}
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
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      selectedRule.enabled ? 'bg-[#007AFF]/10 text-[#007AFF]' : 'bg-black/5 text-black/30'
                    }`}>
                      {categoryIcons[selectedRule.category]}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-black">{selectedRule.name}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${riskColors[selectedRule.riskLevel].bg} ${riskColors[selectedRule.riskLevel].text}`}>
                        {selectedRule.riskLevel} risk
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRule(null)}
                    className="p-2 rounded-lg hover:bg-black/5"
                  >
                    <span className="text-black/60 text-xl">×</span>
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-4">
                <p className="text-sm text-black/70">{selectedRule.description}</p>

                <div>
                  <label className="block text-sm font-medium text-black/70 mb-2">Autonomy Level</label>
                  <div className="grid grid-cols-2 gap-2">
                    {autonomyLevels.map((level) => (
                      <button
                        key={level.id}
                        onClick={() => updateRuleAutonomy(selectedRule.id, level.id)}
                        className={`p-3 rounded-xl text-left transition-all ${
                          selectedRule.autonomyLevel === level.id
                            ? 'bg-[#007AFF]/10 ring-2 ring-[#007AFF]'
                            : 'bg-black/5 hover:bg-black/10'
                        }`}
                      >
                        <span className="text-lg">{level.icon}</span>
                        <p className="text-sm font-medium text-black mt-1">{level.name}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-black/5 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-black/50">Status</span>
                    <span className={`text-sm font-medium ${selectedRule.enabled ? 'text-[#00C853]' : 'text-black/40'}`}>
                      {selectedRule.enabled ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-black/50">Total Triggers</span>
                    <span className="text-sm font-medium text-black">{selectedRule.triggerCount}</span>
                  </div>
                  {selectedRule.lastTriggered && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-black/50">Last Triggered</span>
                      <span className="text-sm font-medium text-black">{selectedRule.lastTriggered}</span>
                    </div>
                  )}
                </div>

                {selectedRule.riskLevel === 'high' && (
                  <div className="p-3 bg-[#FF3B30]/10 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#FF3B30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-[#FF3B30]">High Risk Action</p>
                      <p className="text-xs text-[#FF3B30]/80">This rule involves financial transactions. Enable with caution.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-black/5 flex gap-3">
                <button
                  onClick={() => {
                    toggleRule(selectedRule.id);
                    setSelectedRule(null);
                  }}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors ${
                    selectedRule.enabled
                      ? 'bg-[#FF3B30]/10 text-[#FF3B30] hover:bg-[#FF3B30]/20'
                      : 'bg-[#00C853]/10 text-[#00C853] hover:bg-[#00C853]/20'
                  }`}
                >
                  {selectedRule.enabled ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Disable
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Enable
                    </>
                  )}
                </button>
                <button
                  onClick={() => setSelectedRule(null)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Settings Modal */}
      <AnimatePresence>
        {showGlobalSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowGlobalSettings(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-black">Global Autonomy Settings</h3>
                <button
                  onClick={() => setShowGlobalSettings(false)}
                  className="p-1 rounded-lg hover:bg-black/5"
                >
                  <span className="text-black/60 text-xl">×</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-black">Require approval for high-risk</p>
                    <p className="text-xs text-black/50">Always require manual approval for high-risk actions</p>
                  </div>
                  <button className="text-[#007AFF]">
                    <ToggleRight className="w-8 h-8" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-black">Notification on auto-actions</p>
                    <p className="text-xs text-black/50">Get notified when NEWTON takes autonomous actions</p>
                  </div>
                  <button className="text-[#007AFF]">
                    <ToggleRight className="w-8 h-8" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-black">Daily autonomy report</p>
                    <p className="text-xs text-black/50">Receive daily summary of automated actions</p>
                  </div>
                  <button className="text-black/30">
                    <ToggleLeft className="w-8 h-8" />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-black">Emergency stop</p>
                    <p className="text-xs text-black/50">Pause all autonomous actions immediately</p>
                  </div>
                  <button className="px-3 py-1.5 bg-[#FF3B30] text-white rounded-lg text-sm font-medium hover:bg-[#FF3B30]/90 transition-colors">
                    Stop All
                  </button>
                </div>
              </div>

              <button
                onClick={() => setShowGlobalSettings(false)}
                className="w-full mt-6 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
              >
                Save Settings
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AutonomyCover;
