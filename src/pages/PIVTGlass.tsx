import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Types
interface Entity {
  id: string;
  name: string;
  type: 'deal' | 'stakeholder' | 'payment' | 'document' | 'agent' | 'fund' | 'escrow' | 'party' | 'problem';
  status: 'verified' | 'active' | 'pending' | 'blocked';
  amount?: number;
  x?: number;
  y?: number;
  connections?: string[];
}

interface WaterfallTier {
  id: string;
  name: string;
  amount: number;
  recipients: number;
  percentage: number;
  status: 'verified' | 'active' | 'pending' | 'blocked';
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  section: string;
}

// Icons
const Icons = {
  command: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" strokeWidth={1.5} /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6l4 2" /></svg>,
  deals: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>,
  waterfall: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
  stakeholders: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  documents: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  escrow: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
  approvals: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  payments: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  notifications: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>,
  messages: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>,
  timeline: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  reports: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  audit: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>,
  settings: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  search: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
  zoomIn: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>,
  zoomOut: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" /></svg>,
  expand: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>,
  universe: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  funds: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  moneyFlow: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
  problems: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  parties: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
  newDeal: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" /></svg>,
  upload: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>,
  help: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  review: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>,
};

// Navigation items for glass mode
const glassNavItems: NavItem[] = [
  { id: 'command', label: 'Command Center', icon: Icons.command, section: 'OPERATIONS' },
  { id: 'deals', label: 'Deals', icon: Icons.deals, badge: 3, section: 'OPERATIONS' },
  { id: 'waterfall', label: 'Waterfall', icon: Icons.waterfall, section: 'OPERATIONS' },
  { id: 'stakeholders', label: 'Stakeholders', icon: Icons.stakeholders, section: 'OPERATIONS' },
  { id: 'documents', label: 'Documents', icon: Icons.documents, section: 'OPERATIONS' },
  { id: 'escrow', label: 'Escrow', icon: Icons.escrow, section: 'OPERATIONS' },
  { id: 'approvals', label: 'Pending Approvals', icon: Icons.approvals, badge: 2, section: 'APPROVALS' },
  { id: 'paymentHistory', label: 'Payment History', icon: Icons.payments, section: 'APPROVALS' },
  { id: 'notifications', label: 'Notifications', icon: Icons.notifications, badge: 3, section: 'COMMUNICATION' },
  { id: 'messages', label: 'Messages', icon: Icons.messages, section: 'COMMUNICATION' },
  { id: 'timeline', label: 'Timeline', icon: Icons.timeline, section: 'COMMUNICATION' },
  { id: 'reports', label: 'Reports', icon: Icons.reports, section: 'REPORTS' },
  { id: 'audit', label: 'Audit Log', icon: Icons.audit, section: 'REPORTS' },
];

// Universe navigation items
const universeNavItems: NavItem[] = [
  { id: 'universe', label: 'Universe', icon: Icons.universe, section: 'NAVIGATION' },
  { id: 'funds', label: 'Funds', icon: Icons.funds, badge: 1, section: 'NAVIGATION' },
  { id: 'deals', label: 'Deals', icon: Icons.deals, badge: 1, section: 'NAVIGATION' },
  { id: 'parties', label: 'Parties', icon: Icons.parties, badge: 4, section: 'NAVIGATION' },
  { id: 'documents', label: 'Documents', icon: Icons.documents, badge: 4, section: 'NAVIGATION' },
  { id: 'moneyFlows', label: 'Money Flows', icon: Icons.moneyFlow, badge: 2, section: 'NAVIGATION' },
  { id: 'problems', label: 'Problems', icon: Icons.problems, badge: 2, section: 'NAVIGATION' },
  { id: 'newDeal', label: 'New Deal', icon: Icons.newDeal, section: 'QUICK ACTIONS' },
  { id: 'upload', label: 'Upload Documents', icon: Icons.upload, section: 'QUICK ACTIONS' },
  { id: 'review', label: 'Review Pending', icon: Icons.review, section: 'QUICK ACTIONS' },
  { id: 'reports', label: 'Reports', icon: Icons.reports, section: 'REPORTS' },
  { id: 'help', label: 'Help', icon: Icons.help, section: 'REPORTS' },
];

