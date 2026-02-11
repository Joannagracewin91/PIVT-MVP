import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Search, Filter, Download, Clock, User, Monitor, Globe } from 'lucide-react';

interface AuditEntry {
  id: number;
  action: string;
  user: string;
  target: string;
  ip: string;
  device: string;
  time: string;
}

const auditLog: AuditEntry[] = [
  { id: 1, action: 'Payment Authorized', user: 'Sarah Chen', target: '$45M to First National', ip: '192.168.1.1', device: 'Chrome/Mac', time: '2025-01-12 14:32:01' },
  { id: 2, action: 'Document Uploaded', user: 'Mike Ross', target: 'Escrow Agreement v2', ip: '192.168.1.45', device: 'Safari/Mac', time: '2025-01-12 11:15:23' },
  { id: 3, action: 'KYC Approved', user: 'Compliance Agent', target: 'Apex Capital', ip: 'System', device: 'Agent', time: '2025-01-12 09:45:00' },
  { id: 4, action: 'User Invited', user: 'Sarah Chen', target: 'john@thornwood.com (Viewer)', ip: '192.168.1.1', device: 'Chrome/Mac', time: '2025-01-11 16:20:45' },
  { id: 5, action: 'Deal Created', user: 'Sarah Chen', target: 'Project ATLAS', ip: '192.168.1.1', device: 'Chrome/Mac', time: '2025-01-08 10:00:00' },
];

export const AuditCover: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLog = auditLog.filter(entry =>
    entry.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
    entry.target.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Audit Log</h1>
          <p className="text-sm text-black/60 mt-1">Complete transaction history</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/5 text-black/60 text-sm font-medium hover:bg-black/10 transition-colors">
          <Download className="w-4 h-4" />
          <span>Export</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/60" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search audit log..."
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20 transition-colors"
        />
      </div>

      {/* Audit Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springConfig.standard}
        className="bg-white rounded-2xl shadow-sm overflow-hidden"
      >
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-black/[0.02] text-[11px] text-black/60 uppercase tracking-wide font-medium text-black">
          <div className="col-span-3">Action</div>
          <div className="col-span-2">User</div>
          <div className="col-span-3">Target</div>
          <div className="col-span-2">Device</div>
          <div className="col-span-2">Timestamp</div>
        </div>

        {/* Table Body */}
        {filteredLog.map((entry, index) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ ...springConfig.standard, delay: index * 0.03 }}
            className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-black/5 last:border-0 hover:bg-black/[0.01] transition-colors"
          >
            <div className="col-span-3">
              <span className="text-[13px] font-medium text-black">{entry.action}</span>
            </div>
            <div className="col-span-2 flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-black/5 flex items-center justify-center">
                <User className="w-3 h-3 text-black/60" />
              </div>
              <span className="text-[13px] text-black/60">{entry.user}</span>
            </div>
            <div className="col-span-3">
              <span className="text-[13px] text-black/60">{entry.target}</span>
            </div>
            <div className="col-span-2 flex items-center gap-2">
              <Monitor className="w-3 h-3 text-black/50" />
              <span className="text-[12px] text-black/60">{entry.device}</span>
            </div>
            <div className="col-span-2 flex items-center gap-2">
              <Clock className="w-3 h-3 text-black/50" />
              <span className="text-[12px] text-black/60 font-mono">{entry.time}</span>
            </div>
          </motion.div>
        ))}

        {filteredLog.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-4xl mb-4">🔍</p>
            <p className="text-lg font-medium text-black">No entries found</p>
            <p className="text-sm text-black/60 mt-1">Try adjusting your search</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};
