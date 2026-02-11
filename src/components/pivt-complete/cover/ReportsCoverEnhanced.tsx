/**
 * ReportsCoverEnhanced - Fully interactive reporting center
 * with templates, generation, scheduling, and export capabilities
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Download, Calendar, Clock, Plus, Search, Filter,
  BarChart2, PieChart, TrendingUp, Users, DollarSign, Shield,
  X, ChevronRight, Play, Pause, Trash2, Copy, ExternalLink,
  CheckCircle, AlertCircle, Loader, Settings, Mail, Eye
} from 'lucide-react';

interface Report {
  id: string;
  name: string;
  type: 'deal_summary' | 'stakeholder_report' | 'payment_schedule' | 'kyc_status' | 'audit_trail' | 'custom';
  status: 'ready' | 'generating' | 'scheduled' | 'failed';
  format: 'pdf' | 'xlsx' | 'csv';
  generatedAt?: string;
  scheduledFor?: string;
  size?: string;
  pages?: number;
}

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: string;
  icon: React.ReactNode;
  fields: string[];
}

const reportTemplates: ReportTemplate[] = [
  {
    id: '1',
    name: 'Deal Summary',
    description: 'Comprehensive overview of deal status, stakeholders, and payments',
    type: 'deal_summary',
    icon: <BarChart2 className="w-6 h-6" />,
    fields: ['Deal Info', 'Stakeholders', 'Payments', 'Documents', 'Timeline'],
  },
  {
    id: '2',
    name: 'Stakeholder Report',
    description: 'Detailed stakeholder information including KYC and wire status',
    type: 'stakeholder_report',
    icon: <Users className="w-6 h-6" />,
    fields: ['Contact Info', 'Ownership', 'KYC Status', 'Wire Instructions', 'Documents'],
  },
  {
    id: '3',
    name: 'Payment Schedule',
    description: 'Complete payout schedule with amounts and wire details',
    type: 'payment_schedule',
    icon: <DollarSign className="w-6 h-6" />,
    fields: ['Payee', 'Amount', 'Wire Instructions', 'Status', 'Scheduled Date'],
  },
  {
    id: '4',
    name: 'KYC Status Report',
    description: 'Verification status for all stakeholders with document tracking',
    type: 'kyc_status',
    icon: <Shield className="w-6 h-6" />,
    fields: ['Stakeholder', 'Status', 'Documents', 'Expiration', 'Last Updated'],
  },
  {
    id: '5',
    name: 'Audit Trail',
    description: 'Complete history of all actions and changes in the deal',
    type: 'audit_trail',
    icon: <Clock className="w-6 h-6" />,
    fields: ['Timestamp', 'User', 'Action', 'Entity', 'Details'],
  },
  {
    id: '6',
    name: 'Custom Report',
    description: 'Build a custom report with selected fields and filters',
    type: 'custom',
    icon: <Settings className="w-6 h-6" />,
    fields: ['Customizable'],
  },
];

const initialReports: Report[] = [
  {
    id: '1',
    name: 'TechCorp Acquisition - Deal Summary',
    type: 'deal_summary',
    status: 'ready',
    format: 'pdf',
    generatedAt: '2025-01-12 14:30',
    size: '2.4 MB',
    pages: 15,
  },
  {
    id: '2',
    name: 'Stakeholder Report - Q1 2025',
    type: 'stakeholder_report',
    status: 'ready',
    format: 'xlsx',
    generatedAt: '2025-01-11 09:15',
    size: '856 KB',
  },
  {
    id: '3',
    name: 'Payment Schedule Export',
    type: 'payment_schedule',
    status: 'generating',
    format: 'csv',
  },
  {
    id: '4',
    name: 'Weekly KYC Status',
    type: 'kyc_status',
    status: 'scheduled',
    format: 'pdf',
    scheduledFor: 'Every Monday 9:00 AM',
  },
  {
    id: '5',
    name: 'Audit Trail - January 2025',
    type: 'audit_trail',
    status: 'ready',
    format: 'pdf',
    generatedAt: '2025-01-10 16:45',
    size: '1.8 MB',
    pages: 42,
  },
];

const typeColors: Record<string, { bg: string; text: string }> = {
  deal_summary: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]' },
  stakeholder_report: { bg: 'bg-[#5856D6]/10', text: 'text-[#5856D6]' },
  payment_schedule: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]' },
  kyc_status: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]' },
  audit_trail: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]' },
  custom: { bg: 'bg-black/5', text: 'text-black/70' },
};

const statusIcons: Record<string, React.ReactNode> = {
  ready: <CheckCircle className="w-4 h-4 text-[#00C853]" />,
  generating: <Loader className="w-4 h-4 text-[#007AFF] animate-spin" />,
  scheduled: <Calendar className="w-4 h-4 text-[#5856D6]" />,
  failed: <AlertCircle className="w-4 h-4 text-[#FF3B30]" />,
};

export const ReportsCoverEnhanced: React.FC = () => {
  const [reports, setReports] = useState<Report[]>(initialReports);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);
  const [showNewReportModal, setShowNewReportModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState<Report | null>(null);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const filteredReports = reports.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = !filterType || r.type === filterType;
    return matchesSearch && matchesType;
  });

  const types = [...new Set(reports.map(r => r.type))];

  const deleteReport = (id: string) => {
    setReports(prev => prev.filter(r => r.id !== id));
  };

  const generateReport = (template: ReportTemplate, format: 'pdf' | 'xlsx' | 'csv') => {
    const newReport: Report = {
      id: Date.now().toString(),
      name: `${template.name} - ${new Date().toLocaleDateString()}`,
      type: template.type as Report['type'],
      status: 'generating',
      format,
    };
    setReports(prev => [newReport, ...prev]);
    setShowNewReportModal(false);

    // Simulate generation
    setTimeout(() => {
      setReports(prev => prev.map(r => 
        r.id === newReport.id 
          ? { ...r, status: 'ready', generatedAt: new Date().toLocaleString(), size: '1.2 MB', pages: 12 }
          : r
      ));
    }, 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Reports</h1>
          <p className="text-sm text-black/60 mt-1">
            {reports.length} reports • {reports.filter(r => r.status === 'scheduled').length} scheduled
          </p>
        </div>
        <button
          onClick={() => setShowNewReportModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Report
        </button>
      </div>

      {/* Quick Templates */}
      <div className="grid grid-cols-3 gap-4">
        {reportTemplates.slice(0, 3).map((template, index) => (
          <motion.button
            key={template.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => setShowNewReportModal(true)}
            className="bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all text-left group"
          >
            <div className={`w-12 h-12 rounded-xl ${typeColors[template.type].bg} flex items-center justify-center ${typeColors[template.type].text} mb-4`}>
              {template.icon}
            </div>
            <h3 className="text-[15px] font-medium text-black mb-1">{template.name}</h3>
            <p className="text-xs text-black/50 line-clamp-2">{template.description}</p>
            <div className="flex items-center gap-1 mt-3 text-[#007AFF] opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-xs font-medium">Generate</span>
              <ChevronRight className="w-3 h-3" />
            </div>
          </motion.button>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reports..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20"
          />
        </div>
        <select
          value={filterType || ''}
          onChange={(e) => setFilterType(e.target.value || null)}
          className="px-4 py-2.5 rounded-xl bg-white border border-black/10 text-sm outline-none"
        >
          <option value="">All Types</option>
          {types.map(type => (
            <option key={type} value={type}>{type.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      {/* Reports List */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-black/5">
              <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Report</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Type</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Status</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Format</th>
              <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Generated</th>
              <th className="text-right px-5 py-3 text-xs font-medium text-black/50 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredReports.map((report) => (
              <tr
                key={report.id}
                className="border-b border-black/5 last:border-0 hover:bg-black/[0.02] cursor-pointer"
                onClick={() => setSelectedReport(report)}
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-black/40" />
                    <div>
                      <p className="text-sm font-medium text-black">{report.name}</p>
                      {report.size && (
                        <p className="text-xs text-black/50">{report.size} • {report.pages} pages</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${typeColors[report.type].bg} ${typeColors[report.type].text}`}>
                    {report.type.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    {statusIcons[report.status]}
                    <span className="text-sm text-black capitalize">{report.status}</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className="text-sm text-black/60 uppercase">{report.format}</span>
                </td>
                <td className="px-5 py-4">
                  <span className="text-sm text-black/60">
                    {report.generatedAt || report.scheduledFor || '-'}
                  </span>
                </td>
                <td className="px-5 py-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    {report.status === 'ready' && (
                      <>
                        <button className="p-2 rounded-lg hover:bg-black/5">
                          <Eye className="w-4 h-4 text-black/40" />
                        </button>
                        <button className="p-2 rounded-lg hover:bg-black/5">
                          <Download className="w-4 h-4 text-black/40" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => setShowScheduleModal(report)}
                      className="p-2 rounded-lg hover:bg-black/5"
                    >
                      <Calendar className="w-4 h-4 text-black/40" />
                    </button>
                    <button
                      onClick={() => deleteReport(report.id)}
                      className="p-2 rounded-lg hover:bg-black/5"
                    >
                      <Trash2 className="w-4 h-4 text-black/40" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Report Modal */}
      <AnimatePresence>
        {showNewReportModal && (
          <NewReportModal
            templates={reportTemplates}
            onClose={() => setShowNewReportModal(false)}
            onGenerate={generateReport}
          />
        )}
      </AnimatePresence>

      {/* Schedule Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <ScheduleModal
            report={showScheduleModal}
            onClose={() => setShowScheduleModal(null)}
            onSchedule={(schedule) => {
              setReports(prev => prev.map(r => 
                r.id === showScheduleModal.id 
                  ? { ...r, status: 'scheduled', scheduledFor: schedule }
                  : r
              ));
              setShowScheduleModal(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Report Detail Modal */}
      <AnimatePresence>
        {selectedReport && (
          <ReportDetailModal
            report={selectedReport}
            onClose={() => setSelectedReport(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// New Report Modal
const NewReportModal: React.FC<{
  templates: ReportTemplate[];
  onClose: () => void;
  onGenerate: (template: ReportTemplate, format: 'pdf' | 'xlsx' | 'csv') => void;
}> = ({ templates, onClose, onGenerate }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [format, setFormat] = useState<'pdf' | 'xlsx' | 'csv'>('pdf');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-black">Generate New Report</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        {!selectedTemplate ? (
          <div className="grid grid-cols-2 gap-4">
            {templates.map((template) => (
              <button
                key={template.id}
                onClick={() => setSelectedTemplate(template)}
                className="p-5 rounded-xl border-2 border-black/10 hover:border-[#007AFF] transition-colors text-left"
              >
                <div className={`w-12 h-12 rounded-xl ${typeColors[template.type].bg} flex items-center justify-center ${typeColors[template.type].text} mb-4`}>
                  {template.icon}
                </div>
                <h4 className="text-[15px] font-medium text-black mb-1">{template.name}</h4>
                <p className="text-xs text-black/50">{template.description}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-black/[0.02] rounded-xl">
              <div className={`w-12 h-12 rounded-xl ${typeColors[selectedTemplate.type].bg} flex items-center justify-center ${typeColors[selectedTemplate.type].text}`}>
                {selectedTemplate.icon}
              </div>
              <div>
                <h4 className="text-[15px] font-medium text-black">{selectedTemplate.name}</h4>
                <p className="text-xs text-black/50">{selectedTemplate.description}</p>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Included Fields</h4>
              <div className="flex flex-wrap gap-2">
                {selectedTemplate.fields.map((field) => (
                  <span key={field} className="px-3 py-1.5 bg-black/5 rounded-lg text-sm text-black/70">
                    {field}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Output Format</h4>
              <div className="grid grid-cols-3 gap-3">
                {(['pdf', 'xlsx', 'csv'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`py-3 rounded-xl text-sm font-medium uppercase transition-colors ${
                      format === f ? 'bg-black text-white' : 'bg-black/5 text-black/60 hover:bg-black/10'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setSelectedTemplate(null)}
                className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium"
              >
                Back
              </button>
              <button
                onClick={() => onGenerate(selectedTemplate, format)}
                className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC]"
              >
                Generate Report
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

// Schedule Modal
const ScheduleModal: React.FC<{
  report: Report;
  onClose: () => void;
  onSchedule: (schedule: string) => void;
}> = ({ report, onClose, onSchedule }) => {
  const [frequency, setFrequency] = useState('weekly');
  const [day, setDay] = useState('monday');
  const [time, setTime] = useState('09:00');
  const [sendEmail, setSendEmail] = useState(true);

  const getScheduleString = () => {
    if (frequency === 'daily') return `Every day at ${time}`;
    if (frequency === 'weekly') return `Every ${day} at ${time}`;
    if (frequency === 'monthly') return `Monthly on the 1st at ${time}`;
    return `Once at ${time}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-black">Schedule Report</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-black/70 mb-2">Frequency</label>
            <div className="grid grid-cols-4 gap-2">
              {['once', 'daily', 'weekly', 'monthly'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFrequency(f)}
                  className={`py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                    frequency === f ? 'bg-black text-white' : 'bg-black/5 text-black/60'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {frequency === 'weekly' && (
            <div>
              <label className="block text-sm font-medium text-black/70 mb-2">Day</label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm capitalize"
              >
                {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-black/70 mb-2">Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm"
            />
          </div>

          <label className="flex items-center justify-between p-4 bg-black/[0.02] rounded-xl cursor-pointer">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-black/40" />
              <span className="text-sm text-black">Send via email</span>
            </div>
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="w-5 h-5 rounded"
            />
          </label>

          <div className="p-4 bg-[#007AFF]/10 rounded-xl">
            <p className="text-sm text-[#007AFF] font-medium">{getScheduleString()}</p>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={() => onSchedule(getScheduleString())}
            className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC]"
          >
            Schedule
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Report Detail Modal
const ReportDetailModal: React.FC<{
  report: Report;
  onClose: () => void;
}> = ({ report, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4 mb-6">
          <div className={`w-12 h-12 rounded-xl ${typeColors[report.type].bg} flex items-center justify-center ${typeColors[report.type].text}`}>
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-black">{report.name}</h3>
            <p className="text-sm text-black/50 capitalize">{report.type.replace('_', ' ')}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-black/[0.02] rounded-xl">
            <p className="text-xs text-black/50 mb-1">Status</p>
            <div className="flex items-center gap-2">
              {statusIcons[report.status]}
              <span className="text-sm font-medium text-black capitalize">{report.status}</span>
            </div>
          </div>
          <div className="p-4 bg-black/[0.02] rounded-xl">
            <p className="text-xs text-black/50 mb-1">Format</p>
            <p className="text-sm font-medium text-black uppercase">{report.format}</p>
          </div>
          {report.size && (
            <div className="p-4 bg-black/[0.02] rounded-xl">
              <p className="text-xs text-black/50 mb-1">Size</p>
              <p className="text-sm font-medium text-black">{report.size}</p>
            </div>
          )}
          {report.pages && (
            <div className="p-4 bg-black/[0.02] rounded-xl">
              <p className="text-xs text-black/50 mb-1">Pages</p>
              <p className="text-sm font-medium text-black">{report.pages}</p>
            </div>
          )}
        </div>

        {report.status === 'ready' && (
          <div className="flex gap-3">
            <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10">
              <Eye className="w-4 h-4" />
              Preview
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC]">
              <Download className="w-4 h-4" />
              Download
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default ReportsCoverEnhanced;