// Demo entities for ontology
const demoEntities: Entity[] = [
  { id: 'deal-1', name: 'Project ATLAS', type: 'deal', status: 'active', amount: 142500000, x: 500, y: 400 },
  { id: 'fund-1', name: 'Summit Fund IV', type: 'fund', status: 'verified', amount: 500000000, x: 500, y: 150, connections: ['deal-1'] },
  { id: 'sh-1', name: 'Apex Capital', type: 'stakeholder', status: 'verified', amount: 52000000, x: 280, y: 350, connections: ['deal-1'] },
  { id: 'sh-2', name: 'Meridian Partners', type: 'stakeholder', status: 'verified', amount: 38000000, x: 720, y: 350, connections: ['deal-1'] },
  { id: 'sh-3', name: 'Diligence Agent', type: 'agent', status: 'verified', x: 280, y: 450, connections: ['deal-1'] },
  { id: 'sh-4', name: 'Ironwood Holdings', type: 'stakeholder', status: 'pending', amount: 28500000, x: 350, y: 550, connections: ['deal-1'] },
  { id: 'sh-5', name: 'Acme Ventures', type: 'stakeholder', status: 'blocked', amount: 24000000, x: 650, y: 550, connections: ['deal-1'] },
  { id: 'pay-1', name: 'Preferred Equity', type: 'payment', status: 'pending', amount: 62000000, x: 500, y: 250, connections: ['deal-1'] },
  { id: 'pay-2', name: 'Secured Debt', type: 'payment', status: 'active', amount: 45000000, x: 380, y: 280, connections: ['deal-1'] },
  { id: 'pay-3', name: 'Transaction Fees', type: 'payment', status: 'verified', amount: 2500000, x: 620, y: 280, connections: ['deal-1'] },
  { id: 'pay-4', name: 'Main Escrow', type: 'escrow', status: 'verified', amount: 142500000, x: 500, y: 330, connections: ['deal-1', 'pay-1', 'pay-2', 'pay-3'] },
  { id: 'doc-1', name: 'Stock Purchase Agreement', type: 'document', status: 'verified', x: 720, y: 450, connections: ['deal-1'] },
  { id: 'doc-2', name: 'Escrow Agreement', type: 'document', status: 'verified', x: 750, y: 520, connections: ['deal-1', 'pay-4'] },
];

// Waterfall tiers
const waterfallTiers: WaterfallTier[] = [
  { id: 'tier-1', name: 'Escrow Holdback', amount: 14300000, recipients: 1, percentage: 10.0, status: 'verified' },
  { id: 'tier-2', name: 'Secured Debt', amount: 45000000, recipients: 1, percentage: 31.6, status: 'active' },
  { id: 'tier-3', name: 'Preferred Equity', amount: 62000000, recipients: 2, percentage: 43.5, status: 'active' },
  { id: 'tier-4', name: 'Common Equity', amount: 21300000, recipients: 3, percentage: 14.9, status: 'pending' },
];

// KYC Stats
const kycStats = { total: 6, verified: 3, pending: 2, failed: 1, flagged: 1, pep: 1 };

// Format currency
const formatCurrency = (amount: number): string => {
  if (amount >= 1000000000) return `$${(amount / 1000000000).toFixed(1)}B`;
  if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
  return `$${amount.toFixed(0)}`;
};

