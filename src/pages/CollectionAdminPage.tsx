/**
 * PIVT Collection Admin Page
 * Admin dashboard for managing stakeholder collection links
 */

import React, { useState } from 'react';
import { 
  MagicLinkGenerator, 
  CollectionAdminDashboard 
} from '../components/stakeholder-portal/StakeholderPortalPremium';
import { 
  ArrowLeft, 
  LayoutDashboard, 
  Sparkles,
  Users,
  Clock,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const CollectionAdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'generate'>('dashboard');
  
  // Demo metrics
  const metrics = {
    totalStakeholders: 47,
    submitted: 32,
    avgSubmissionTime: '4.2 min',
    errorRate: '0%',
  };
  
  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <div className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                to="/deal-command" 
                className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="text-lg font-semibold text-zinc-100">Collection Portal Admin</h1>
                <p className="text-sm text-zinc-500">Manage stakeholder wire instruction collection</p>
              </div>
            </div>
            
            {/* Tabs */}
            <div className="flex items-center gap-2 bg-zinc-800 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-zinc-700 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('generate')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'generate'
                    ? 'bg-zinc-700 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Generate Links
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Metrics Banner */}
      <div className="border-b border-zinc-800 bg-zinc-900/30">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="grid grid-cols-4 gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-blue-500/20">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-zinc-100">{metrics.totalStakeholders}</div>
                <div className="text-sm text-zinc-500">Total Stakeholders</div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-emerald-500/20">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-400">{metrics.submitted}</div>
                <div className="text-sm text-zinc-500">Submitted</div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-amber-500/20">
                <Clock className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-zinc-100">{metrics.avgSubmissionTime}</div>
                <div className="text-sm text-zinc-500">Avg. Submission Time</div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-purple-500/20">
                <TrendingUp className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-400">{metrics.errorRate}</div>
                <div className="text-sm text-zinc-500">Wire Errors</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'dashboard' ? (
          <CollectionAdminDashboard
            dealName="TechCorp Acquisition"
            onResendLink={(id) => console.log('Resend link:', id)}
            onExportData={() => console.log('Export data')}
          />
        ) : (
          <div className="max-w-2xl">
            <MagicLinkGenerator
              dealName="TechCorp Acquisition"
              onLinksGenerated={(links) => console.log('Generated links:', links)}
            />
            
            {/* Email template */}
            <div className="mt-8 bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
              <div className="p-6 border-b border-zinc-800">
                <h3 className="font-semibold text-zinc-100">Email Template</h3>
                <p className="text-sm text-zinc-400">Copy and customize for your outreach</p>
              </div>
              <div className="p-6">
                <div className="bg-zinc-950 rounded-xl p-4 font-mono text-sm text-zinc-300 whitespace-pre-wrap">
{`Subject: Action Required: Submit Wire Instructions for [Deal Name]

Hi [Stakeholder Name],

You're receiving this email because you're a participant in [Deal Name].

To ensure timely disbursement of your proceeds, please submit your wire instructions using the secure link below:

[Magic Link URL]

This link will expire in [X] days. The process takes approximately 4-5 minutes.

What you'll need:
• Your bank's ABA routing number
• Your account number
• W-9 form (optional but recommended)

If you have any questions, please reply to this email.

Best regards,
[Your Name]
[Company]`}
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText('Email template copied!')}
                  className="mt-4 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors"
                >
                  Copy Template
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionAdminPage;
