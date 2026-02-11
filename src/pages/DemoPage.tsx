/**
 * Complete PE Deal Demo Page
 * Shows the entire workflow with mock data and real-time diffusion
 */

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DemoOrchestrator } from '@/components/demo/DemoOrchestrator';
import { PEAnalyticsDashboard } from '@/components/demo/PEAnalyticsDashboard';
import { AlertCircle, Zap, BookOpen, Lightbulb } from 'lucide-react';

export function DemoPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-white">PE Deal Ingestion Demo</h1>
          <p className="text-lg text-slate-300">
            Complete end-to-end workflow for TechCorp $450M LBO with real-time platform diffusion
          </p>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoCard
            icon={<Zap className="w-5 h-5" />}
            title="What You'll See"
            items={[
              'Multi-document upload (5 files)',
              'Auto-categorization & extraction',
              'Real-time entity verification',
              'Platform-wide diffusion',
              'Live metric updates'
            ]}
          />
          <InfoCard
            icon={<Lightbulb className="w-5 h-5" />}
            title="Key Metrics"
            items={[
              '$450M consideration',
              '8.5x entry multiple',
              '12x target exit multiple',
              '28.5% projected IRR',
              '3.2x projected MOIC'
            ]}
          />
        </div>

        {/* Main Demo Section */}
        <Tabs defaultValue="orchestrator" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="orchestrator">Run Demo</TabsTrigger>
            <TabsTrigger value="analytics">Investment Analysis</TabsTrigger>
            <TabsTrigger value="info">How It Works</TabsTrigger>
          </TabsList>

          {/* Orchestrator Tab */}
          <TabsContent value="orchestrator" className="space-y-4">
            <DemoOrchestrator />
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4">
            <PEAnalyticsDashboard />
          </TabsContent>

          {/* How It Works Tab */}
          <TabsContent value="info" className="space-y-4">
            <HowItWorksSection />
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="pt-6">
            <div className="space-y-2 text-sm text-slate-300">
              <p>
                <span className="font-semibold text-white">What's Happening:</span> This demo simulates a complete PE acquisition workflow. When you click "Start Complete Demo", the system will:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Create a deal and broadcast it to all platform services</li>
                <li>Upload 5 mock document files (stakeholders, cap table, waterfall, payments, financials)</li>
                <li>Auto-extract 23+ entities (stakeholders, payments, tranches, bank accounts)</li>
                <li>Verify all entities and prepare for import</li>
                <li>Import verified data to the knowledge graph (ontology)</li>
                <li>Verify that data has successfully diffused to all platform systems</li>
                <li>Display real-time metrics showing the complete flow</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/**
 * Info Card Component
 */
