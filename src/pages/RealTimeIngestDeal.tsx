/**
 * Real-Time Deal Ingestion Page
 * Main page for creating deals and uploading any data type with live diffusion
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RealTimeDealCreation } from '@/components/deals/RealTimeDealCreation';
import { RealTimeDealDashboard } from '@/components/deals/RealTimeDealDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, ArrowRight, CheckCircle2, Zap } from 'lucide-react';

export function RealTimeIngestDealPage() {
  const [activeDealId, setActiveDealId] = useState<string | null>(null);
  const [createdDeals, setCreatedDeals] = useState<string[]>([]);

  const handleDealCreated = (dealId: string) => {
    setActiveDealId(dealId);
    setCreatedDeals(prev => [...prev, dealId]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-slate-900">Real-Time Deal Ingestion</h1>
          <p className="text-lg text-slate-600">
            Create deals, upload any document type, and watch data diffuse throughout the platform in real-time
          </p>
        </div>

        {/* Feature Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FeatureCard
            icon={<Zap className="w-6 h-6" />}
            title="Multi-Document Support"
            description="Upload Excel, CSV, JSON, PDF and any data type. Auto-detected and processed."
            color="blue"
          />
          <FeatureCard
            icon={<ArrowRight className="w-6 h-6" />}
            title="Real-Time Diffusion"
            description="Data automatically propagates to ontology, analytics, and UI in real-time."
            color="green"
          />
          <FeatureCard
            icon={<CheckCircle2 className="w-6 h-6" />}
            title="Live Progress Tracking"
            description="Monitor extraction, validation, and synchronization as it happens."
            color="purple"
          />
        </div>

        {/* Main Content */}
        <Tabs defaultValue="create" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create">Create Deal & Upload</TabsTrigger>
            <TabsTrigger value="dashboard" disabled={!activeDealId}>
              Dashboard {activeDealId && `(${activeDealId.slice(0, 8)}...)`}
            </TabsTrigger>
          </TabsList>

          {/* Create Deal Tab */}
          <TabsContent value="create">
            <div className="space-y-6">
              <RealTimeDealCreation onDealCreated={handleDealCreated} />

              {/* Recent Deals */}
              {createdDeals.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Deals ({createdDeals.length})</CardTitle>
                    <CardDescription>Click to view dashboard and monitor diffusion</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {createdDeals.map((dealId, i) => (
                        <div
                          key={dealId}
                          onClick={() => setActiveDealId(dealId)}
                          className="p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-2 h-2 bg-green-500 rounded-full" />
                            <span className="font-mono text-sm">{dealId}</span>
                          </div>
                          <ArrowRight className="w-4 h-4 text-gray-400" />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard">
            {activeDealId ? (
              <RealTimeDealDashboard dealId={activeDealId} />
            ) : (
              <Card className="border-2 border-dashed">
                <CardContent className="pt-12 text-center">
                  <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">Create a deal first to view the dashboard</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Info Panel */}
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Zap className="w-5 h-5" />
              How It Works
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-blue-800">
            <div className="flex gap-3">
              <div className="font-bold flex-shrink-0">1.</div>
              <div>
                <p className="font-medium">Create a Deal</p>
                <p className="text-blue-700 text-xs mt-1">Enter deal basics (name, buyer, seller, amount). This broadcasts to the platform immediately.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="font-bold flex-shrink-0">2.</div>
              <div>
                <p className="font-medium">Upload Documents</p>
                <p className="text-blue-700 text-xs mt-1">Drag & drop any file type. System auto-detects content and extracts entities in real-time.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="font-bold flex-shrink-0">3.</div>
              <div>
                <p className="font-medium">Watch Diffusion</p>
                <p className="text-blue-700 text-xs mt-1">Data flows through the platform: extracted → verified → ontology synced → UI updated → analytics processed.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="font-bold flex-shrink-0">4.</div>
              <div>
                <p className="font-medium">Monitor Dashboard</p>
                <p className="text-blue-700 text-xs mt-1">Real-time charts show entity growth, sync status, cache performance, and notification stream.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Features Detail */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DetailCard title="Document Types Supported">
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Excel (.xlsx, .xls)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> CSV</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> JSON</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> PDF</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Any structured data</li>
            </ul>
          </DetailCard>

          <DetailCard title="Automatic Categorization">
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> KYC Verification</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Waterfall Distributions</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Capitalization Tables</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Financial Statements</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Payout Schedules</li>
            </ul>
          </DetailCard>

          <DetailCard title="Real-Time Diffusion Targets">
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Knowledge Graph (Ontology)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> UI Components</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Analytics Pipeline</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Notification System</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> External Webhooks</li>
            </ul>
          </DetailCard>

          <DetailCard title="Entity Types Extracted">
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Stakeholders</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Payments</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Tranches</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Bank Accounts</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600" /> Custom Entities</li>
            </ul>
          </DetailCard>
        </div>
      </div>
    </div>
  );
}

/**
 * Feature Card Component
 */
function FeatureCard({
  icon,
  title,
  description,
  color
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: 'blue' | 'green' | 'purple';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-600',
    green: 'bg-green-50 border-green-200 text-green-600',
    purple: 'bg-purple-50 border-purple-200 text-purple-600'
  };

  return (
    <Card className={`border ${colorClasses[color]}`}>
      <CardContent className="pt-6">
        <div className="text-2xl mb-3">{icon}</div>
        <h3 className="font-bold mb-2">{title}</h3>
        <p className="text-sm text-gray-600">{description}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Detail Card Component
 */
function DetailCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default RealTimeIngestDealPage;
