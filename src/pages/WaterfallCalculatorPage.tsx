/**
 * PIVT Waterfall Calculator Page
 * Real-time waterfall calculation with step-by-step details and full lineage
 * Every calculation step is clickable with drill-down to source data
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calculator, DollarSign, TrendingUp, TrendingDown, Layers, Users,
  ChevronRight, ChevronDown, Eye, Download, RefreshCw, Play,
  AlertTriangle, CheckCircle, Info, X, ArrowRight, ArrowDown,
  FileText, Hash, Percent, Clock, GitBranch, Lock, Unlock,
  Edit, Copy, ExternalLink, BarChart3, PieChart, Table,
  Zap, Target, Shield, Building, User, Settings, Filter
} from 'lucide-react';

// Types
interface WaterfallStep {
  id: string;
  name: string;
  type: 'liquidation_pref' | 'participation' | 'conversion' | 'common_distribution' | 'carve_out' | 'escrow' | 'expense';
  shareClass?: string;
  priority: number;
  inputAmount: number;
  outputAmount: number;
  recipients: WaterfallRecipient[];
  formula: string;
  lineage: LineageItem[];
  isExpanded?: boolean;
}

interface WaterfallRecipient {
  id: string;
  name: string;
  type: string;
  shares: number;
  percentage: number;
  amount: number;
  perShareAmount: number;
}

interface LineageItem {
  id: string;
  source: string;
  field: string;
  value: string | number;
  document?: string;
  cell?: string;
}

interface WaterfallScenario {
  id: string;
  name: string;
  exitValue: number;
  isActive: boolean;
}

// Demo data
const SCENARIOS: WaterfallScenario[] = [
  { id: 's1', name: 'Base Case', exitValue: 120000000, isActive: true },
  { id: 's2', name: 'Downside', exitValue: 60000000, isActive: false },
  { id: 's3', name: 'Upside', exitValue: 200000000, isActive: false },
];

const generateWaterfallSteps = (exitValue: number): WaterfallStep[] => {
  let remaining = exitValue;
  const steps: WaterfallStep[] = [];

  // Transaction Expenses
  const expenses = 3500000;
  remaining -= expenses;
  steps.push({
    id: 'step-0',
    name: 'Transaction Expenses',
    type: 'expense',
    priority: 0,
    inputAmount: exitValue,
    outputAmount: remaining,
    formula: `Exit Value ($${(exitValue/1e6).toFixed(1)}M) - Expenses ($${(expenses/1e6).toFixed(1)}M)`,
    recipients: [
      { id: 'r0-1', name: 'Legal Fees', type: 'expense', shares: 0, percentage: 0, amount: 1500000, perShareAmount: 0 },
      { id: 'r0-2', name: 'Investment Banking', type: 'expense', shares: 0, percentage: 0, amount: 1500000, perShareAmount: 0 },
      { id: 'r0-3', name: 'Accounting', type: 'expense', shares: 0, percentage: 0, amount: 500000, perShareAmount: 0 },
    ],
    lineage: [
      { id: 'l0-1', source: 'Funds Flow v3', field: 'Legal Fees', value: 1500000, document: 'Funds_Flow_Final.xlsx', cell: 'B15' },
      { id: 'l0-2', source: 'Engagement Letter', field: 'IB Fee', value: 1500000, document: 'GS_Engagement.pdf', cell: 'Page 3' },
    ],
  });

  // Escrow Holdback
  const escrow = 5000000;
  remaining -= escrow;
  steps.push({
    id: 'step-1',
    name: 'Escrow Holdback',
    type: 'escrow',
    priority: 1,
    inputAmount: remaining + escrow,
    outputAmount: remaining,
    formula: `Net Proceeds ($${((remaining + escrow)/1e6).toFixed(1)}M) - Escrow ($${(escrow/1e6).toFixed(1)}M)`,
    recipients: [
      { id: 'r1-1', name: 'Indemnity Escrow', type: 'escrow', shares: 0, percentage: 0, amount: 3500000, perShareAmount: 0 },
      { id: 'r1-2', name: 'Working Capital Escrow', type: 'escrow', shares: 0, percentage: 0, amount: 1500000, perShareAmount: 0 },
    ],
    lineage: [
      { id: 'l1-1', source: 'SPA', field: 'Indemnity Escrow', value: 3500000, document: 'SPA_Executed.pdf', cell: 'Section 8.1' },
      { id: 'l1-2', source: 'SPA', field: 'WC Escrow', value: 1500000, document: 'SPA_Executed.pdf', cell: 'Section 8.2' },
    ],
  });

  // Series B Liquidation Preference
  const seriesBLiqPref = Math.min(27000000, remaining);
  remaining -= seriesBLiqPref;
  steps.push({
    id: 'step-2',
    name: 'Series B Liquidation Preference',
    type: 'liquidation_pref',
    shareClass: 'Series B Preferred',
    priority: 2,
    inputAmount: remaining + seriesBLiqPref,
    outputAmount: remaining,
    formula: `MIN(Remaining ($${((remaining + seriesBLiqPref)/1e6).toFixed(1)}M), Liq Pref ($27.0M)) = $${(seriesBLiqPref/1e6).toFixed(1)}M`,
    recipients: [
      { id: 'r2-1', name: 'Sequoia Capital Fund XV', type: 'investor_institutional', shares: 1200000, percentage: 66.67, amount: seriesBLiqPref * 0.6667, perShareAmount: seriesBLiqPref * 0.6667 / 1200000 },
      { id: 'r2-2', name: 'Greylock Partners', type: 'investor_institutional', shares: 600000, percentage: 33.33, amount: seriesBLiqPref * 0.3333, perShareAmount: seriesBLiqPref * 0.3333 / 600000 },
    ],
    lineage: [
      { id: 'l2-1', source: 'Series B Term Sheet', field: 'Liq Pref', value: '1x Non-Participating', document: 'SeriesB_TermSheet.pdf', cell: 'Section 2' },
      { id: 'l2-2', source: 'Cap Table', field: 'Series B Shares', value: 1800000, document: 'CapTable_Q4.xlsx', cell: 'C15' },
    ],
  });

  // Series A Liquidation Preference
  const seriesALiqPref = Math.min(17600000, remaining);
  remaining -= seriesALiqPref;
  steps.push({
    id: 'step-3',
    name: 'Series A Liquidation Preference',
    type: 'liquidation_pref',
    shareClass: 'Series A Preferred',
    priority: 3,
    inputAmount: remaining + seriesALiqPref,
    outputAmount: remaining,
    formula: `MIN(Remaining ($${((remaining + seriesALiqPref)/1e6).toFixed(1)}M), Liq Pref ($17.6M)) = $${(seriesALiqPref/1e6).toFixed(1)}M`,
    recipients: [
      { id: 'r3-1', name: 'Andreessen Horowitz', type: 'investor_institutional', shares: 1000000, percentage: 45.45, amount: seriesALiqPref * 0.4545, perShareAmount: seriesALiqPref * 0.4545 / 1000000 },
      { id: 'r3-2', name: 'Accel Partners XII', type: 'investor_institutional', shares: 800000, percentage: 36.36, amount: seriesALiqPref * 0.3636, perShareAmount: seriesALiqPref * 0.3636 / 800000 },
      { id: 'r3-3', name: 'TechVentures LLC', type: 'entity', shares: 400000, percentage: 18.18, amount: seriesALiqPref * 0.1818, perShareAmount: seriesALiqPref * 0.1818 / 400000 },
    ],
    lineage: [
      { id: 'l3-1', source: 'Series A Term Sheet', field: 'Liq Pref', value: '1x Participating', document: 'SeriesA_TermSheet.pdf', cell: 'Section 2' },
      { id: 'l3-2', source: 'Cap Table', field: 'Series A Shares', value: 2200000, document: 'CapTable_Q4.xlsx', cell: 'C10' },
    ],
  });

  // Series A Participation (if participating preferred)
  const totalCommonEquivalent = 4500000 + 2200000; // Common + Series A converted
  const seriesAParticipation = remaining * (2200000 / totalCommonEquivalent);
  remaining -= seriesAParticipation;
  steps.push({
    id: 'step-4',
    name: 'Series A Participation',
    type: 'participation',
    shareClass: 'Series A Preferred',
    priority: 4,
    inputAmount: remaining + seriesAParticipation,
    outputAmount: remaining,
    formula: `Remaining ($${((remaining + seriesAParticipation)/1e6).toFixed(1)}M) × (Series A Shares / Total) = $${(seriesAParticipation/1e6).toFixed(1)}M`,
    recipients: [
      { id: 'r4-1', name: 'Andreessen Horowitz', type: 'investor_institutional', shares: 1000000, percentage: 45.45, amount: seriesAParticipation * 0.4545, perShareAmount: seriesAParticipation * 0.4545 / 1000000 },
      { id: 'r4-2', name: 'Accel Partners XII', type: 'investor_institutional', shares: 800000, percentage: 36.36, amount: seriesAParticipation * 0.3636, perShareAmount: seriesAParticipation * 0.3636 / 800000 },
      { id: 'r4-3', name: 'TechVentures LLC', type: 'entity', shares: 400000, percentage: 18.18, amount: seriesAParticipation * 0.1818, perShareAmount: seriesAParticipation * 0.1818 / 400000 },
    ],
    lineage: [
      { id: 'l4-1', source: 'Series A Term Sheet', field: 'Participation', value: 'Full Participating', document: 'SeriesA_TermSheet.pdf', cell: 'Section 2.3' },
    ],
  });

  // Common Stock Distribution
  const commonDistribution = remaining;
  steps.push({
    id: 'step-5',
    name: 'Common Stock Distribution',
    type: 'common_distribution',
    shareClass: 'Common Stock',
    priority: 5,
    inputAmount: remaining,
    outputAmount: 0,
    formula: `Remaining ($${(remaining/1e6).toFixed(1)}M) distributed pro-rata to Common holders`,
    recipients: [
      { id: 'r5-1', name: 'Sarah Chen', type: 'founder', shares: 2500000, percentage: 55.56, amount: commonDistribution * 0.5556, perShareAmount: commonDistribution * 0.5556 / 2500000 },
      { id: 'r5-2', name: 'Michael Rodriguez', type: 'founder', shares: 2000000, percentage: 44.44, amount: commonDistribution * 0.4444, perShareAmount: commonDistribution * 0.4444 / 2000000 },
    ],
    lineage: [
      { id: 'l5-1', source: 'Cap Table', field: 'Common Shares', value: 4500000, document: 'CapTable_Q4.xlsx', cell: 'C5:C8' },
    ],
  });

  return steps;
};

export default function WaterfallCalculatorPage() {
  const [scenarios, setScenarios] = useState(SCENARIOS);
  const [activeScenario, setActiveScenario] = useState(SCENARIOS[0]);
  const [exitValue, setExitValue] = useState(SCENARIOS[0].exitValue);
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set(['step-2', 'step-5']));
  const [selectedStep, setSelectedStep] = useState<WaterfallStep | null>(null);
  const [selectedRecipient, setSelectedRecipient] = useState<WaterfallRecipient | null>(null);
  const [selectedLineage, setSelectedLineage] = useState<LineageItem | null>(null);
  const [showStepDetail, setShowStepDetail] = useState(false);
  const [showRecipientDetail, setShowRecipientDetail] = useState(false);
  const [showLineageDetail, setShowLineageDetail] = useState(false);
  const [viewMode, setViewMode] = useState<'waterfall' | 'table' | 'chart'>('waterfall');
  const [isCalculating, setIsCalculating] = useState(false);

  const waterfallSteps = useMemo(() => generateWaterfallSteps(exitValue), [exitValue]);

  const toggleStepExpansion = (stepId: string) => {
    const newExpanded = new Set(expandedSteps);
    if (newExpanded.has(stepId)) {
      newExpanded.delete(stepId);
    } else {
      newExpanded.add(stepId);
    }
    setExpandedSteps(newExpanded);
  };

  const handleStepClick = (step: WaterfallStep) => {
    setSelectedStep(step);
    setShowStepDetail(true);
  };

  const handleRecipientClick = (recipient: WaterfallRecipient, step: WaterfallStep) => {
    setSelectedRecipient(recipient);
    setSelectedStep(step);
    setShowRecipientDetail(true);
  };

  const handleLineageClick = (lineage: LineageItem) => {
    setSelectedLineage(lineage);
    setShowLineageDetail(true);
  };

  const handleScenarioChange = (scenario: WaterfallScenario) => {
    setActiveScenario(scenario);
    setExitValue(scenario.exitValue);
    setIsCalculating(true);
    setTimeout(() => setIsCalculating(false), 500);
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
      founder: <User className="w-4 h-4 text-purple-400" />,
      employee: <User className="w-4 h-4 text-blue-400" />,
      investor_institutional: <Building className="w-4 h-4 text-green-400" />,
      entity: <Building className="w-4 h-4 text-slate-400" />,
      expense: <DollarSign className="w-4 h-4 text-red-400" />,
      escrow: <Lock className="w-4 h-4 text-yellow-400" />,
    };
    return icons[type] || <User className="w-4 h-4 text-slate-400" />;
  };

  const getStepColor = (type: string) => {
    const colors: Record<string, string> = {
      expense: 'border-red-500/30 bg-red-500/10',
      escrow: 'border-yellow-500/30 bg-yellow-500/10',
      liquidation_pref: 'border-purple-500/30 bg-purple-500/10',
      participation: 'border-blue-500/30 bg-blue-500/10',
      conversion: 'border-cyan-500/30 bg-cyan-500/10',
      common_distribution: 'border-green-500/30 bg-green-500/10',
      carve_out: 'border-orange-500/30 bg-orange-500/10',
    };
    return colors[type] || 'border-zinc-500/30 bg-zinc-500/10';
  };

  const totalDistributed = waterfallSteps.reduce((sum, step) => 
    sum + step.recipients.reduce((rSum, r) => rSum + r.amount, 0), 0
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Calculator className="w-6 h-6 text-blue-400" />
                Waterfall Calculator
              </h1>
              <p className="text-zinc-400 text-sm mt-1">TechCorp Acquisition • Real-time calculation with full lineage</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-zinc-800 rounded-lg p-1">
                {(['waterfall', 'table', 'chart'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                      viewMode === mode ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {mode === 'waterfall' && <Layers className="w-4 h-4 inline mr-1" />}
                    {mode === 'table' && <Table className="w-4 h-4 inline mr-1" />}
                    {mode === 'chart' && <PieChart className="w-4 h-4 inline mr-1" />}
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                <Download className="w-4 h-4" />
                Export
              </button>
              <button
                onClick={() => { setIsCalculating(true); setTimeout(() => setIsCalculating(false), 500); }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                {isCalculating ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                Recalculate
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1800px] mx-auto px-6 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* Left Sidebar - Scenarios & Settings */}
          <div className="col-span-3">
            {/* Exit Value Input */}
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 mb-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-400" />
                Exit Value
              </h3>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                <input
                  type="text"
                  value={exitValue.toLocaleString()}
                  onChange={(e) => {
                    const val = parseInt(e.target.value.replace(/,/g, ''));
                    if (!isNaN(val)) setExitValue(val);
                  }}
                  className="w-full pl-8 pr-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-xl font-mono focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-center gap-2 mt-3">
                {[50, 100, 150, 200].map((val) => (
                  <button
                    key={val}
                    onClick={() => setExitValue(val * 1000000)}
                    className={`flex-1 px-2 py-1 rounded text-sm transition-colors ${
                      exitValue === val * 1000000 ? 'bg-blue-600' : 'bg-zinc-800 hover:bg-zinc-700'
                    }`}
                  >
                    ${val}M
                  </button>
                ))}
              </div>
            </div>

            {/* Scenarios */}
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 mb-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-400" />
                Scenarios
              </h3>
              <div className="space-y-2">
                {scenarios.map((scenario) => (
                  <button
                    key={scenario.id}
                    onClick={() => handleScenarioChange(scenario)}
                    className={`w-full p-3 rounded-lg text-left transition-colors ${
                      activeScenario.id === scenario.id
                        ? 'bg-blue-600/20 border border-blue-500/30'
                        : 'bg-zinc-800 hover:bg-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{scenario.name}</span>
                      {activeScenario.id === scenario.id && (
                        <CheckCircle className="w-4 h-4 text-blue-400" />
                      )}
                    </div>
                    <p className="text-sm text-zinc-400 mt-1">
                      ${(scenario.exitValue / 1e6).toFixed(0)}M exit
                    </p>
                  </button>
                ))}
              </div>
              <button className="w-full mt-3 p-2 rounded-lg border border-dashed border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-white transition-colors text-sm">
                + Add Scenario
              </button>
            </div>

            {/* Summary Stats */}
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                Summary
              </h3>
              <div className="space-y-3">
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Exit Value</span>
                  <span className="font-mono text-green-400">${(exitValue / 1e6).toFixed(1)}M</span>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Total Distributed</span>
                  <span className="font-mono">${(totalDistributed / 1e6).toFixed(1)}M</span>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Expenses</span>
                  <span className="font-mono text-red-400">$3.5M</span>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Escrow</span>
                  <span className="font-mono text-yellow-400">$5.0M</span>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Waterfall Steps</span>
                  <span className="font-mono">{waterfallSteps.length}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Main Content - Waterfall Steps */}
          <div className="col-span-9">
            <div className="space-y-4">
              {/* Waterfall Flow Visualization */}
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">Waterfall Flow</h3>
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <span className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-green-500" /> Available
                    </span>
                    <span className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded bg-blue-500" /> Distributed
                    </span>
                  </div>
                </div>
                <div className="relative h-8 bg-zinc-800 rounded-lg overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(totalDistributed / exitValue) * 100}%` }}
                    className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-blue-600 to-blue-400"
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-sm font-medium">
                    ${(totalDistributed / 1e6).toFixed(1)}M distributed of ${(exitValue / 1e6).toFixed(1)}M
                  </div>
                </div>
              </div>

              {/* Waterfall Steps */}
              {waterfallSteps.map((step, index) => (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`bg-zinc-900 rounded-xl border overflow-hidden ${getStepColor(step.type)}`}
                >
                  {/* Step Header */}
                  <button
                    onClick={() => toggleStepExpansion(step.id)}
                    className="w-full p-4 flex items-center justify-between hover:bg-zinc-800/30 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-800 text-sm font-bold">
                        {index + 1}
                      </div>
                      <div className="text-left">
                        <h4 className="font-semibold">{step.name}</h4>
                        <p className="text-sm text-zinc-400">{step.shareClass || step.type.replace(/_/g, ' ')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-sm text-zinc-400">Input</p>
                        <p className="font-mono">${(step.inputAmount / 1e6).toFixed(2)}M</p>
                      </div>
                      <ArrowRight className="w-5 h-5 text-zinc-500" />
                      <div className="text-right">
                        <p className="text-sm text-zinc-400">Output</p>
                        <p className="font-mono">${(step.outputAmount / 1e6).toFixed(2)}M</p>
                      </div>
                      <div className="text-right min-w-[100px]">
                        <p className="text-sm text-zinc-400">Distributed</p>
                        <p className="font-mono text-green-400">
                          ${((step.inputAmount - step.outputAmount) / 1e6).toFixed(2)}M
                        </p>
                      </div>
                      {expandedSteps.has(step.id) ? (
                        <ChevronDown className="w-5 h-5 text-zinc-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-zinc-400" />
                      )}
                    </div>
                  </button>

                  {/* Expanded Content */}
                  <AnimatePresence>
                    {expandedSteps.has(step.id) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-zinc-800"
                      >
                        <div className="p-4 space-y-4">
                          {/* Formula */}
                          <button
                            onClick={() => handleStepClick(step)}
                            className="w-full p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left"
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <Calculator className="w-4 h-4 text-blue-400" />
                              <span className="text-sm text-zinc-400">Formula</span>
                              <ChevronRight className="w-4 h-4 text-zinc-500 ml-auto" />
                            </div>
                            <p className="font-mono text-sm">{step.formula}</p>
                          </button>

                          {/* Recipients */}
                          <div>
                            <h5 className="text-sm text-zinc-400 mb-2">Recipients ({step.recipients.length})</h5>
                            <div className="space-y-2">
                              {step.recipients.map((recipient) => (
                                <button
                                  key={recipient.id}
                                  onClick={() => handleRecipientClick(recipient, step)}
                                  className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    {getTypeIcon(recipient.type)}
                                    <div className="text-left">
                                      <p className="font-medium">{recipient.name}</p>
                                      {recipient.shares > 0 && (
                                        <p className="text-xs text-zinc-500">
                                          {recipient.shares.toLocaleString()} shares • {recipient.percentage.toFixed(2)}%
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <div className="text-right">
                                      <p className="font-mono text-green-400">${(recipient.amount / 1e6).toFixed(3)}M</p>
                                      {recipient.perShareAmount > 0 && (
                                        <p className="text-xs text-zinc-500">
                                          ${recipient.perShareAmount.toFixed(4)}/share
                                        </p>
                                      )}
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Lineage */}
                          <div>
                            <h5 className="text-sm text-zinc-400 mb-2 flex items-center gap-2">
                              <GitBranch className="w-4 h-4" />
                              Data Lineage ({step.lineage.length})
                            </h5>
                            <div className="space-y-2">
                              {step.lineage.map((item) => (
                                <button
                                  key={item.id}
                                  onClick={() => handleLineageClick(item)}
                                  className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    <FileText className="w-4 h-4 text-blue-400" />
                                    <div className="text-left">
                                      <p className="text-sm">{item.source}</p>
                                      <p className="text-xs text-zinc-500">{item.field}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    <span className="font-mono text-sm">
                                      {typeof item.value === 'number' 
                                        ? item.value.toLocaleString() 
                                        : item.value}
                                    </span>
                                    <ExternalLink className="w-4 h-4 text-zinc-500" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}

              {/* Final Summary */}
              <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 rounded-xl border border-green-500/30 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">Calculation Complete</h3>
                    <p className="text-zinc-400 mt-1">
                      All {waterfallSteps.length} steps calculated • {waterfallSteps.reduce((sum, s) => sum + s.recipients.length, 0)} recipients
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-zinc-400">Total Distributed</p>
                    <p className="text-3xl font-bold text-green-400">${(totalDistributed / 1e6).toFixed(2)}M</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Step Detail Modal */}
      <AnimatePresence>
        {showStepDetail && selectedStep && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowStepDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{selectedStep.name}</h2>
                  <p className="text-zinc-400">{selectedStep.shareClass || selectedStep.type.replace(/_/g, ' ')}</p>
                </div>
                <button
                  onClick={() => setShowStepDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Amounts */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Input Amount</p>
                    <p className="text-2xl font-bold">${(selectedStep.inputAmount / 1e6).toFixed(2)}M</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Distributed</p>
                    <p className="text-2xl font-bold text-green-400">
                      ${((selectedStep.inputAmount - selectedStep.outputAmount) / 1e6).toFixed(2)}M
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Output Amount</p>
                    <p className="text-2xl font-bold">${(selectedStep.outputAmount / 1e6).toFixed(2)}M</p>
                  </div>
                </div>

                {/* Formula */}
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Calculator className="w-4 h-4 text-blue-400" />
                    <span className="font-medium">Calculation Formula</span>
                  </div>
                  <p className="font-mono">{selectedStep.formula}</p>
                </div>

                {/* Recipients Summary */}
                <div>
                  <h3 className="font-semibold mb-3">Recipients ({selectedStep.recipients.length})</h3>
                  <div className="space-y-2">
                    {selectedStep.recipients.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => { setShowStepDetail(false); handleRecipientClick(r, selectedStep); }}
                        className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {getTypeIcon(r.type)}
                          <span>{r.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-green-400">${(r.amount / 1e6).toFixed(3)}M</span>
                          <ChevronRight className="w-4 h-4 text-zinc-500" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Edit className="w-4 h-4" />
                    Edit Step
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Copy className="w-4 h-4" />
                    Copy Formula
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <GitBranch className="w-4 h-4" />
                    View Lineage
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recipient Detail Modal */}
      <AnimatePresence>
        {showRecipientDetail && selectedRecipient && selectedStep && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowRecipientDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-green-500/20">
                    {getTypeIcon(selectedRecipient.type)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedRecipient.name}</h2>
                    <p className="text-zinc-400">{selectedStep.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowRecipientDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Amount */}
                <div className="p-6 rounded-xl bg-green-500/10 border border-green-500/30 text-center">
                  <p className="text-sm text-zinc-400 mb-2">Distribution Amount</p>
                  <p className="text-4xl font-bold text-green-400">${(selectedRecipient.amount / 1e6).toFixed(4)}M</p>
                  <p className="text-zinc-400 mt-2">${selectedRecipient.amount.toLocaleString()}</p>
                </div>

                {/* Details */}
                {selectedRecipient.shares > 0 && (
                  <div className="grid grid-cols-2 gap-4">
                    <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                      <p className="text-sm text-zinc-400 mb-1">Shares</p>
                      <p className="text-xl font-bold">{selectedRecipient.shares.toLocaleString()}</p>
                    </button>
                    <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                      <p className="text-sm text-zinc-400 mb-1">Percentage</p>
                      <p className="text-xl font-bold">{selectedRecipient.percentage.toFixed(2)}%</p>
                    </button>
                    <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left col-span-2">
                      <p className="text-sm text-zinc-400 mb-1">Per Share Amount</p>
                      <p className="text-xl font-bold">${selectedRecipient.perShareAmount.toFixed(4)}</p>
                    </button>
                  </div>
                )}

                {/* Calculation */}
                <div className="p-4 rounded-lg bg-zinc-800/50">
                  <p className="text-sm text-zinc-400 mb-2">Calculation</p>
                  <p className="font-mono text-sm">
                    {selectedRecipient.shares > 0 
                      ? `${selectedRecipient.shares.toLocaleString()} shares × ${selectedRecipient.percentage.toFixed(2)}% = $${(selectedRecipient.amount / 1e6).toFixed(4)}M`
                      : `Fixed amount: $${(selectedRecipient.amount / 1e6).toFixed(4)}M`
                    }
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <User className="w-4 h-4" />
                    View Profile
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <DollarSign className="w-4 h-4" />
                    View All Distributions
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lineage Detail Modal */}
      <AnimatePresence>
        {showLineageDetail && selectedLineage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowLineageDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/20">
                    <GitBranch className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Data Lineage</h2>
                    <p className="text-zinc-400">{selectedLineage.source}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowLineageDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <button className="w-full flex items-center gap-3 p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                  <FileText className="w-5 h-5 text-blue-400" />
                  <div>
                    <p className="text-sm text-zinc-400">Source Document</p>
                    <p className="font-medium">{selectedLineage.document}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-zinc-500 ml-auto" />
                </button>

                <button className="w-full flex items-center gap-3 p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                  <Hash className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="text-sm text-zinc-400">Field / Location</p>
                    <p className="font-medium">{selectedLineage.field} • {selectedLineage.cell}</p>
                  </div>
                </button>

                <button className="w-full flex items-center gap-3 p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                  <DollarSign className="w-5 h-5 text-green-400" />
                  <div>
                    <p className="text-sm text-zinc-400">Value</p>
                    <p className="font-medium font-mono">
                      {typeof selectedLineage.value === 'number' 
                        ? selectedLineage.value.toLocaleString() 
                        : selectedLineage.value}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Eye className="w-4 h-4" />
                    View Document
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <ExternalLink className="w-4 h-4" />
                    Open in Source
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
