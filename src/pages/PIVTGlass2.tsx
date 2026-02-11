import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ============================================================================
// PIVT GLASS 2.0 - THE AGENTIC DEAL COCKPIT
// ============================================================================

// Types
interface Stakeholder {
  id: string;
  name: string;
  type: 'investor' | 'founder' | 'entity' | 'advisor' | 'escrow';
  amount: number;
  status: 'paid' | 'pending' | 'blocked' | 'verified';
  kycStatus: 'verified' | 'pending' | 'expired' | 'failed';
  wireStatus: 'verified' | 'pending' | 'discrepancy';
  position: { x: number; y: number };
  newtonConfidence: number;
  newtonAnalyzing: boolean;
}

interface Blocker {
  id: string;
  type: 'wire' | 'kyc' | 'document' | 'approval';
  stakeholder: string;
  description: string;
  severity: 'critical' | 'high' | 'medium';
  suggestedAction: string;
}

interface Discrepancy {
  id: string;
  stakeholderId: string;
  field: string;
  sourceA: { label: string; value: string };
  sourceB: { label: string; value: string };
  newtonSuggestion: 'a' | 'b' | 'clarify';
}

interface NewtonActivity {
  id: string;
  action: string;
  status: 'active' | 'complete' | 'pending';
  timestamp: Date;
}

// Demo Data
const demoStakeholders: Stakeholder[] = [
  { id: 'fund', name: 'Summit Fund IV', type: 'investor', amount: 47200000, status: 'verified', kycStatus: 'verified', wireStatus: 'verified', position: { x: 500, y: 80 }, newtonConfidence: 98, newtonAnalyzing: false },
  { id: 'escrow', name: 'First Republic Escrow', type: 'escrow', amount: 47200000, status: 'verified', kycStatus: 'verified', wireStatus: 'verified', position: { x: 500, y: 200 }, newtonConfidence: 99, newtonAnalyzing: false },
  { id: 'a', name: 'Thornwood Holdings', type: 'investor', amount: 2000000, status: 'paid', kycStatus: 'verified', wireStatus: 'verified', position: { x: 200, y: 380 }, newtonConfidence: 97, newtonAnalyzing: false },
  { id: 'b', name: 'J. Smith', type: 'founder', amount: 8000000, status: 'blocked', kycStatus: 'verified', wireStatus: 'discrepancy', position: { x: 350, y: 380 }, newtonConfidence: 45, newtonAnalyzing: true },
  { id: 'c', name: 'Sarah Chen', type: 'founder', amount: 12000000, status: 'paid', kycStatus: 'verified', wireStatus: 'verified', position: { x: 500, y: 380 }, newtonConfidence: 96, newtonAnalyzing: false },
  { id: 'd', name: 'Acme LLC', type: 'entity', amount: 25200000, status: 'pending', kycStatus: 'expired', wireStatus: 'pending', position: { x: 650, y: 380 }, newtonConfidence: 62, newtonAnalyzing: true },
  { id: 'e', name: 'Apex Ventures', type: 'investor', amount: 0, status: 'verified', kycStatus: 'verified', wireStatus: 'verified', position: { x: 800, y: 380 }, newtonConfidence: 94, newtonAnalyzing: false },
];

const demoBlockers: Blocker[] = [
  { id: '1', type: 'wire', stakeholder: 'J. Smith', description: 'Wire instruction routing number mismatch', severity: 'critical', suggestedAction: 'Resolve discrepancy' },
  { id: '2', type: 'kyc', stakeholder: 'Acme LLC', description: 'KYC document expired 3 days ago', severity: 'high', suggestedAction: 'Request updated documents' },
];

const demoDiscrepancies: Discrepancy[] = [
  {
    id: '1',
    stakeholderId: 'b',
    field: 'Routing Number',
    sourceA: { label: 'Bank Letter', value: '021000021' },
    sourceB: { label: 'Wire Form', value: '021000089' },
    newtonSuggestion: 'a',
  },
];

