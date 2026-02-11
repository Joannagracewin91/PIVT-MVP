/**
 * TimelineCover - Fully interactive deal timeline with milestones and activity feed
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Calendar, Clock, Check, AlertTriangle, FileText, DollarSign,
  User, Building, ChevronDown, ChevronRight, Filter, Plus,
  Edit2, Trash2, MoreVertical, Flag, Bell, Link, ExternalLink
} from 'lucide-react';

interface TimelineEvent {
  id: string;
  type: 'milestone' | 'activity' | 'document' | 'payment' | 'approval' | 'communication';
  title: string;
  description: string;
  date: string;
  time?: string;
  status: 'completed' | 'current' | 'upcoming' | 'overdue' | 'blocked';
  user?: string;
  userAvatar?: string;
  linkedEntity?: { type: string; name: string; id: string };
  comments?: number;
  attachments?: number;
}

interface Milestone {
  id: string;
  name: string;
  date: string;
  status: 'completed' | 'current' | 'upcoming' | 'overdue';
  progress: number;
  tasks: { name: string; completed: boolean }[];
}

const milestones: Milestone[] = [
  {
    id: '1',
    name: 'Deal Initiation',
    date: 'Jan 5, 2025',
    status: 'completed',
    progress: 100,
    tasks: [
      { name: 'NDA Signed', completed: true },
      { name: 'Initial Documents Received', completed: true },
      { name: 'Deal Team Assigned', completed: true },
    ]
  },
  {
    id: '2',
    name: 'Due Diligence',
    date: 'Jan 12, 2025',
    status: 'completed',
    progress: 100,
    tasks: [
      { name: 'Cap Table Verified', completed: true },
      { name: 'Financial Review Complete', completed: true },
      { name: 'Legal Review Complete', completed: true },
    ]
  },
  {
    id: '3',
    name: 'Stakeholder Verification',
    date: 'Jan 18, 2025',
    status: 'current',
    progress: 75,
    tasks: [
      { name: 'KYC Collection (12/15)', completed: false },
      { name: 'Wire Instructions (10/15)', completed: false },
      { name: 'Tax Forms (8/15)', completed: false },
    ]
  },
  {
    id: '4',
    name: 'Final Approvals',
    date: 'Jan 22, 2025',
    status: 'upcoming',
    progress: 0,
    tasks: [
      { name: 'Board Approval', completed: false },
      { name: 'Investor Sign-off', completed: false },
      { name: 'Legal Sign-off', completed: false },
    ]
  },
  {
    id: '5',
    name: 'Closing & Disbursement',
    date: 'Jan 25, 2025',
    status: 'upcoming',
    progress: 0,
    tasks: [
      { name: 'Execute Payments', completed: false },
      { name: 'Generate Closing Documents', completed: false },
      { name: 'Archive Deal', completed: false },
    ]
  },
];

const timelineEvents: TimelineEvent[] = [
  {
    id: '1',
    type: 'activity',
    title: 'Sarah Chen uploaded cap table',
    description: 'cap_table_v3.xlsx added to documents',
    date: 'Today',
    time: '10:42 AM',
    status: 'completed',
    user: 'Sarah Chen',
    userAvatar: 'SC',
    linkedEntity: { type: 'document', name: 'cap_table_v3.xlsx', id: 'doc-1' },
    comments: 2,
    attachments: 1,
  },
  {
    id: '2',
    type: 'approval',
    title: 'Payment approved by Michael Rodriguez',
    description: '$35.6M payment to Apex Capital approved',
    date: 'Today',
    time: '9:15 AM',
    status: 'completed',
    user: 'Michael Rodriguez',
    userAvatar: 'MR',
    linkedEntity: { type: 'payment', name: 'Apex Capital Payment', id: 'pay-1' },
  },
  {
    id: '3',
    type: 'milestone',
    title: 'Due Diligence Complete',
    description: 'All due diligence tasks have been completed',
    date: 'Yesterday',
    time: '4:30 PM',
    status: 'completed',
  },
  {
    id: '4',
    type: 'communication',
    title: 'Email sent to Innovation Ventures',
    description: 'KYC reminder sent - awaiting response',
    date: 'Yesterday',
    time: '2:00 PM',
    status: 'current',
    user: 'System',
    userAvatar: '🤖',
    linkedEntity: { type: 'stakeholder', name: 'Innovation Ventures', id: 'sh-3' },
  },
  {
    id: '5',
    type: 'document',
    title: 'SPA amendments uploaded',
    description: 'Legal team submitted revised SPA',
    date: 'Jan 15',
    time: '11:20 AM',
    status: 'completed',
    user: 'Legal Team',
    userAvatar: 'LT',
    linkedEntity: { type: 'document', name: 'SPA_amendments_v2.pdf', id: 'doc-2' },
    attachments: 1,
  },
  {
    id: '6',
    type: 'payment',
    title: 'Wire instructions received',
    description: 'Thornwood Holdings submitted bank details',
    date: 'Jan 14',
    time: '3:45 PM',
    status: 'completed',
    user: 'Thornwood Holdings',
    userAvatar: 'TH',
    linkedEntity: { type: 'stakeholder', name: 'Thornwood Holdings', id: 'sh-4' },
  },
  {
    id: '7',
    type: 'activity',
    title: 'Discrepancy detected',
    description: 'Name mismatch found between cap table and wire instructions',
    date: 'Jan 13',
    time: '9:00 AM',
    status: 'overdue',
    linkedEntity: { type: 'discrepancy', name: 'Name Mismatch - M. Rodriguez', id: 'disc-1' },
    comments: 5,
  },
];

export const TimelineCover: React.FC = () => {
  const [view, setView] = useState<'timeline' | 'milestones'>('timeline');
  const [expandedMilestone, setExpandedMilestone] = useState<string | null>('3');
  const [filterType, setFilterType] = useState<string>('all');
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<TimelineEvent | null>(null);

  const statusColors: Record<string, string> = {
    completed: '#00C853',
    current: '#007AFF',
    upcoming: '#8E8E93',
    overdue: '#FF3B30',
    blocked: '#FF9500',
  };

  const typeIcons: Record<string, React.ReactNode> = {
    milestone: <Flag className="w-4 h-4" />,
    activity: <Clock className="w-4 h-4" />,
    document: <FileText className="w-4 h-4" />,
    payment: <DollarSign className="w-4 h-4" />,
    approval: <Check className="w-4 h-4" />,
    communication: <Bell className="w-4 h-4" />,
  };

  const filteredEvents = filterType === 'all' 
    ? timelineEvents 
    : timelineEvents.filter(e => e.type === filterType);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Deal Timeline</h1>
          <p className="text-sm text-black/60 mt-1">Track progress and activity</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex gap-1 p-1 bg-black/5 rounded-xl">
            <button
              onClick={() => setView('timeline')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                view === 'timeline' ? 'bg-white text-black shadow-sm' : 'text-black/60 hover:text-black'
              }`}
            >
              Activity
            </button>
            <button
              onClick={() => setView('milestones')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                view === 'milestones' ? 'bg-white text-black shadow-sm' : 'text-black/60 hover:text-black'
              }`}
            >
              Milestones
            </button>
          </div>
          <button
            onClick={() => setShowAddEvent(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#007AFF] text-white rounded-xl text-sm font-medium hover:bg-[#0066CC] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Event
          </button>
        </div>
      </div>

      {/* Milestones View */}
      {view === 'milestones' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springConfig.standard}
          className="bg-white rounded-2xl shadow-sm p-6"
        >
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-black">Overall Progress</span>
              <span className="text-sm text-black/60">60% Complete</span>
            </div>
            <div className="h-2 bg-black/5 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#007AFF] to-[#00C853] rounded-full" style={{ width: '60%' }} />
            </div>
          </div>

          {/* Milestone Timeline */}
          <div className="relative">
            {/* Connecting Line */}
            <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-black/10" />

            {milestones.map((milestone, index) => (
              <motion.div
                key={milestone.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...springConfig.standard, delay: index * 0.05 }}
                className="relative mb-6 last:mb-0"
              >
                <div className="flex items-start gap-4">
                  {/* Status Indicator */}
                  <div
                    className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center ${
                      milestone.status === 'completed' ? 'bg-[#00C853]' :
                      milestone.status === 'current' ? 'bg-[#007AFF]' :
                      milestone.status === 'overdue' ? 'bg-[#FF3B30]' :
                      'bg-black/10'
                    }`}
                  >
                    {milestone.status === 'completed' ? (
                      <Check className="w-6 h-6 text-white" />
                    ) : milestone.status === 'current' ? (
                      <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                    ) : (
                      <span className="text-white font-medium">{index + 1}</span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <div
                      className={`bg-black/[0.02] rounded-xl p-4 cursor-pointer transition-colors hover:bg-black/[0.04] ${
                        expandedMilestone === milestone.id ? 'ring-2 ring-[#007AFF]/20' : ''
                      }`}
                      onClick={() => setExpandedMilestone(expandedMilestone === milestone.id ? null : milestone.id)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-black">{milestone.name}</h3>
                          <span
                            className="px-2 py-0.5 rounded-full text-xs font-medium capitalize"
                            style={{
                              backgroundColor: statusColors[milestone.status] + '20',
                              color: statusColors[milestone.status],
                            }}
                          >
                            {milestone.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-black/50">{milestone.date}</span>
                          {expandedMilestone === milestone.id ? (
                            <ChevronDown className="w-4 h-4 text-black/40" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-black/40" />
                          )}
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 bg-black/5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${milestone.progress}%`,
                              backgroundColor: statusColors[milestone.status],
                            }}
                          />
                        </div>
                        <span className="text-xs text-black/50">{milestone.progress}%</span>
                      </div>

                      {/* Expanded Tasks */}
                      <AnimatePresence>
                        {expandedMilestone === milestone.id && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="mt-4 pt-4 border-t border-black/5"
                          >
                            <div className="space-y-2">
                              {milestone.tasks.map((task, i) => (
                                <div key={i} className="flex items-center gap-3">
                                  <div
                                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                                      task.completed ? 'bg-[#00C853]' : 'bg-black/10'
                                    }`}
                                  >
                                    {task.completed && <Check className="w-3 h-3 text-white" />}
                                  </div>
                                  <span className={`text-sm ${task.completed ? 'text-black/50 line-through' : 'text-black'}`}>
                                    {task.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Activity Timeline View */}
      {view === 'timeline' && (
        <>
          {/* Filters */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-black/40" />
            {['all', 'milestone', 'activity', 'document', 'payment', 'approval'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterType === type
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-black/5 text-black/60 hover:bg-black/10'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>

          {/* Events */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={springConfig.standard}
            className="bg-white rounded-2xl shadow-sm overflow-hidden"
          >
            {filteredEvents.map((event, index) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ ...springConfig.standard, delay: index * 0.03 }}
                className="p-4 border-b border-black/5 last:border-0 hover:bg-black/[0.02] transition-colors cursor-pointer"
                onClick={() => setSelectedEvent(event)}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: statusColors[event.status] + '20' }}
                  >
                    <span style={{ color: statusColors[event.status] }}>
                      {typeIcons[event.type]}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium text-black">{event.title}</h4>
                        <p className="text-sm text-black/60 mt-0.5">{event.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-black/50">{event.date}</p>
                        {event.time && <p className="text-xs text-black/40">{event.time}</p>}
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="flex items-center gap-4 mt-3">
                      {event.user && (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center text-white text-xs">
                            {event.userAvatar}
                          </div>
                          <span className="text-xs text-black/50">{event.user}</span>
                        </div>
                      )}
                      {event.linkedEntity && (
                        <button className="flex items-center gap-1 text-xs text-[#007AFF] hover:underline">
                          <Link className="w-3 h-3" />
                          {event.linkedEntity.name}
                        </button>
                      )}
                      {event.comments !== undefined && event.comments > 0 && (
                        <span className="text-xs text-black/50">{event.comments} comments</span>
                      )}
                      {event.attachments !== undefined && event.attachments > 0 && (
                        <span className="text-xs text-black/50">{event.attachments} attachment</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                    <MoreVertical className="w-4 h-4 text-black/40" />
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </>
      )}

      {/* Add Event Modal */}
      <AnimatePresence>
        {showAddEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowAddEvent(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-black mb-4">Add Timeline Event</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Event Type</label>
                  <select className="w-full px-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20">
                    <option value="milestone">Milestone</option>
                    <option value="activity">Activity</option>
                    <option value="document">Document</option>
                    <option value="payment">Payment</option>
                    <option value="approval">Approval</option>
                    <option value="communication">Communication</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Title</label>
                  <input
                    type="text"
                    placeholder="Event title..."
                    className="w-full px-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Description</label>
                  <textarea
                    placeholder="Event description..."
                    rows={3}
                    className="w-full px-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 resize-none"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-black/70 mb-1">Date</label>
                    <input
                      type="date"
                      className="w-full px-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-black/70 mb-1">Time</label>
                    <input
                      type="time"
                      className="w-full px-4 py-2 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowAddEvent(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowAddEvent(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
                >
                  Add Event
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Detail Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: statusColors[selectedEvent.status] + '20' }}
                  >
                    <span style={{ color: statusColors[selectedEvent.status] }}>
                      {typeIcons[selectedEvent.type]}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-black">{selectedEvent.title}</h3>
                    <p className="text-sm text-black/50">{selectedEvent.date} {selectedEvent.time && `at ${selectedEvent.time}`}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-2 rounded-lg hover:bg-black/5"
                >
                  <span className="text-black/60">×</span>
                </button>
              </div>

              <p className="text-black/70 mb-4">{selectedEvent.description}</p>

              {selectedEvent.user && (
                <div className="flex items-center gap-3 p-3 bg-black/5 rounded-xl mb-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center text-white font-medium">
                    {selectedEvent.userAvatar}
                  </div>
                  <div>
                    <p className="font-medium text-black">{selectedEvent.user}</p>
                    <p className="text-xs text-black/50">Event creator</p>
                  </div>
                </div>
              )}

              {selectedEvent.linkedEntity && (
                <button className="w-full flex items-center justify-between p-3 bg-black/5 rounded-xl mb-4 hover:bg-black/10 transition-colors">
                  <div className="flex items-center gap-2">
                    <Link className="w-4 h-4 text-[#007AFF]" />
                    <span className="text-sm font-medium text-black">{selectedEvent.linkedEntity.name}</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-black/40" />
                </button>
              )}

              <div className="flex gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors">
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] font-medium hover:bg-[#FF3B30]/20 transition-colors">
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TimelineCover;
