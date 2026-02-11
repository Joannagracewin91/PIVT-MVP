import React from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Bell, FileText, Check, Clock, DollarSign } from 'lucide-react';

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const notificationsList: Notification[] = [
  { id: 1, type: 'kyc', title: 'KYC Document Received', message: 'Thornwood Holdings submitted OFAC screening', time: '10 min ago', read: false },
  { id: 2, type: 'approval', title: 'Approval Required', message: '$45M payment to First National Bank needs your approval', time: '2 hours ago', read: false },
  { id: 3, type: 'deadline', title: 'Closing Reminder', message: 'Project ATLAS closes in 3 days', time: '1 day ago', read: false },
  { id: 4, type: 'payment', title: 'Payment Completed', message: '$1.2M sent to Legal Counsel', time: '2 days ago', read: true },
];

export const NotificationsCover: React.FC = () => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'kyc':
        return '📋';
      case 'approval':
        return '✅';
      case 'deadline':
        return '⏰';
      case 'payment':
        return '💸';
      default:
        return '🔔';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Notifications</h1>
          <p className="text-sm text-black/60 mt-1">
            {notificationsList.filter(n => !n.read).length} unread
          </p>
        </div>
        <button className="text-[13px] text-[#007AFF] font-medium hover:underline">
          Mark all read
        </button>
      </div>

      {/* Notifications List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springConfig.standard}
        className="bg-white rounded-2xl shadow-sm overflow-hidden"
      >
        {notificationsList.map((n, i) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ ...springConfig.standard, delay: i * 0.03 }}
            className={`p-5 flex items-start gap-4 border-b border-black/5 last:border-0 ${
              !n.read ? 'bg-[#007AFF]/5' : ''
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                !n.read ? 'bg-[#007AFF]' : 'bg-black/5'
              }`}
            >
              <span className={!n.read ? 'text-white' : ''}>{getIcon(n.type)}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className={`text-[14px] ${!n.read ? 'font-medium' : ''}`}>{n.title}</p>
                <span className="text-[12px] text-black/50">{n.time}</span>
              </div>
              <p className="text-[13px] text-black/50">{n.message}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
};