function InfoCard({
  icon,
  title,
  items
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
}) {
  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="flex items-center gap-2 text-slate-300 text-sm">
              <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
              {item}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/**
 * How It Works Section
 */
function HowItWorksSection() {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>How the Demo Works</CardTitle>
          <CardDescription>Step-by-step breakdown of the complete workflow</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <StepCard
            number={1}
            title="Create Deal"
            description="System creates a new deal (TechCorp Acquisition) with $450M consideration and broadcasts it through the diffusion engine to all platform services (ontology, UI, analytics, notifications)."
            details="Deal ID is generated and immediately available in real-time subscriptions"
          />

          <StepCard
            number={2}
            title="Upload Documents"
            description="System simulates uploading 5 realistic CSV files containing deal data: stakeholders (KYC), cap table, waterfall distribution, payment schedule, and financial statements."
            details="Files are auto-detected and categorized by the system"
          />

          <StepCard
            number={3}
            title="Extract Entities"
            description="From the uploaded documents, the system automatically extracts entities: 5 stakeholders, 5 cap table entries, 6 waterfall tranches, 5 payment records, and financial metrics."
            details="Each entity includes confidence scores and validation"
          />

          <StepCard
            number={4}
            title="Verify Entities"
            description="All extracted entities are marked as verified. In a real workflow, users would review and correct data here. The demo auto-verifies all entities."
            details="Verified entities are ready for platform import"
          />

          <StepCard
            number={5}
            title="Import to Ontology"
            description="Verified entities are imported to the knowledge graph through the diffusion engine. Each entity is transformed to the unified schema and broadcast to all subscribers."
            details="Real-time subscribers receive updates instantly"
          />

          <StepCard
            number={6}
            title="Verify Diffusion"
            description="System confirms that data has successfully reached all platform systems. The dashboard shows metrics from ontology, UI, analytics, and notification services."
            details="All data is now available across the entire platform"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Real-Time Diffusion Flow</CardTitle>
          <CardDescription>How data flows through the platform</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center font-semibold text-blue-600">
                1
              </div>
              <div className="flex-1">
                <p className="font-medium">Document Upload</p>
                <p className="text-sm text-gray-600">File → Data Ingestion Store</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center font-semibold text-green-600">
                2
              </div>
              <div className="flex-1">
                <p className="font-medium">Entity Extraction</p>
                <p className="text-sm text-gray-600">Parse → Extract → Validate</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center font-semibold text-purple-600">
                3
              </div>
              <div className="flex-1">
                <p className="font-medium">User Verification</p>
                <p className="text-sm text-gray-600">Review → Correct → Verify</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center font-semibold text-amber-600">
                4
              </div>
              <div className="flex-1">
                <p className="font-medium">Diffusion Engine</p>
                <p className="text-sm text-gray-600">Transform → Normalize → Broadcast</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center font-semibold text-red-600">
                5
              </div>
              <div className="flex-1">
                <p className="font-medium">Platform Distribution</p>
                <p className="text-sm text-gray-600">Ontology + UI + Analytics + Notifications</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-cyan-100 rounded-full flex items-center justify-center font-semibold text-cyan-600">
                6
              </div>
              <div className="flex-1">
                <p className="font-medium">Real-Time Sync</p>
                <p className="text-sm text-gray-600">Components receive updates via hooks</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What Gets Extracted</CardTitle>
          <CardDescription>Entities created from mock documents</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <EntityGroup
              title="Stakeholders (5)"
              entities={[
                'Horizon Capital Partners (40% ownership)',
                'TechCorp Inc. (Seller)',
                'Management Continuation Vehicle (16% ownership)',
                'Employee ESOP Trust (12% ownership)',
                'Series C Preferred Shareholders (12% ownership)'
              ]}
            />
            <EntityGroup
              title="Cap Table (5)"
              entities={[
                'Common: Horizon (40%)',
                'Common: Management (16%)',
                'Common: ESOP (12%)',
                'Preferred C: VC Holders (12%)',
                'Common: Existing (10%)'
              ]}
            />
            <EntityGroup
              title="Waterfall (6)"
              entities={[
                'Debt Payoff ($270M, Priority 1)',
                'Preferred Return - Horizon ($18M, Priority 2)',
                'Management Carry ($22.5M, Priority 3)',
                'Employee Incentive Pool ($13.5M, Priority 4)',
                'Horizon Return of Capital ($90M, Priority 5)',
                'Remaining Proceeds ($36M, Priority 6)'
              ]}
            />
            <EntityGroup
              title="Payments & Financials (5)"
              entities={[
                'Equity funding: $180M',
                'Debt funding: $270M',
                'Purchase price: $450M',
                'Advisory fees: $4.5M',
                'Legal fees: $2.25M'
              ]}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-900 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            Key Features Demonstrated
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-blue-900">
          <div>
            <span className="font-semibold">✓ Multi-Document Support:</span> Handles 5 different document types simultaneously
          </div>
          <div>
            <span className="font-semibold">✓ Auto-Categorization:</span> Detects KYC, Cap Table, Waterfall, Payout, Financials
          </div>
          <div>
            <span className="font-semibold">✓ Entity Extraction:</span> Pulls out 26+ structured entities with confidence scores
          </div>
          <div>
            <span className="font-semibold">✓ Real-Time Diffusion:</span> Data flows to all platforms instantly
          </div>
          <div>
            <span className="font-semibold">✓ Live Metrics:</span> Dashboard updates in real-time as data processes
          </div>
          <div>
            <span className="font-semibold">✓ Investment Analytics:</span> Shows deal metrics, returns, and PE analysis
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Step Card Component
 */
function StepCard({
  number,
  title,
  description,
  details
}: {
  number: number;
  title: string;
  description: string;
  details: string;
}) {
  return (
    <div className="border-l-4 border-blue-500 pl-4">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-600 flex-shrink-0">
          {number}
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-600 mt-1">{description}</p>
          <p className="text-xs text-blue-600 mt-2 italic">💡 {details}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Entity Group Component
 */
function EntityGroup({ title, entities }: { title: string; entities: string[] }) {
  return (
    <div className="space-y-2">
      <h4 className="font-semibold text-gray-900">{title}</h4>
      <ul className="space-y-1">
        {entities.map((entity, i) => (
          <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
            <span className="text-green-600 font-bold mt-0.5">✓</span>
            <span>{entity}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default DemoPage;
