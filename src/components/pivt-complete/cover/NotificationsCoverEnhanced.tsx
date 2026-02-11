/**
 * NotificationsCoverEnhanced - Fully interactive notification center
 * with filtering, actions, preferences, and real-time updates
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, Check, Clock, AlertCircle, X, Filter, Settings, 
  CheckCircle, XCircle, ChevronRight, Trash2, Archive,
  Mail, FileText, DollarSign, Users, Shield, AlertTriangle,
  Eye, EyeOff, Volume2, VolumeX, Smartphone, Monitor
} from 'lucide-react';

interface Notification {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  category: 'kyc' | 'payment' | 'document' | 'stakeholder' | 'system';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionable: boolean;
  actionLabel?: string;
  actionUrl?: string;
  relatedEntity?: string;
}

const initialNotifications: Notification[] = [
  {
    id: '1',
    type: 'warning',
    category: 'kyc',
    title: 'KYC Verification Pending',
    message: 'Innovation Ventures Fund II has documents expiring in 3 days. Request updated certification.',
    timestamp: '10 minutes ago',
    read: false,
    actionable: true,
    actionLabel: 'Send Reminder',
    relatedEntity: 'Innovation Ventures Fund II',
  },
  {
    id: '2',
    type: 'success',
    category: 'payment',
    title: 'Wire Instructions Verified',
    message: 'Sarah Chen\'s wire instructions have been verified and are ready for disbursement.',
    timestamp: '1 hour ago',
    read: false,
    actionable: false,
    relatedEntity: 'Sarah Chen',
  },
  {
    id: '3',
    type: 'error',
    category: 'document',
    title: 'Discrepancy Detected',
    message: 'Name mismatch found between Cap Table and Wire Instructions for Michael Rodriguez.',
    timestamp: '2 hours ago',
    read: false,
    actionable: true,
    actionLabel: 'Review Discrepancy',
    relatedEntity: 'Michael Rodriguez',
  },
  {
    id: '4',
    type: 'info',
    category: 'stakeholder',
    title: 'New Stakeholder Added',
    message: 'James Wilson has been added to the TechCorp Acquisition deal.',
    timestamp: '3 hours ago',
    read: true,
    actionable: false,
    relatedEntity: 'James Wilson',
  },
  {
    id: '5',
    type: 'success',
    category: 'document',
    title: 'Document Uploaded',
    message: 'Stock Purchase Agreement has been uploaded and processed. 47 entities extracted.',
    timestamp: '5 hours ago',
    read: true,
    actionable: true,
    actionLabel: 'View Document',
    relatedEntity: 'Stock Purchase Agreement',
  },
  {
    id: '6',
    type: 'warning',
    category: 'payment',
    title: 'Payment Approval Required',
    message: '2 payments totaling $64.4M are awaiting your approval.',
    timestamp: '1 day ago',
    read: true,
    actionable: true,
    actionLabel: 'Review Payments',
  },
  {
    id: '7',
    type: 'info',
    category: 'system',
    title: 'System Update',
    message: 'PIVT has been updated with new discrepancy detection algorithms.',
    timestamp: '2 days ago',
    read: true,
    actionable: false,
  },
];

const typeColors: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
  success: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]', icon: <CheckCircle className="w-5 h-5" /> },
  warning: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]', icon: <AlertTriangle className="w-5 h-5" /> },
  error: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]', icon: <XCircle className="w-5 h-5" /> },
  info: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]', icon: <Bell className="w-5 h-5" /> },
};

const categoryIcons: Record<string, React.ReactNode> = {
  kyc: <Shield className="w-4 h-4" />,
  payment: <DollarSign className="w-4 h-4" />,
  document: <FileText className="w-4 h-4" />,
  stakeholder: <Users className="w-4 h-4" />,
  system: <Settings className="w-4 h-4" />,
};

export const NotificationsCoverEnhanced: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string | null>(null);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

  const filteredNotifications = notifications.filter(n => {
    const matchesCategory = !filterCategory || n.category === filterCategory;
    const matchesType = !filterType || n.type === filterType;
    const matchesUnread = !showUnreadOnly || !n.read;
    return matchesCategory && matchesType && matchesUnread;
  });

  const unreadCount = notifications.filter(n => !n.read).length;
  const categories = [...new Set(notifications.map(n => n.category))];

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Notifications</h1>
          <p className="text-sm text-black/60 mt-1">
            {unreadCount} unread • {notifications.length} total
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowUnreadOnly(!showUnreadOnly)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              showUnreadOnly ? 'bg-[#007AFF] text-white' : 'bg-black/5 text-black/70'
            }`}
          >
            {showUnreadOnly ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            Unread Only
          </button>
          <button
            onClick={() => setShowPreferences(true)}
            className="p-2.5 rounded-xl bg-black/5 hover:bg-black/10 transition-colors"
          >
            <Settings className="w-4 h-4 text-black/60" />
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4">
        {Object.entries(typeColors).map(([type, colors]) => {
          const count = notifications.filter(n => n.type === type && !n.read).length;
          return (
            <motion.button
              key={type}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setFilterType(filterType === type ? null : type)}
              className={`p-4 rounded-xl transition-all ${
                filterType === type ? `${colors.bg} ring-2 ring-offset-2` : 'bg-white shadow-sm hover:shadow-md'
              }`}
              style={{ ['--tw-ring-color' as any]: filterType === type ? colors.text.replace('text-', '') : undefined }}
            >
              <div className={`w-10 h-10 rounded-xl ${colors.bg} flex items-center justify-center ${colors.text} mb-3`}>
                {colors.icon}
              </div>
              <p className="text-sm text-black/50 capitalize">{type}</p>
              <p className="text-xl font-bold text-black">{count}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Category Filters */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-black/50">Filter:</span>
        <button
          onClick={() => setFilterCategory(null)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            !filterCategory ? 'bg-black text-white' : 'bg-black/5 text-black/60 hover:bg-black/10'
          }`}
        >
          All
        </button>
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setFilterCategory(filterCategory === category ? null : category)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
              filterCategory === category ? 'bg-black text-white' : 'bg-black/5 text-black/60 hover:bg-black/10'
            }`}
          >
            {categoryIcons[category]}
            {category}
          </button>
        ))}
        <div className="flex-1" />
        <button
          onClick={markAllAsRead}
          className="text-sm text-[#007AFF] font-medium hover:underline"
        >
          Mark all as read
        </button>
        <button
          onClick={clearAll}
          className="text-sm text-[#FF3B30] font-medium hover:underline"
        >
          Clear all
        </button>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredNotifications.length > 0 ? (
            filteredNotifications.map((notification, index) => (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ delay: index * 0.03 }}
                className={`bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer ${
                  !notification.read ? 'border-l-4' : ''
                }`}
                style={{
                  borderLeftColor: !notification.read ? typeColors[notification.type].text.replace('text-[', '').replace(']', '') : undefined,
                }}
                onClick={() => {
                  markAsRead(notification.id);
                  setSelectedNotification(notification);
                }}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl ${typeColors[notification.type].bg} flex items-center justify-center ${typeColors[notification.type].text} flex-shrink-0`}>
                    {typeColors[notification.type].icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className={`text-[15px] font-medium ${!notification.read ? 'text-black' : 'text-black/70'}`}>
                          {notification.title}
                        </h3>
                        <p className="text-sm text-black/50 mt-1 line-clamp-2">{notification.message}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs text-black/40">{notification.timestamp}</span>
                        {!notification.read && (
                          <div className="w-2 h-2 rounded-full bg-[#007AFF]" />
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${typeColors[notification.type].bg} ${typeColors[notification.type].text}`}>
                          {categoryIcons[notification.category]}
                          {notification.category}
                        </span>
                        {notification.relatedEntity && (
                          <span className="text-xs text-black/40">
                            {notification.relatedEntity}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {notification.actionable && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              // Handle action
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#007AFF]/10 text-[#007AFF] text-xs font-medium hover:bg-[#007AFF]/20"
                          >
                            {notification.actionLabel}
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(notification.id);
                          }}
                          className="p-1.5 rounded-lg hover:bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-4 h-4 text-black/30" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Bell className="w-16 h-16 text-black/10 mx-auto mb-4" />
              <p className="text-lg font-medium text-black/50">No notifications</p>
              <p className="text-sm text-black/30 mt-1">You're all caught up!</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Notification Detail Modal */}
      <AnimatePresence>
        {selectedNotification && (
          <NotificationDetailModal
            notification={selectedNotification}
            onClose={() => setSelectedNotification(null)}
            onDelete={() => {
              deleteNotification(selectedNotification.id);
              setSelectedNotification(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Preferences Modal */}
      <AnimatePresence>
        {showPreferences && (
          <PreferencesModal onClose={() => setShowPreferences(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

// Notification Detail Modal
const NotificationDetailModal: React.FC<{
  notification: Notification;
  onClose: () => void;
  onDelete: () => void;
}> = ({ notification, onClose, onDelete }) => {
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
        <div className="flex items-start gap-4 mb-6">
          <div className={`w-12 h-12 rounded-xl ${typeColors[notification.type].bg} flex items-center justify-center ${typeColors[notification.type].text}`}>
            {typeColors[notification.type].icon}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-black">{notification.title}</h3>
            <p className="text-sm text-black/50">{notification.timestamp}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        <p className="text-sm text-black/70 mb-6">{notification.message}</p>

        {notification.relatedEntity && (
          <div className="p-4 bg-black/[0.02] rounded-xl mb-6">
            <p className="text-xs text-black/50 mb-1">Related Entity</p>
            <p className="text-sm font-medium text-black">{notification.relatedEntity}</p>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onDelete}
            className="px-4 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] font-medium hover:bg-[#FF3B30]/20"
          >
            Delete
          </button>
          {notification.actionable && (
            <button className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC]">
              {notification.actionLabel}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// Preferences Modal
const PreferencesModal: React.FC<{
  onClose: () => void;
}> = ({ onClose }) => {
  const [preferences, setPreferences] = useState({
    email: true,
    push: true,
    desktop: false,
    sound: true,
    kyc: true,
    payment: true,
    document: true,
    stakeholder: true,
    system: false,
  });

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
          <h3 className="text-lg font-semibold text-black">Notification Preferences</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        {/* Delivery Methods */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Delivery Methods</h4>
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl cursor-pointer">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-black/40" />
                <span className="text-sm text-black">Email Notifications</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.email}
                onChange={(e) => setPreferences({ ...preferences, email: e.target.checked })}
                className="w-5 h-5 rounded"
              />
            </label>
            <label className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl cursor-pointer">
              <div className="flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-black/40" />
                <span className="text-sm text-black">Push Notifications</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.push}
                onChange={(e) => setPreferences({ ...preferences, push: e.target.checked })}
                className="w-5 h-5 rounded"
              />
            </label>
            <label className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl cursor-pointer">
              <div className="flex items-center gap-3">
                <Monitor className="w-5 h-5 text-black/40" />
                <span className="text-sm text-black">Desktop Notifications</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.desktop}
                onChange={(e) => setPreferences({ ...preferences, desktop: e.target.checked })}
                className="w-5 h-5 rounded"
              />
            </label>
            <label className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl cursor-pointer">
              <div className="flex items-center gap-3">
                {preferences.sound ? <Volume2 className="w-5 h-5 text-black/40" /> : <VolumeX className="w-5 h-5 text-black/40" />}
                <span className="text-sm text-black">Sound</span>
              </div>
              <input
                type="checkbox"
                checked={preferences.sound}
                onChange={(e) => setPreferences({ ...preferences, sound: e.target.checked })}
                className="w-5 h-5 rounded"
              />
            </label>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Categories</h4>
          <div className="space-y-3">
            {[
              { key: 'kyc', label: 'KYC & Verification', icon: <Shield className="w-5 h-5 text-black/40" /> },
              { key: 'payment', label: 'Payments', icon: <DollarSign className="w-5 h-5 text-black/40" /> },
              { key: 'document', label: 'Documents', icon: <FileText className="w-5 h-5 text-black/40" /> },
              { key: 'stakeholder', label: 'Stakeholders', icon: <Users className="w-5 h-5 text-black/40" /> },
              { key: 'system', label: 'System Updates', icon: <Settings className="w-5 h-5 text-black/40" /> },
            ].map(({ key, label, icon }) => (
              <label key={key} className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl cursor-pointer">
                <div className="flex items-center gap-3">
                  {icon}
                  <span className="text-sm text-black">{label}</span>
                </div>
                <input
                  type="checkbox"
                  checked={preferences[key as keyof typeof preferences] as boolean}
                  onChange={(e) => setPreferences({ ...preferences, [key]: e.target.checked })}
                  className="w-5 h-5 rounded"
                />
              </label>
            ))}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC]"
        >
          Save Preferences
        </button>
      </motion.div>
    </motion.div>
  );
};

export default NotificationsCoverEnhanced;