const demoNewtonActivity: NewtonActivity[] = [
  { id: '1', action: 'Verifying escrow account details', status: 'active', timestamp: new Date() },
  { id: '2', action: 'Parsed waterfall from merger agreement', status: 'complete', timestamp: new Date(Date.now() - 120000) },
  { id: '3', action: 'Matched 47 entities across documents', status: 'complete', timestamp: new Date(Date.now() - 300000) },
  { id: '4', action: 'Cross-verified calculation totals', status: 'complete', timestamp: new Date(Date.now() - 600000) },
];

// Utility Functions
const formatCurrency = (amount: number): string => {
  if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
  return `$${amount}`;
};

// ============================================================================
// COMPONENTS
// ============================================================================

// Capital Flow Line Component
const CapitalFlowLine: React.FC<{
  from: { x: number; y: number };
  to: { x: number; y: number };
  status: 'flowing' | 'blocked' | 'complete';
  amount: number;
}> = ({ from, to, status, amount }) => {
  const color = status === 'complete' ? '#10b981' : status === 'blocked' ? '#f59e0b' : '#06b6d4';
  
  return (
    <g>
      <motion.line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={color}
        strokeWidth={status === 'blocked' ? 3 : 2}
        strokeOpacity={0.3}
      />
      {status === 'flowing' && (
        <motion.circle
          r={4}
          fill={color}
          initial={{ cx: from.x, cy: from.y }}
          animate={{ cx: to.x, cy: to.y }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      )}
      {status === 'blocked' && (
        <motion.circle
          cx={(from.x + to.x) / 2}
          cy={(from.y + to.y) / 2}
          r={6}
          fill="#f59e0b"
          animate={{ scale: [1, 1.3, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
    </g>
  );
};

// Stakeholder Node Component
const StakeholderNode: React.FC<{
  stakeholder: Stakeholder;
  isSelected: boolean;
  onClick: () => void;
  onResolve?: () => void;
  hasDiscrepancy: boolean;
}> = ({ stakeholder, isSelected, onClick, onResolve, hasDiscrepancy }) => {
  const statusColors = {
    paid: { bg: '#10b981', border: '#34d399' },
    pending: { bg: '#3b82f6', border: '#60a5fa' },
    blocked: { bg: '#f59e0b', border: '#fbbf24' },
    verified: { bg: '#06b6d4', border: '#22d3ee' },
  };
  
  const colors = statusColors[stakeholder.status];
  const confidenceOpacity = stakeholder.newtonConfidence / 100;
  
  return (
    <g
      transform={`translate(${stakeholder.position.x}, ${stakeholder.position.y})`}
      onClick={onClick}
      style={{ cursor: 'pointer' }}
    >
      {/* Confidence Halo */}
      <motion.circle
        r={45}
        fill="none"
        stroke={colors.border}
        strokeWidth={2}
        strokeOpacity={confidenceOpacity}
        strokeDasharray={stakeholder.newtonConfidence < 70 ? '4 4' : 'none'}
      />
      
      {/* NEWTON Analyzing Indicator */}
      {stakeholder.newtonAnalyzing && (
        <motion.circle
          r={50}
          fill="none"
          stroke="#3b82f6"
          strokeWidth={2}
          strokeDasharray="8 4"
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: 'center' }}
        />
      )}
      
      {/* Main Node */}
      <motion.circle
        r={35}
        fill="#0d1321"
        stroke={colors.border}
        strokeWidth={isSelected ? 3 : 2}
        whileHover={{ scale: 1.05 }}
      />
      
      {/* Status Icon */}
      <text
        y={-5}
        textAnchor="middle"
        fill="white"
        fontSize={16}
      >
        {stakeholder.status === 'paid' ? '✓' : stakeholder.status === 'blocked' ? '⚠' : stakeholder.status === 'pending' ? '🔄' : '●'}
      </text>
      
      {/* Amount */}
      <text
        y={12}
        textAnchor="middle"
        fill="white"
        fontSize={11}
        fontWeight={600}
      >
        {formatCurrency(stakeholder.amount)}
      </text>
      
      {/* Name Label */}
      <text
        y={55}
        textAnchor="middle"
        fill="#9ca3af"
        fontSize={10}
      >
        {stakeholder.name}
      </text>
      
      {/* Discrepancy Badge */}
      {hasDiscrepancy && (
        <g transform="translate(25, -25)">
          <motion.circle
            r={10}
            fill="#ef4444"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          <text y={4} textAnchor="middle" fill="white" fontSize={12} fontWeight={700}>!</text>
        </g>
      )}
      
      {/* NEWTON Confidence Badge */}
      <g transform="translate(-30, -30)">
        <rect x={-12} y={-8} width={24} height={16} rx={4} fill={stakeholder.newtonConfidence >= 90 ? '#10b981' : stakeholder.newtonConfidence >= 70 ? '#f59e0b' : '#ef4444'} />
        <text y={4} textAnchor="middle" fill="white" fontSize={9} fontWeight={600}>{stakeholder.newtonConfidence}%</text>
      </g>
    </g>
  );
};

// Execution Readiness Score Component
const ExecutionReadinessScore: React.FC<{
  score: number;
  checklist: { label: string; status: 'complete' | 'warning' | 'pending' }[];
  onFixBlockers: () => void;
}> = ({ score, checklist, onFixBlockers }) => {
  return (
    <div className="bg-[#0d1321]/90 backdrop-blur-xl rounded-xl border border-white/10 p-4">
      <div className="text-xs font-semibold text-gray-400 mb-3">EXECUTION READINESS</div>
      
      {/* Score Circle */}
      <div className="flex items-center justify-center mb-4">
        <div className="relative w-24 h-24">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx={48} cy={48} r={40} fill="none" stroke="#1f2937" strokeWidth={8} />
            <motion.circle
              cx={48}
              cy={48}
              r={40}
              fill="none"
              stroke={score >= 90 ? '#10b981' : score >= 70 ? '#f59e0b' : '#ef4444'}
              strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={251.2}
              initial={{ strokeDashoffset: 251.2 }}
              animate={{ strokeDashoffset: 251.2 - (251.2 * score) / 100 }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold text-white">{score}%</span>
          </div>
        </div>
      </div>
      
      {/* Checklist */}
      <div className="space-y-2 mb-4">
        {checklist.map((item, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className={item.status === 'complete' ? 'text-emerald-400' : item.status === 'warning' ? 'text-amber-400' : 'text-gray-500'}>
              {item.status === 'complete' ? '✓' : item.status === 'warning' ? '⚠' : '○'}
            </span>
            <span className={item.status === 'complete' ? 'text-gray-300' : 'text-gray-400'}>{item.label}</span>
          </div>
        ))}
      </div>
      
      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onFixBlockers}
          className="flex-1 py-2 px-3 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
        >
          Fix Blockers
        </button>
        <button className="py-2 px-3 bg-white/5 text-gray-400 text-sm font-medium rounded-lg hover:bg-white/10 transition-colors border border-white/10">
          Override
        </button>
      </div>
    </div>
  );
};

// Blockers Panel Component
const BlockersPanel: React.FC<{
  blockers: Blocker[];
  onResolve: (id: string) => void;
  onResolveAll: () => void;
}> = ({ blockers, onResolve, onResolveAll }) => {
  return (
    <div className="bg-[#0d1321]/90 backdrop-blur-xl rounded-xl border border-white/10 p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs font-semibold text-gray-400">BLOCKERS ({blockers.length})</div>
        {blockers.length > 0 && (
          <button
            onClick={onResolveAll}
            className="text-xs text-cyan-400 hover:text-cyan-300"
          >
            Resolve All
          </button>
        )}
      </div>
      
      <div className="space-y-2">
        {blockers.map((blocker) => (
          <motion.div
            key={blocker.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className={`p-3 rounded-lg border ${
              blocker.severity === 'critical' ? 'bg-red-500/10 border-red-500/30' :
              blocker.severity === 'high' ? 'bg-amber-500/10 border-amber-500/30' :
              'bg-yellow-500/10 border-yellow-500/30'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                    blocker.severity === 'critical' ? 'bg-red-500 text-white' :
                    blocker.severity === 'high' ? 'bg-amber-500 text-white' :
                    'bg-yellow-500 text-black'
                  }`}>
                    {blocker.type.toUpperCase()}
                  </span>
                  <span className="text-sm text-white">{blocker.stakeholder}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">{blocker.description}</p>
              </div>
              <button
                onClick={() => onResolve(blocker.id)}
                className="text-xs text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                Resolve
              </button>
            </div>
          </motion.div>
        ))}
        
        {blockers.length === 0 && (
          <div className="text-center py-4 text-gray-500 text-sm">
            <span className="text-emerald-400">✓</span> No blockers
          </div>
        )}
      </div>
    </div>
  );
};

// NEWTON Activity Panel Component
const NewtonActivityPanel: React.FC<{
  activities: NewtonActivity[];
}> = ({ activities }) => {
  return (
    <div className="bg-[#0d1321]/90 backdrop-blur-xl rounded-xl border border-white/10 p-4">
      <div className="text-xs font-semibold text-gray-400 mb-3">NEWTON ACTIVITY</div>
      
      <div className="space-y-2">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-start gap-2">
            <span className={`mt-0.5 ${
              activity.status === 'active' ? 'text-blue-400' :
              activity.status === 'complete' ? 'text-emerald-400' :
              'text-gray-500'
            }`}>
              {activity.status === 'active' ? (
                <motion.span
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  🔵
                </motion.span>
              ) : activity.status === 'complete' ? '✓' : '○'}
            </span>
            <span className="text-sm text-gray-300">{activity.action}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Discrepancy Resolution Modal
const DiscrepancyModal: React.FC<{
  discrepancy: Discrepancy | null;
  onResolve: (choice: 'a' | 'b' | 'clarify') => void;
  onClose: () => void;
}> = ({ discrepancy, onResolve, onClose }) => {
  if (!discrepancy) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-[#0d1321] border border-white/10 rounded-xl p-6 max-w-md w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-amber-400 mb-4">
          <span className="text-xl">⚠</span>
          <span className="font-semibold">DISCREPANCY DETECTED</span>
        </div>
        
        <p className="text-gray-300 mb-4">
          {discrepancy.field} doesn't match between sources.
        </p>
        
        <div className="space-y-3 mb-6">
          <div className="bg-white/5 rounded-lg p-3">
            <div className="text-xs text-gray-500 mb-1">{discrepancy.sourceA.label}</div>
            <div className="text-white font-mono">{discrepancy.sourceA.value}</div>
            {discrepancy.newtonSuggestion === 'a' && (
              <div className="text-xs text-emerald-400 mt-1">← NEWTON recommends</div>
            )}
          </div>
          
          <div className="bg-white/5 rounded-lg p-3">
            <div className="text-xs text-gray-500 mb-1">{discrepancy.sourceB.label}</div>
            <div className="text-white font-mono">{discrepancy.sourceB.value}</div>
            {discrepancy.newtonSuggestion === 'b' && (
              <div className="text-xs text-emerald-400 mt-1">← NEWTON recommends</div>
            )}
          </div>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => onResolve('a')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              discrepancy.newtonSuggestion === 'a'
                ? 'bg-emerald-500 text-white'
                : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            Use {discrepancy.sourceA.label}
          </button>
          <button
            onClick={() => onResolve('b')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
              discrepancy.newtonSuggestion === 'b'
                ? 'bg-emerald-500 text-white'
                : 'bg-white/10 text-gray-300 hover:bg-white/20'
            }`}
          >
            Use {discrepancy.sourceB.label}
          </button>
          <button
            onClick={() => onResolve('clarify')}
            className="py-2 px-4 bg-white/10 text-gray-300 rounded-lg text-sm font-medium hover:bg-white/20 transition-colors"
          >
            Request Clarification
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Time Machine Slider Component
const TimeMachineSlider: React.FC<{
  value: number;
  onChange: (value: number) => void;
  isTraditional: boolean;
  onToggle: () => void;
}> = ({ value, onChange, isTraditional, onToggle }) => {
  const maxDays = isTraditional ? 30 : 2;
  const unit = isTraditional ? 'Day' : 'Hour';
  const currentValue = isTraditional ? Math.round(value * 30) : Math.round(value * 48);
  
  const getStatus = () => {
    if (isTraditional) {
      if (value < 0.2) return 'Collecting stakeholder information via email...';
      if (value < 0.4) return 'Waiting for 12 stakeholders to return wire instructions...';
      if (value < 0.6) return 'Manual verification of documents in progress...';
      if (value < 0.8) return 'Reconciling waterfall calculations...';
      return 'Preparing for disbursement...';
    } else {
      if (value < 0.2) return 'NEWTON parsing merger agreement...';
      if (value < 0.4) return 'AI verifying all stakeholder identities...';
      if (value < 0.6) return 'Cross-referencing wire instructions...';
      if (value < 0.8) return 'All stakeholders verified. Final checks...';
      return 'Executing disbursement.';
    }
  };
  
  return (
    <div className="bg-[#0d1321]/90 backdrop-blur-xl rounded-xl border border-white/10 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="text-xs font-semibold text-gray-400">TIME MACHINE</div>
        <button
          onClick={onToggle}
          className={`text-xs px-2 py-1 rounded ${
            isTraditional ? 'bg-gray-600 text-gray-300' : 'bg-cyan-500 text-white'
          }`}
        >
          {isTraditional ? 'Traditional' : 'PIVT'}
        </button>
      </div>
      
      <div className="mb-4">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>{unit} 1</span>
          <span>{unit} {maxDays === 30 ? 30 : 48}</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
        />
        <div className="text-center mt-2">
          <span className={`text-lg font-bold ${isTraditional ? 'text-gray-400' : 'text-cyan-400'}`}>
            {unit} {currentValue || 1}
          </span>
        </div>
      </div>
      
      <div className="bg-white/5 rounded-lg p-3">
        <div className="text-xs text-gray-500 mb-1">Status</div>
        <div className="text-sm text-gray-300">{getStatus()}</div>
      </div>
      
      {!isTraditional && value >= 0.75 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-2 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-center"
        >
          <span className="text-emerald-400 text-sm font-medium">
            ✓ 30 days → 48 hours
          </span>
        </motion.div>
      )}
    </div>
  );
};

// Command Palette Component
const CommandPalette: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onCommand: (command: string) => void;
}> = ({ isOpen, onClose, onCommand }) => {
  const [query, setQuery] = useState('');
  
  const commands = [
    { id: 'blocked', label: 'Show all blocked payments', icon: '⚠' },
    { id: 'kyc', label: 'Find stakeholders missing KYC', icon: '🔍' },
    { id: 'whatif', label: 'Calculate what-if: remove holdback', icon: '📊' },
    { id: 'memo', label: 'Generate board memo', icon: '📝' },
    { id: 'remind', label: 'Send reminders to all pending', icon: '📧' },
    { id: 'export', label: 'Export deal summary', icon: '📤' },
  ];
  
  const filteredCommands = commands.filter(c => 
    c.label.toLowerCase().includes(query.toLowerCase())
  );
  
  if (!isOpen) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-start justify-center pt-32 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-[#0d1321] border border-white/10 rounded-xl w-full max-w-lg mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-4 border-b border-white/10">
          <span className="text-gray-500">⌘K</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none"
            autoFocus
          />
        </div>
        
        <div className="max-h-64 overflow-y-auto">
          {filteredCommands.map((command) => (
            <button
              key={command.id}
              onClick={() => {
                onCommand(command.id);
                onClose();
              }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors"
            >
              <span className="text-lg">{command.icon}</span>
              <span className="text-gray-300">{command.label}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

// NEWTON Chat Panel Component
const NewtonChatPanel: React.FC<{
  isExpanded: boolean;
  onToggle: () => void;
  onSendMessage: (message: string) => void;
  suggestion: string | null;
  onAcceptSuggestion: () => void;
}> = ({ isExpanded, onToggle, onSendMessage, suggestion, onAcceptSuggestion }) => {
  const [message, setMessage] = useState('');
  
  return (
    <div className={`bg-[#0d1321]/90 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden transition-all ${isExpanded ? 'h-auto' : 'h-14'}`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">💬</span>
          <span className="text-sm font-medium text-white">NEWTON</span>
          {suggestion && !isExpanded && (
            <span className="text-xs text-cyan-400 truncate max-w-xs">
              {suggestion}
            </span>
          )}
        </div>
        <span className="text-gray-500">{isExpanded ? '▼' : '▲'}</span>
      </button>
      
      {isExpanded && (
        <div className="px-4 pb-4">
          {suggestion && (
            <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3 mb-3">
              <p className="text-sm text-gray-300 mb-2">{suggestion}</p>
              <button
                onClick={onAcceptSuggestion}
                className="px-3 py-1 bg-cyan-500 text-white text-sm rounded hover:bg-cyan-600 transition-colors"
              >
                Yes
              </button>
            </div>
          )}
          
          <div className="flex gap-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask NEWTON anything..."
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-cyan-500/50"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && message.trim()) {
                  onSendMessage(message);
                  setMessage('');
                }
              }}
            />
            <button
              onClick={() => {
                if (message.trim()) {
                  onSendMessage(message);
                  setMessage('');
                }
              }}
              className="px-4 py-2 bg-cyan-500 text-white text-sm rounded-lg hover:bg-cyan-600 transition-colors"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Capital Velocity Bar Component
const CapitalVelocityBar: React.FC<{
  released: number;
  trapped: number;
  total: number;
  blockerCount: number;
}> = ({ released, trapped, total, blockerCount }) => {
  const releasedPercent = (released / total) * 100;
  const trappedPercent = (trapped / total) * 100;
  
  return (
    <div className="bg-[#0d1321]/90 backdrop-blur-xl rounded-lg px-4 py-2 border border-white/10">
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden flex">
            <motion.div
              className="h-full bg-emerald-500"
              initial={{ width: 0 }}
              animate={{ width: `${releasedPercent}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
            />
            <motion.div
              className="h-full bg-amber-500"
              initial={{ width: 0 }}
              animate={{ width: `${trappedPercent}%` }}
              transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
            />
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-gray-400">
            CAPITAL VELOCITY: <span className="text-emerald-400 font-medium">{releasedPercent.toFixed(0)}% released</span>
          </span>
          <span className="text-gray-400">│</span>
          <span className="text-amber-400 font-medium">{formatCurrency(trapped)} trapped</span>
          <span className="text-gray-400">│</span>
          <span className="text-red-400 font-medium">{blockerCount} blockers</span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const PIVTGlass2: React.FC = () => {
  // State
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>(demoStakeholders);
  const [blockers, setBlockers] = useState<Blocker[]>(demoBlockers);
  const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>(demoDiscrepancies);
  const [newtonActivities] = useState<NewtonActivity[]>(demoNewtonActivity);
  const [selectedStakeholder, setSelectedStakeholder] = useState<Stakeholder | null>(null);
  const [activeDiscrepancy, setActiveDiscrepancy] = useState<Discrepancy | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [newtonChatExpanded, setNewtonChatExpanded] = useState(false);
  const [timeMachineValue, setTimeMachineValue] = useState(0.75);
  const [isTraditionalProcess, setIsTraditionalProcess] = useState(false);
  
  // Computed values
  const totalCapital = stakeholders.filter(s => s.type !== 'fund' && s.type !== 'escrow').reduce((sum, s) => sum + s.amount, 0);
  const releasedCapital = stakeholders.filter(s => s.status === 'paid').reduce((sum, s) => sum + s.amount, 0);
  const trappedCapital = stakeholders.filter(s => s.status === 'blocked' || s.status === 'pending').reduce((sum, s) => sum + s.amount, 0);
  
  const ersScore = useMemo(() => {
    let score = 100;
    blockers.forEach(b => {
      if (b.severity === 'critical') score -= 15;
      else if (b.severity === 'high') score -= 10;
      else score -= 5;
    });
    return Math.max(0, score);
  }, [blockers]);
  
  const ersChecklist = useMemo(() => [
    { label: 'All stakeholders identified', status: 'complete' as const },
    { label: 'Merger agreement parsed', status: 'complete' as const },
    { label: 'Waterfall calculations verified', status: 'complete' as const },
    { label: `${blockers.filter(b => b.type === 'wire').length} wire instructions pending`, status: blockers.some(b => b.type === 'wire') ? 'warning' as const : 'complete' as const },
    { label: `${blockers.filter(b => b.type === 'kyc').length} KYC document expired`, status: blockers.some(b => b.type === 'kyc') ? 'warning' as const : 'complete' as const },
    { label: 'Escrow account confirmed', status: 'complete' as const },
  ], [blockers]);
  
  const newtonSuggestion = blockers.length > 0
    ? `${blockers.length} items blocking execution. Want me to send reminders to ${blockers.map(b => b.stakeholder).join(' and ')}?`
    : null;
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setActiveDiscrepancy(null);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  
  // Handlers
  const handleResolveBlocker = useCallback((id: string) => {
    setBlockers(prev => prev.filter(b => b.id !== id));
  }, []);
  
  const handleResolveAllBlockers = useCallback(() => {
    setBlockers([]);
    setStakeholders(prev => prev.map(s => ({
      ...s,
      status: s.status === 'blocked' ? 'pending' : s.status,
      newtonConfidence: Math.min(98, s.newtonConfidence + 20),
      newtonAnalyzing: false,
    })));
  }, []);
  
  const handleResolveDiscrepancy = useCallback((choice: 'a' | 'b' | 'clarify') => {
    if (activeDiscrepancy) {
      setDiscrepancies(prev => prev.filter(d => d.id !== activeDiscrepancy.id));
      setBlockers(prev => prev.filter(b => b.stakeholder !== 'J. Smith' || b.type !== 'wire'));
      setStakeholders(prev => prev.map(s => 
        s.id === activeDiscrepancy.stakeholderId
          ? { ...s, wireStatus: 'verified', status: 'pending', newtonConfidence: 95, newtonAnalyzing: false }
          : s
      ));
      setActiveDiscrepancy(null);
    }
  }, [activeDiscrepancy]);
  
  const handleStakeholderClick = useCallback((stakeholder: Stakeholder) => {
    setSelectedStakeholder(stakeholder);
    const discrepancy = discrepancies.find(d => d.stakeholderId === stakeholder.id);
    if (discrepancy) {
      setActiveDiscrepancy(discrepancy);
    }
  }, [discrepancies]);
  
  const handleCommand = useCallback((command: string) => {
    console.log('Command:', command);
    // Handle commands
  }, []);
  
  const handleNewtonMessage = useCallback((message: string) => {
    console.log('NEWTON message:', message);
    // Handle NEWTON chat
  }, []);
  
  const handleAcceptNewtonSuggestion = useCallback(() => {
    // Simulate sending reminders
    setNewtonChatExpanded(false);
  }, []);
  
  return (
    <div className="min-h-screen bg-[#0a0f1a] text-white flex flex-col">
      {/* Header */}
      <header className="h-14 bg-[#0d1321]/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <span className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">PIVT</span>
          <span className="text-gray-400">│</span>
          <span className="text-white font-medium">Project Apex Acquisition</span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className={`px-3 py-1.5 rounded-lg font-medium text-sm ${
            ersScore >= 90 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
            ersScore >= 70 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
            'bg-red-500/20 text-red-400 border border-red-500/30'
          }`}>
            ERS: {ersScore}%
          </div>
          
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <span>⌘K</span>
          </button>
          
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center text-sm font-medium">
            JD
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 gap-4">
        {/* Deal Graph - Full Width */}
        <div className="flex-1 bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 relative overflow-hidden min-h-[400px]">
          <svg className="w-full h-full" style={{ background: 'radial-gradient(circle at 50% 50%, #0d1321 0%, #0a0f1a 100%)' }}>
            <defs>
              <pattern id="grid2" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid2)" />
            
            {/* Capital Flow Lines */}
            <CapitalFlowLine
              from={{ x: 500, y: 100 }}
              to={{ x: 500, y: 180 }}
              status="complete"
              amount={47200000}
            />
            
            {stakeholders.filter(s => s.type !== 'fund' && s.type !== 'escrow').map(stakeholder => (
              <CapitalFlowLine
                key={stakeholder.id}
                from={{ x: 500, y: 220 }}
                to={stakeholder.position}
                status={stakeholder.status === 'paid' ? 'complete' : stakeholder.status === 'blocked' ? 'blocked' : 'flowing'}
                amount={stakeholder.amount}
              />
            ))}
            
            {/* Stakeholder Nodes */}
            {stakeholders.map(stakeholder => (
              <StakeholderNode
                key={stakeholder.id}
                stakeholder={stakeholder}
                isSelected={selectedStakeholder?.id === stakeholder.id}
                onClick={() => handleStakeholderClick(stakeholder)}
                hasDiscrepancy={discrepancies.some(d => d.stakeholderId === stakeholder.id)}
              />
            ))}
          </svg>
          
          {/* Capital Velocity Bar - Bottom */}
          <div className="absolute bottom-4 left-4 right-4">
            <CapitalVelocityBar
              released={releasedCapital}
              trapped={trappedCapital}
              total={totalCapital}
              blockerCount={blockers.length}
            />
          </div>
        </div>
        
        {/* Bottom Panels */}
        <div className="grid grid-cols-4 gap-4">
          {/* Blockers Panel */}
          <BlockersPanel
            blockers={blockers}
            onResolve={handleResolveBlocker}
            onResolveAll={handleResolveAllBlockers}
          />
          
          {/* NEWTON Activity Panel */}
          <NewtonActivityPanel activities={newtonActivities} />
          
          {/* ERS Panel */}
          <ExecutionReadinessScore
            score={ersScore}
            checklist={ersChecklist}
            onFixBlockers={handleResolveAllBlockers}
          />
          
          {/* Time Machine */}
          <TimeMachineSlider
            value={timeMachineValue}
            onChange={setTimeMachineValue}
            isTraditional={isTraditionalProcess}
            onToggle={() => setIsTraditionalProcess(!isTraditionalProcess)}
          />
        </div>
        
        {/* NEWTON Chat Panel */}
        <NewtonChatPanel
          isExpanded={newtonChatExpanded}
          onToggle={() => setNewtonChatExpanded(!newtonChatExpanded)}
          onSendMessage={handleNewtonMessage}
          suggestion={newtonSuggestion}
          onAcceptSuggestion={handleAcceptNewtonSuggestion}
        />
      </main>
      
      {/* Modals */}
      <AnimatePresence>
        {commandPaletteOpen && (
          <CommandPalette
            isOpen={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            onCommand={handleCommand}
          />
        )}
        
        {activeDiscrepancy && (
          <DiscrepancyModal
            discrepancy={activeDiscrepancy}
            onResolve={handleResolveDiscrepancy}
            onClose={() => setActiveDiscrepancy(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default PIVTGlass2;
