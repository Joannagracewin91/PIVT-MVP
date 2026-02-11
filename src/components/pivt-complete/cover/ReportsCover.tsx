import React from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { FileText, Download, RefreshCw, Check } from 'lucide-react';

interface Report {
  id: number;
  name: string;
  type: string;
  description: string;
  generated: string | null;
}

const reports: Report[] = [
  { id: 1, name: 'Closing Statement', type: 'PDF', description: 'Summary of all disbursements', generated: null },
  { id: 2, name: 'Waterfall Schedule', type: 'Excel', description: 'Detailed distribution breakdown', generated: '2025-01-10' },
  { id: 3, name: 'Tax Report (1099)', type: 'PDF', description: 'Tax form data for all US recipients', generated: null },
  { id: 4, name: 'Audit Trail', type: 'PDF', description: 'Complete transaction history', generated: null },
  { id: 5, name: 'Cap Table Export', type: 'Excel', description: 'Current ownership structure', generated: '2025-01-08' },
];

export const ReportsCover: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-black">Reports & Exports</h1>
        <p className="text-sm text-black/60 mt-1">Generate and download deal reports</p>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-2 gap-4">
        {reports.map((report, index) => (
          <motion.div
            key={report.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig.standard, delay: index * 0.05 }}
            className="bg-white rounded-xl p-5 shadow-sm"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
                <span>{report.type === 'PDF' ? '📕' : '📊'}</span>
              </div>
              {report.generated && (
                <span className="text-[11px] text-[#00C853] font-medium flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Ready
                </span>
              )}
            </div>
            <h3 className="text-[15px] font-medium text-black mb-1">{report.name}</h3>
            <p className="text-[12px] text-black/60 mb-4">{report.description}</p>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-black/50">
                {report.generated ? `Generated ${report.generated}` : 'Not generated'}
              </span>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/5 text-black/60 text-[12px] font-medium hover:bg-black/10 transition-colors">
                {report.generated ? (
                  <>
                    <Download className="w-3 h-3" />
                    Download
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3 h-3" />
                    Generate
                  </>
                )}
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