// Ontology Node Component
const OntologyNode: React.FC<{ entity: Entity; isSelected: boolean; onClick: () => void }> = ({ entity, isSelected, onClick }) => {
  const size = entity.type === 'deal' ? 80 : entity.type === 'fund' ? 70 : 50;
  const statusColor = entity.status === 'verified' ? '#10b981' : entity.status === 'active' ? '#06b6d4' : entity.status === 'pending' ? '#f59e0b' : '#ef4444';
  
  return (
    <motion.g initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} style={{ cursor: 'pointer' }} onClick={onClick}>
      <circle cx={entity.x} cy={entity.y} r={size / 2 + 8} fill="none" stroke={isSelected ? '#60a5fa' : 'transparent'} strokeWidth={2} />
      <defs>
        <radialGradient id={`grad-${entity.id}`} cx="30%" cy="30%">
          <stop offset="0%" stopColor={statusColor} stopOpacity="0.9" />
          <stop offset="100%" stopColor={statusColor} stopOpacity="0.6" />
        </radialGradient>
      </defs>
      <circle cx={entity.x} cy={entity.y} r={size / 2} fill={`url(#grad-${entity.id})`} stroke={statusColor} strokeWidth={3} />
      <foreignObject x={(entity.x || 0) - 10} y={(entity.y || 0) - 10} width={20} height={20} className="pointer-events-none">
        <div className="w-full h-full flex items-center justify-center text-white">
          {entity.type === 'deal' && <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /></svg>}
          {entity.type === 'stakeholder' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" strokeWidth={2} /></svg>}
          {entity.type === 'payment' && <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg>}
          {entity.type === 'document' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="12" height="16" rx="1" strokeWidth={2} /></svg>}
          {entity.type === 'agent' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" strokeWidth={2} /></svg>}
          {entity.type === 'fund' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" strokeWidth={2} /></svg>}
          {entity.type === 'escrow' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
        </div>
      </foreignObject>
      <text x={entity.x} y={(entity.y || 0) + size / 2 + 16} textAnchor="middle" className="fill-gray-300 text-xs font-medium" style={{ fontSize: '11px' }}>{entity.name}</text>
      {entity.amount && <text x={entity.x} y={(entity.y || 0) + size / 2 + 30} textAnchor="middle" className="fill-gray-500 text-xs" style={{ fontSize: '10px' }}>{formatCurrency(entity.amount)}</text>}
    </motion.g>
  );
};

// Waterfall Tier Component
const WaterfallTierRow: React.FC<{ tier: WaterfallTier; maxAmount: number }> = ({ tier, maxAmount }) => {
  const statusColor = tier.status === 'verified' ? 'bg-emerald-500' : tier.status === 'active' ? 'bg-cyan-500' : tier.status === 'pending' ? 'bg-amber-500' : 'bg-red-500';
  const barWidth = (tier.amount / maxAmount) * 100;
  
  return (
    <div className="py-4 border-b border-white/5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${statusColor}`} />
          <div>
            <div className="text-sm font-medium text-white">{tier.name}</div>
            <div className="text-xs text-gray-500">{tier.recipients} recipient(s)</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold text-white">{formatCurrency(tier.amount)}</div>
          <div className="text-xs text-gray-500">{tier.percentage.toFixed(1)}%</div>
        </div>
      </div>
      <div className="h-2 bg-white/5 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${barWidth}%` }} transition={{ duration: 0.5, delay: 0.1 }} className={`h-full ${statusColor} rounded-full`} />
      </div>
    </div>
  );
};

// KYC Stat Card
const KYCStatCard: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="bg-[#0d1321]/60 backdrop-blur-xl rounded-lg p-4 border border-white/5">
    <div className="text-xs text-gray-500 mb-1">{label}</div>
    <div className={`text-2xl font-bold ${color}`}>{value}</div>
  </div>
);

// Main Component
const PIVTGlass: React.FC = () => {
  const [activeNav, setActiveNav] = useState('deals');
  const [activeView, setActiveView] = useState<'ontology' | 'waterfall' | 'stakeholders' | 'universe'>('ontology');
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);
  const [zoom, setZoom] = useState(100);
  const [searchQuery, setSearchQuery] = useState('');
  const [entityFilters, setEntityFilters] = useState<string[]>(['deal', 'stakeholder', 'payment', 'document', 'agent']);
  const [fullOntology, setFullOntology] = useState(true);
  const [viewMode, setViewMode] = useState<'glass' | 'universe'>('glass');

  const filteredEntities = useMemo(() => demoEntities.filter(e => entityFilters.includes(e.type)), [entityFilters]);
  const toggleFilter = (type: string) => setEntityFilters(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  const navSections = useMemo(() => {
    const items = viewMode === 'universe' ? universeNavItems : glassNavItems;
    const sections: Record<string, NavItem[]> = {};
    items.forEach(item => { if (!sections[item.section]) sections[item.section] = []; sections[item.section].push(item); });
    return sections;
  }, [viewMode]);
  const stats = useMemo(() => ({ nodes: filteredEntities.length, connections: filteredEntities.reduce((acc, e) => acc + (e.connections?.length || 0), 0) }), [filteredEntities]);
  const maxWaterfallAmount = Math.max(...waterfallTiers.map(t => t.amount));

  const handleNavClick = (navId: string) => {
    setActiveNav(navId);
    if (navId === 'waterfall') setActiveView('waterfall');
    else if (navId === 'stakeholders') setActiveView('stakeholders');
    else if (navId === 'universe') { setViewMode('universe'); setActiveView('universe'); }
    else if (navId === 'deals' || navId === 'command') setActiveView('ontology');
  };

  return (
    <div className="min-h-screen bg-[#0a0f1a] text-white flex">
      {/* Left Sidebar */}
      <aside className="w-60 bg-[#0d1321]/80 backdrop-blur-xl border-r border-white/5 flex flex-col">
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-lg">P</div>
            <div>
              <div className="font-semibold text-white">PIVT</div>
              <div className="text-xs text-gray-500">{viewMode === 'universe' ? 'Universe' : 'Disbursement Platform'}</div>
            </div>
          </div>
        </div>

        <div className="p-3 border-b border-white/5">
          <div className="flex bg-white/5 rounded-lg p-1">
            <button onClick={() => { setViewMode('glass'); setActiveView('ontology'); }} className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === 'glass' ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-400 hover:text-white'}`}>Navigation</button>
            <button onClick={() => { setViewMode('universe'); setActiveView('universe'); }} className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${viewMode === 'universe' ? 'bg-cyan-500/20 text-cyan-400' : 'text-gray-400 hover:text-white'}`}>Entities</button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          {Object.entries(navSections).map(([section, items]) => (
            <div key={section} className="mb-4">
              <div className="px-4 mb-2 text-[10px] font-semibold text-gray-500 tracking-wider">{section}</div>
              {items.map(item => (
                <button key={item.id} onClick={() => handleNavClick(item.id)} className={`w-full px-4 py-2.5 flex items-center gap-3 text-sm transition-all ${activeNav === item.id ? 'bg-white/10 text-white border-l-2 border-cyan-400' : 'text-gray-400 hover:bg-white/5 hover:text-white border-l-2 border-transparent'}`}>
                  <span className={activeNav === item.id ? 'text-cyan-400' : ''}>{item.icon}</span>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge && <span className={`px-1.5 py-0.5 text-xs rounded-full ${activeNav === item.id ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/10 text-gray-400'}`}>{item.badge}</span>}
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5">
          <button className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-gray-400 hover:bg-white/5 hover:text-white rounded-lg transition-all">{Icons.settings}<span>Settings</span></button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-[#0d1321]/60 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <input type="text" placeholder="Search deals, stakeholders..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-72 h-9 pl-10 pr-4 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20" />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{Icons.search}</div>
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] text-gray-500 bg-white/5 rounded border border-white/10">⌘K</kbd>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setFullOntology(!fullOntology)} className={`px-3 py-1.5 rounded-full text-sm font-medium flex items-center gap-2 transition-all ${fullOntology ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              Full Ontology<span className="px-1.5 py-0.5 bg-white/20 rounded text-xs">40</span>
            </button>
            <button className="relative p-2 text-gray-400 hover:text-white transition-colors">{Icons.notifications}<span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" /></button>
            <button className="p-2 text-gray-400 hover:text-white transition-colors">{Icons.settings}</button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-emerald-500 flex items-center justify-center text-sm font-semibold">SC</div>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <AnimatePresence mode="wait">
            {activeView === 'ontology' && (
              <motion.div key="ontology" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 relative">
                <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <input type="text" placeholder="Search ontology..." className="w-56 h-9 pl-10 pr-4 bg-[#0d1321]/80 backdrop-blur-xl border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500/50" />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">{Icons.search}</div>
                    </div>
                    <div className="flex items-center gap-2 bg-[#0d1321]/80 backdrop-blur-xl rounded-lg p-1 border border-white/10">
                      {['deal', 'stakeholder', 'payment', 'document', 'agent'].map(type => (
                        <button key={type} onClick={() => toggleFilter(type)} className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${entityFilters.includes(type) ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                          <span className={`w-2 h-2 rounded-full ${type === 'deal' ? 'bg-cyan-500' : type === 'stakeholder' ? 'bg-emerald-500' : type === 'payment' ? 'bg-amber-500' : type === 'document' ? 'bg-purple-500' : 'bg-blue-500'}`} />{type}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-[#0d1321]/80 backdrop-blur-xl rounded-lg p-1 border border-white/10">
                    <button onClick={() => setZoom(Math.max(50, zoom - 10))} className="p-1.5 text-gray-400 hover:text-white transition-colors">{Icons.zoomOut}</button>
                    <span className="px-2 text-xs text-gray-400 min-w-[40px] text-center">{zoom}%</span>
                    <button onClick={() => setZoom(Math.min(150, zoom + 10))} className="p-1.5 text-gray-400 hover:text-white transition-colors">{Icons.zoomIn}</button>
                    <div className="w-px h-4 bg-white/10" />
                    <button className="p-1.5 text-gray-400 hover:text-white transition-colors">{Icons.expand}</button>
                  </div>
                </div>
                <svg className="w-full h-full" style={{ background: 'radial-gradient(circle at 50% 50%, #0d1321 0%, #0a0f1a 100%)' }}>
                  <defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" /></pattern></defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  <g className="connections">
                    {filteredEntities.map(entity => entity.connections?.map(targetId => {
                      const target = filteredEntities.find(e => e.id === targetId);
                      if (!target || !entity.x || !entity.y || !target.x || !target.y) return null;
                      return <line key={`${entity.id}-${targetId}`} x1={entity.x} y1={entity.y} x2={target.x} y2={target.y} stroke="rgba(255,255,255,0.1)" strokeWidth={1} strokeDasharray="4 4" />;
                    }))}
                  </g>
                  <g className="nodes" transform={`scale(${zoom / 100})`} style={{ transformOrigin: 'center' }}>
                    {filteredEntities.map(entity => <OntologyNode key={entity.id} entity={entity} isSelected={selectedEntity?.id === entity.id} onClick={() => setSelectedEntity(entity)} />)}
                  </g>
                </svg>
                <div className="absolute bottom-4 left-4 bg-[#0d1321]/90 backdrop-blur-xl rounded-lg p-4 border border-white/10">
                  <div className="text-xs font-semibold text-gray-400 mb-3">LEGEND</div>
                  <div className="space-y-2">
                    {[{ color: 'bg-emerald-500', label: 'Verified / Complete' }, { color: 'bg-cyan-500', label: 'Active / Ready' }, { color: 'bg-amber-500', label: 'Pending' }, { color: 'bg-red-500', label: 'Blocked' }].map(item => (
                      <div key={item.label} className="flex items-center gap-2"><span className={`w-3 h-3 rounded-full ${item.color}`} /><span className="text-xs text-gray-400">{item.label}</span></div>
                    ))}
                  </div>
                </div>
                <div className="absolute top-20 right-4 bg-[#0d1321]/90 backdrop-blur-xl rounded-lg p-4 border border-white/10">
                  <div className="text-xs font-semibold text-gray-400 mb-3">ONTOLOGY STATS</div>
                  <div className="space-y-2">
                    <div className="text-sm text-gray-400">{stats.nodes} nodes</div>
                    <div className="text-sm text-gray-400">{stats.connections} connections</div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeView === 'waterfall' && (
              <motion.div key="waterfall" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 p-6 overflow-auto">
                <div className="flex gap-6">
                  <div className="flex-1">
                    <div className="text-sm text-gray-500 mb-2">Payment flow ontology for atlas</div>
                    <div className="text-right text-2xl font-bold text-white mb-6">{formatCurrency(142500000)}</div>
                    <div className="bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 p-6">
                      <div className="text-xs text-gray-500 mb-4">PAYMENT FLOW GRAPH</div>
                      <div className="flex justify-center mb-8">
                        <div className="bg-gradient-to-br from-cyan-500/20 to-cyan-600/20 border border-cyan-500/30 rounded-xl p-6 text-center">
                          <div className="text-xs text-gray-400 mb-1">Deal Consideration</div>
                          <div className="text-3xl font-bold text-white mb-1">{formatCurrency(142500000)}</div>
                          <div className="text-sm text-cyan-400">Project ATLAS</div>
                        </div>
                      </div>
                      <div className="space-y-0">{waterfallTiers.map(tier => <WaterfallTierRow key={tier.id} tier={tier} maxAmount={maxWaterfallAmount} />)}</div>
                    </div>
                  </div>
                  <div className="w-80 space-y-4">
                    <div className="bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 p-4">
                      <div className="text-xs font-semibold text-gray-400 mb-3">LEGEND</div>
                      <div className="space-y-2">
                        {[{ color: 'bg-emerald-500', label: 'Complete / Verified' }, { color: 'bg-cyan-500', label: 'Ready to Execute' }, { color: 'bg-amber-500', label: 'Pending Verification' }, { color: 'bg-red-500', label: 'Blocked / Failed' }].map(item => (
                          <div key={item.label} className="flex items-center gap-2"><span className={`w-3 h-3 rounded-full ${item.color}`} /><span className="text-xs text-gray-400">{item.label}</span></div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 p-4">
                      <div className="text-xs font-semibold text-gray-400 mb-3">DISTRIBUTION STATS</div>
                      <div className="space-y-3">
                        <div className="flex justify-between"><span className="text-sm text-gray-400">Total Tiers</span><span className="text-sm text-white">4</span></div>
                        <div className="flex justify-between"><span className="text-sm text-gray-400">Total Recipients</span><span className="text-sm text-white">7</span></div>
                        <div className="flex justify-between"><span className="text-sm text-gray-400">Ready to Disburse</span><span className="text-sm text-emerald-400">{formatCurrency(121300000)}</span></div>
                        <div className="flex justify-between"><span className="text-sm text-gray-400">Pending KYC</span><span className="text-sm text-amber-400">2</span></div>
                      </div>
                    </div>
                    <div className="bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 p-4">
                      <div className="text-xs font-semibold text-gray-400 mb-3">QUICK ACTIONS</div>
                      <div className="space-y-2">
                        <button className="w-full py-2 px-4 bg-gradient-to-r from-cyan-500 to-emerald-500 text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity">View Full Ontology Graph</button>
                        <button className="w-full py-2 px-4 bg-white/5 text-gray-300 text-sm font-medium rounded-lg hover:bg-white/10 transition-colors border border-white/10">Export Waterfall Report</button>
                        <button className="w-full py-2 px-4 bg-white/5 text-gray-300 text-sm font-medium rounded-lg hover:bg-white/10 transition-colors border border-white/10">Run Compliance Check</button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeView === 'stakeholders' && (
              <motion.div key="stakeholders" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 p-6 overflow-auto">
                <div className="text-sm text-gray-500 mb-4">KYC & Compliance ontology for atlas</div>
                <div className="grid grid-cols-6 gap-4 mb-6">
                  <KYCStatCard label="Total" value={kycStats.total} color="text-white" />
                  <KYCStatCard label="Verified" value={kycStats.verified} color="text-emerald-400" />
                  <KYCStatCard label="Pending" value={kycStats.pending} color="text-amber-400" />
                  <KYCStatCard label="Failed" value={kycStats.failed} color="text-red-400" />
                  <KYCStatCard label="Flagged" value={kycStats.flagged} color="text-orange-400" />
                  <KYCStatCard label="PEP" value={kycStats.pep} color="text-purple-400" />
                </div>
                <div className="flex gap-6">
                  <div className="flex-1 bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 p-6 min-h-[400px] relative">
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                        <div className="text-center"><div className="text-xs text-white/80">ATLAS</div><div className="flex items-center gap-1 mt-1"><span className="w-2 h-2 rounded-full bg-cyan-300" /><span className="w-2 h-2 rounded-full bg-emerald-400" /></div></div>
                      </div>
                      <div className="text-center mt-2 text-xs text-gray-400">7 Recipients</div>
                    </div>
                    <svg className="absolute inset-0 w-full h-full pointer-events-none">
                      <line x1="50%" y1="50%" x2="20%" y2="20%" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      <line x1="50%" y1="50%" x2="80%" y2="20%" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      <line x1="50%" y1="50%" x2="20%" y2="80%" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      <line x1="50%" y1="50%" x2="80%" y2="80%" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      <line x1="50%" y1="50%" x2="10%" y2="50%" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                      <line x1="50%" y1="50%" x2="90%" y2="50%" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                    </svg>
                    <div className="absolute top-[15%] left-[15%] w-8 h-8 rounded-full bg-emerald-500 border-2 border-emerald-400 flex items-center justify-center"><span className="text-xs">✓</span></div>
                    <div className="absolute top-[15%] right-[15%] w-8 h-8 rounded-full bg-emerald-500 border-2 border-emerald-400 flex items-center justify-center"><span className="text-xs">✓</span></div>
                    <div className="absolute bottom-[15%] left-[15%] w-8 h-8 rounded-full bg-amber-500 border-2 border-amber-400 flex items-center justify-center"><span className="text-xs">⏳</span></div>
                    <div className="absolute bottom-[15%] right-[15%] w-8 h-8 rounded-full bg-red-500 border-2 border-red-400 flex items-center justify-center"><span className="text-xs">✗</span></div>
                    <div className="absolute top-[50%] left-[5%] transform -translate-y-1/2 w-8 h-8 rounded-full bg-emerald-500 border-2 border-emerald-400 flex items-center justify-center"><span className="text-xs">✓</span></div>
                    <div className="absolute top-[50%] right-[5%] transform -translate-y-1/2 w-8 h-8 rounded-full bg-amber-500 border-2 border-amber-400 flex items-center justify-center"><span className="text-xs">⏳</span></div>
                  </div>
                  <div className="w-64 bg-[#0d1321]/60 backdrop-blur-xl rounded-xl border border-white/5 p-4">
                    <div className="text-xs font-semibold text-gray-400 mb-4">LEGEND</div>
                    <div className="mb-4">
                      <div className="text-xs text-gray-500 mb-2">Stakeholder Types</div>
                      <div className="space-y-2">
                        {[{ icon: '◉', label: 'Investor' }, { icon: '●', label: 'Founder' }, { icon: '○', label: 'Individual' }, { icon: '◈', label: 'Entity' }, { icon: '◇', label: 'Advisor' }].map(item => (
                          <div key={item.label} className="flex items-center gap-2"><span className="text-gray-400">{item.icon}</span><span className="text-xs text-gray-400">{item.label}</span></div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-2">KYC Status</div>
                      <div className="space-y-2">
                        {[{ color: 'bg-emerald-500', label: 'Verified' }, { color: 'bg-cyan-500', label: 'In Review' }, { color: 'bg-amber-500', label: 'Pending' }, { color: 'bg-red-500', label: 'Failed' }].map(item => (
                          <div key={item.label} className="flex items-center gap-2"><span className={`w-3 h-3 rounded-full ${item.color}`} /><span className="text-xs text-gray-400">{item.label}</span></div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeView === 'universe' && (
              <motion.div key="universe" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 relative overflow-hidden" style={{ background: 'radial-gradient(circle at 50% 50%, #0d1321 0%, #0a0f1a 100%)' }}>
                <svg className="w-full h-full">
                  <defs><pattern id="universe-grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="1" /></pattern></defs>
                  <rect width="100%" height="100%" fill="url(#universe-grid)" />
                  
                  {/* Fund Node */}
                  <g transform="translate(500, 100)">
                    <rect x="-80" y="-30" width="160" height="80" rx="8" fill="#0d1321" stroke="#10b981" strokeWidth="2" />
                    <text x="0" y="-10" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '10px' }}>FUND</text>
                    <text x="0" y="10" textAnchor="middle" className="fill-white" style={{ fontSize: '14px', fontWeight: 500 }}>Summit Fund IV</text>
                    <text x="-40" y="35" textAnchor="middle" className="fill-gray-400" style={{ fontSize: '10px' }}>$500.0M</text>
                    <text x="40" y="35" textAnchor="middle" className="fill-cyan-400" style={{ fontSize: '10px' }}>$350.0M</text>
                  </g>

                  <line x1="500" y1="170" x2="500" y2="220" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />

                  {/* Deal Node */}
                  <g transform="translate(500, 320)">
                    <rect x="-120" y="-80" width="240" height="160" rx="8" fill="#0d1321" stroke="#f59e0b" strokeWidth="2" />
                    <text x="0" y="-60" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '10px' }}>CLOSING</text>
                    <text x="0" y="-40" textAnchor="middle" className="fill-white" style={{ fontSize: '16px', fontWeight: 600 }}>CloudMatrix Acquisition</text>
                    <text x="0" y="-10" textAnchor="middle" className="fill-white" style={{ fontSize: '24px', fontWeight: 700 }}>$125,000,000</text>
                    <rect x="-80" y="20" width="50" height="30" rx="4" fill="rgba(255,255,255,0.05)" />
                    <text x="-55" y="32" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Parties</text>
                    <text x="-55" y="45" textAnchor="middle" className="fill-white" style={{ fontSize: '12px' }}>4</text>
                    <rect x="-20" y="20" width="50" height="30" rx="4" fill="rgba(255,255,255,0.05)" />
                    <text x="5" y="32" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Docs</text>
                    <text x="5" y="45" textAnchor="middle" className="fill-white" style={{ fontSize: '12px' }}>12</text>
                    <rect x="40" y="20" width="50" height="30" rx="4" fill="rgba(255,255,255,0.05)" />
                    <text x="65" y="32" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Issues</text>
                    <text x="65" y="45" textAnchor="middle" className="fill-white" style={{ fontSize: '12px' }}>3</text>
                    <rect x="-80" y="60" width="160" height="4" rx="2" fill="rgba(255,255,255,0.1)" />
                    <rect x="-80" y="60" width="115" height="4" rx="2" fill="#f59e0b" />
                    <text x="90" y="65" className="fill-gray-400" style={{ fontSize: '10px' }}>72%</text>
                  </g>

                  {/* Party Nodes */}
                  <g transform="translate(200, 350)">
                    <rect x="-70" y="-35" width="140" height="70" rx="6" fill="#0d1321" stroke="#10b981" strokeWidth="1.5" />
                    <rect x="-70" y="-35" width="50" height="16" rx="3" fill="#10b981" />
                    <text x="-45" y="-23" textAnchor="middle" className="fill-white" style={{ fontSize: '9px', fontWeight: 500 }}>BUYER</text>
                    <text x="0" y="0" textAnchor="middle" className="fill-white" style={{ fontSize: '12px', fontWeight: 500 }}>Summit Partners</text>
                    <text x="0" y="15" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>✓ KYC  ✓ Bank  ✓ Signer</text>
                  </g>

                  <g transform="translate(350, 450)">
                    <rect x="-70" y="-35" width="140" height="70" rx="6" fill="#0d1321" stroke="#06b6d4" strokeWidth="1.5" />
                    <rect x="-70" y="-35" width="50" height="16" rx="3" fill="#06b6d4" />
                    <text x="-45" y="-23" textAnchor="middle" className="fill-white" style={{ fontSize: '9px', fontWeight: 500 }}>SELLER</text>
                    <text x="0" y="0" textAnchor="middle" className="fill-white" style={{ fontSize: '12px', fontWeight: 500 }}>CloudMatrix Inc.</text>
                    <text x="0" y="15" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>✓ KYC  ✓ Bank  ✓ Signer</text>
                  </g>

                  <g transform="translate(650, 350)">
                    <rect x="-70" y="-35" width="140" height="70" rx="6" fill="#0d1321" stroke="#10b981" strokeWidth="1.5" />
                    <rect x="-70" y="-35" width="55" height="16" rx="3" fill="#10b981" />
                    <text x="-42" y="-23" textAnchor="middle" className="fill-white" style={{ fontSize: '9px', fontWeight: 500 }}>ESCROW</text>
                    <text x="0" y="0" textAnchor="middle" className="fill-white" style={{ fontSize: '12px', fontWeight: 500 }}>First Republic Bank</text>
                    <text x="0" y="15" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>✓ KYC  ✓ Bank  ✓ Signer</text>
                  </g>

                  <g transform="translate(800, 350)">
                    <rect x="-70" y="-35" width="140" height="70" rx="6" fill="#0d1321" stroke="#f59e0b" strokeWidth="1.5" />
                    <rect x="-70" y="-35" width="85" height="16" rx="3" fill="#f59e0b" />
                    <text x="-28" y="-23" textAnchor="middle" className="fill-white" style={{ fontSize: '9px', fontWeight: 500 }}>BUYER COUNSEL</text>
                    <text x="0" y="0" textAnchor="middle" className="fill-white" style={{ fontSize: '12px', fontWeight: 500 }}>Kirkland & Ellis</text>
                    <text x="0" y="15" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>✓ KYC  ○ Bank  ✓ Signer</text>
                  </g>

                  {/* Money Flow */}
                  <g transform="translate(250, 520)">
                    <rect x="-60" y="-25" width="120" height="50" rx="6" fill="#0d1321" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 2" />
                    <text x="-40" y="-8" className="fill-amber-500" style={{ fontSize: '9px' }}>$ PURCHASE PRICE</text>
                    <text x="0" y="10" textAnchor="middle" className="fill-white" style={{ fontSize: '16px', fontWeight: 700 }}>$112.5M</text>
                  </g>

                  <g transform="translate(400, 560)">
                    <rect x="-60" y="-25" width="120" height="50" rx="6" fill="#0d1321" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 2" />
                    <text x="-35" y="-8" className="fill-emerald-500" style={{ fontSize: '9px' }}>$ ESCROW DEPOSIT</text>
                    <text x="0" y="10" textAnchor="middle" className="fill-white" style={{ fontSize: '16px', fontWeight: 700 }}>$12.5M</text>
                  </g>

                  {/* Documents */}
                  <g transform="translate(550, 520)">
                    <rect x="-55" y="-25" width="110" height="50" rx="4" fill="#0d1321" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                    <text x="0" y="-8" textAnchor="middle" className="fill-white" style={{ fontSize: '10px' }}>Stock Purchase Agmt</text>
                    <text x="0" y="8" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Confidence: 98%</text>
                  </g>

                  <g transform="translate(700, 520)">
                    <rect x="-55" y="-25" width="110" height="50" rx="4" fill="#0d1321" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                    <text x="0" y="-8" textAnchor="middle" className="fill-white" style={{ fontSize: '10px' }}>Escrow Agreement</text>
                    <text x="0" y="8" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Confidence: 94%</text>
                  </g>

                  {/* Problems Panel */}
                  <g transform="translate(900, 450)">
                    <rect x="-80" y="-100" width="160" height="200" rx="6" fill="#0d1321" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
                    <rect x="-70" y="-90" width="140" height="55" rx="4" fill="rgba(239,68,68,0.1)" stroke="#ef4444" strokeWidth="1" />
                    <rect x="-70" y="-90" width="35" height="14" rx="2" fill="#ef4444" />
                    <text x="-52" y="-80" className="fill-white" style={{ fontSize: '8px', fontWeight: 500 }}>HIGH</text>
                    <text x="0" y="-65" textAnchor="middle" className="fill-white" style={{ fontSize: '10px', fontWeight: 500 }}>Purchase Price Mismatch</text>
                    <text x="0" y="-50" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Payment amount may be incorrect</text>
                    
                    <rect x="-70" y="-25" width="140" height="55" rx="4" fill="rgba(239,68,68,0.1)" stroke="#ef4444" strokeWidth="1" />
                    <rect x="-70" y="-25" width="55" height="14" rx="2" fill="#ef4444" />
                    <text x="-42" y="-15" className="fill-white" style={{ fontSize: '8px', fontWeight: 500 }}>CRITICAL</text>
                    <text x="0" y="0" textAnchor="middle" className="fill-white" style={{ fontSize: '10px', fontWeight: 500 }}>Account Number Mismatch</text>
                    <text x="0" y="15" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Wire may fail or go to wrong account</text>
                    
                    <rect x="-70" y="40" width="140" height="45" rx="4" fill="rgba(245,158,11,0.1)" stroke="#f59e0b" strokeWidth="1" />
                    <rect x="-70" y="40" width="50" height="14" rx="2" fill="#f59e0b" />
                    <text x="-45" y="50" className="fill-white" style={{ fontSize: '8px', fontWeight: 500 }}>MEDIUM</text>
                    <text x="0" y="65" textAnchor="middle" className="fill-white" style={{ fontSize: '10px', fontWeight: 500 }}>Closing Date Conflict</text>
                    <text x="0" y="80" textAnchor="middle" className="fill-gray-500" style={{ fontSize: '9px' }}>Timeline uncertainty</text>
                  </g>

                  {/* Connection lines */}
                  <path d="M 380 320 L 270 350" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4 2" />
                  <path d="M 380 360 L 350 415" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4 2" />
                  <path d="M 620 320 L 650 315" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4 2" />
                  <path d="M 620 360 L 730 350" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4 2" />
                </svg>

                <div className="absolute bottom-4 left-4 flex items-center gap-3 bg-[#0d1321]/90 backdrop-blur-xl rounded-lg px-3 py-2 border border-white/10">
                  <span className="text-xs text-gray-400">Zoom:</span>
                  <span className="text-sm text-white font-medium">Deal</span>
                  <span className="text-xs text-gray-500">(64%)</span>
                </div>

                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-4 bg-[#0d1321]/90 backdrop-blur-xl rounded-lg px-4 py-2 border border-white/10">
                  <div className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded border border-white/20 text-gray-400">⌘K</kbd><span className="text-xs text-gray-500">Search</span></div>
                  <div className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded border border-white/20 text-gray-400">Space</kbd><span className="text-xs text-gray-500">X-Ray</span></div>
                  <div className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 text-[10px] bg-white/10 rounded border border-white/20 text-gray-400">0</kbd><span className="text-xs text-gray-500">Fit</span></div>
                </div>

                <div className="absolute bottom-4 right-4 w-40 h-32 bg-[#0d1321]/90 backdrop-blur-xl rounded-lg border border-white/10 p-2">
                  <div className="w-full h-full relative">
                    <div className="absolute top-1/4 left-1/2 transform -translate-x-1/2 w-8 h-4 border border-white/30 rounded-sm" />
                    <div className="absolute top-1/2 left-1/4 w-4 h-3 border border-white/20 rounded-sm" />
                    <div className="absolute top-1/2 right-1/4 w-4 h-3 border border-white/20 rounded-sm" />
                    <div className="absolute top-1/3 left-1/3 w-12 h-8 border-2 border-cyan-500/50 rounded-sm bg-cyan-500/10" />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="h-8 bg-[#0d1321]/80 backdrop-blur-xl border-t border-white/5 flex items-center justify-between px-4 text-xs">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" /><span className="text-gray-400">Compliance Agent: Monitoring 3 deals...</span></div>
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500" /><span className="text-gray-400">Ledger Agent: Reconciled daily position</span></div>
          </div>
          <div className="flex items-center gap-4 text-gray-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Demo Mode</span>
            <button className="p-1 hover:text-white transition-colors">{Icons.settings}</button>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default PIVTGlass;
