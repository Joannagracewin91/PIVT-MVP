/**
 * Real-Time Deal Dashboard
 * Live monitoring of deal data ingestion and platform diffusion
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  usePlatformDiffusion,
  useEntitySubscription,
  useDocumentProcessingStream,
  useOntologySync,
  useNotificationStream,
  useCacheSync,
  useMultiDocumentSync
} from '@/hooks/usePlatformDiffusion';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Activity,
  Zap,
  Database,
  Network,
  Bell,
  ArrowRight
} from 'lucide-react';

interface RealTimeDealDashboardProps {
  dealId?: string;
  documentIds?: string[];
}

export function RealTimeDealDashboard({ dealId, documentIds = [] }: RealTimeDealDashboardProps) {
  const [timeRange, setTimeRange] = useState('1h');
  const [refreshRate, setRefreshRate] = useState(1000);

  // Real-time subscriptions
  const { entities: stakeholders } = useEntitySubscription(['stakeholder']);
  const { entities: payments } = useEntitySubscription(['payment']);
  const { entities: tranches } = useEntitySubscription(['tranche']);
  const { ontologyUpdates, syncStatus } = useOntologySync(dealId);
  const { notifications, count: notificationCount } = useNotificationStream('all');
  const { cacheStats, hitRate } = useCacheSync();
  const { events: diffusionEvents } = usePlatformDiffusion(`dashboard-${dealId}`, 'all');

  // Multi-document sync if provided
  const multiDocSync = documentIds.length > 0 ? useMultiDocumentSync(documentIds) : null;

  // Event history for charts
  const [eventHistory, setEventHistory] = useState<Array<{
    timestamp: Date;
    stakeholders: number;
    payments: number;
    tranches: number;
  }>>([]);

  // Update event history
  useEffect(() => {
    const updateHistory = () => {
      setEventHistory(prev => [
        ...prev,
        {
          timestamp: new Date(),
          stakeholders: stakeholders.length,
          payments: payments.length,
          tranches: tranches.length
        }
      ].slice(-30)); // Keep last 30 data points
    };

    const interval = setInterval(updateHistory, refreshRate);
    return () => clearInterval(interval);
  }, [stakeholders.length, payments.length, tranches.length, refreshRate]);

  // Format chart data
  const chartData = eventHistory.map(item => ({
    time: item.timestamp.toLocaleTimeString(),
    stakeholders: item.stakeholders,
    payments: item.payments,
    tranches: item.tranches
  }));

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Deal Data Dashboard</h1>
          <p className="text-gray-600 mt-1">Real-time monitoring of ingestion and platform diffusion</p>
        </div>
        <div className="space-x-2">
          <select
            value={timeRange}
            onChange={e => setTimeRange(e.target.value)}
            className="px-3 py-2 border rounded-md text-sm"
          >
            <option value="5m">Last 5 min</option>
            <option value="15m">Last 15 min</option>
            <option value="1h">Last 1 hour</option>
            <option value="24h">Last 24 hours</option>
          </select>
          <select
            value={refreshRate}
            onChange={e => setRefreshRate(parseInt(e.target.value))}
            className="px-3 py-2 border rounded-md text-sm"
          >
            <option value={500}>Fast (500ms)</option>
            <option value={1000}>Normal (1s)</option>
            <option value={5000}>Slow (5s)</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Entities Extracted"
          value={stakeholders.length + payments.length + tranches.length}
          subtext={`${stakeholders.length} stakeholders, ${payments.length} payments`}
          icon={<Activity className="w-5 h-5" />}
          trend="up"
        />
        <MetricCard
          title="Ontology Synced"
          value={ontologyUpdates.length}
          subtext={syncStatus === 'synced' ? 'Synchronized' : 'Syncing...'}
          icon={<Network className="w-5 h-5" />}
          status={syncStatus}
        />
        <MetricCard
          title="Cache Hit Rate"
          value={`${(hitRate * 100).toFixed(1)}%`}
          subtext={`${cacheStats.hits} hits, ${cacheStats.misses} misses`}
          icon={<Database className="w-5 h-5" />}
          trend={hitRate > 0.8 ? 'up' : 'down'}
        />
        <MetricCard
          title="Platform Events"
          value={diffusionEvents.length}
          subtext={`Last event: ${new Date().toLocaleTimeString()}`}
          icon={<Zap className="w-5 h-5" />}
          trend="up"
        />
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="entities">Entities</TabsTrigger>
          <TabsTrigger value="sync">Sync Status</TabsTrigger>
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="notifications">Alerts</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Entity Growth Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Entity Growth</CardTitle>
                <CardDescription>Real-time entity extraction progress</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="stakeholders" stroke="#3b82f6" />
                    <Line type="monotone" dataKey="payments" stroke="#10b981" />
                    <Line type="monotone" dataKey="tranches" stroke="#f59e0b" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Distribution Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Entity Distribution</CardTitle>
                <CardDescription>Current composition of extracted entities</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={[
                    {
                      name: 'Entities',
                      stakeholders: stakeholders.length,
                      payments: payments.length,
                      tranches: tranches.length
                    }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="stakeholders" stackId="a" fill="#3b82f6" />
                    <Bar dataKey="payments" stackId="a" fill="#10b981" />
                    <Bar dataKey="tranches" stackId="a" fill="#f59e0b" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Multi-Document Discrepancies */}
          {multiDocSync && multiDocSync.discrepancies.length > 0 && (
            <Card className="border-amber-200 bg-amber-50">
              <CardHeader>
                <CardTitle className="text-amber-900 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Data Discrepancies Detected
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {multiDocSync.discrepancies.slice(0, 5).map((disc, i) => (
                    <div key={i} className="p-3 bg-white border border-amber-200 rounded-md text-sm">
                      <p className="font-medium text-amber-900">{disc.field}</p>
                      <div className="mt-2 space-y-1">
                        {Object.entries(disc.sources).map(([source, value]) => (
                          <p key={source} className="text-xs text-gray-600">
                            {source}: <span className="font-mono text-amber-700">{String(value)}</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Entities Tab */}
        <TabsContent value="entities" className="space-y-4">
          <EntityListCard
            title="Stakeholders"
            count={stakeholders.length}
            entities={stakeholders}
            type="stakeholder"
          />
          <EntityListCard
            title="Payments"
            count={payments.length}
            entities={payments}
            type="payment"
          />
          <EntityListCard
            title="Tranches"
            count={tranches.length}
            entities={tranches}
            type="tranche"
          />
        </TabsContent>

        {/* Sync Status Tab */}
        <TabsContent value="sync" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Ontology Synchronization</CardTitle>
              <CardDescription>Track data propagation to knowledge graph</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 p-4 border rounded-lg">
                <div className="text-3xl font-bold text-blue-600">{ontologyUpdates.length}</div>
                <div className="flex-1">
                  <p className="font-medium">Entities Synced</p>
                  <p className="text-sm text-gray-600">
                    {syncStatus === 'synced' ? 'All entities synchronized' : 'Synchronization in progress...'}
                  </p>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  syncStatus === 'synced' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                }`}>
                  {syncStatus}
                </div>
              </div>

              {ontologyUpdates.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Recent Updates</p>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {ontologyUpdates.slice(-10).map((update, i) => (
                      <div key={i} className="p-3 bg-gray-50 border rounded-md flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{update.entityId}</p>
                          <p className="text-xs text-gray-600">{update.type}</p>
                        </div>
                        <p className="text-xs text-gray-500 flex-shrink-0">
                          {new Date(update.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Events Tab */}
        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Diffusion Events</CardTitle>
              <CardDescription>Real-time platform broadcasting events</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {diffusionEvents.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No events yet</p>
                ) : (
                  diffusionEvents.slice(-20).reverse().map((event, i) => (
                    <div key={i} className="p-3 border rounded-md text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-blue-600">{event.eventType}</p>
                          <p className="text-xs text-gray-600 mt-1">
                            Source: {event.source} • Priority: {event.metadata.priority}
                          </p>
                          {event.targets && (
                            <p className="text-xs text-gray-500 mt-1">
                              Targets: {event.targets.map((t: any) => t.service).join(', ')}
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 flex-shrink-0">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Alerts & Notifications</CardTitle>
              <CardDescription>System notifications and alerts ({notificationCount})</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No notifications</p>
                ) : (
                  notifications.map((notif, i) => (
                    <NotificationItem key={i} notification={notif} />
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * Metric Card Component
 */
function MetricCard({
  title,
  value,
  subtext,
  icon,
  trend,
  status
}: {
  title: string;
  value: string | number;
  subtext: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down';
  status?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-600">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            <p className="text-xs text-gray-500 mt-2">{subtext}</p>
          </div>
          <div className="text-gray-400">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Entity List Card Component
 */
function EntityListCard({
  title,
  count,
  entities,
  type
}: {
  title: string;
  count: number;
  entities: any[];
  type: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Total: {count} entities</CardDescription>
      </CardHeader>
      <CardContent>
        {entities.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No {title.toLowerCase()} extracted yet</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {entities.slice(0, 10).map((entity, i) => (
              <div key={i} className="p-3 border rounded-md flex items-center gap-3 text-sm">
                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {entity.name || entity.recipient || entity.tranche_name || 'Unnamed'}
                  </p>
                  <p className="text-xs text-gray-600">
                    {entity.type || type}
                  </p>
                </div>
              </div>
            ))}
            {entities.length > 10 && (
              <p className="text-xs text-gray-500 text-center py-2">
                +{entities.length - 10} more
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Notification Item Component
 */
function NotificationItem({ notification }: { notification: any }) {
  const typeColors: Record<string, string> = {
    info: 'border-blue-200 bg-blue-50',
    warning: 'border-amber-200 bg-amber-50',
    critical: 'border-red-200 bg-red-50'
  };

  const type = notification.metadata?.severity || 'info';

  return (
    <div className={`p-3 border rounded-md ${typeColors[type]}`}>
      <div className="flex items-start gap-2">
        <div className="text-lg">
          {type === 'critical' && '🔴'}
          {type === 'warning' && '🟡'}
          {type === 'info' && '🔵'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">
            {notification.metadata?.type || 'Notification'}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {new Date(notification.timestamp).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
}

export default RealTimeDealDashboard;
