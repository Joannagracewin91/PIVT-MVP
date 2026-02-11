/**
 * TeamRolesCover - Fully interactive team management with roles, permissions, and invitations
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Users, Shield, Plus, Search, MoreVertical, Mail, Phone,
  Edit2, Trash2, Check, X, ChevronDown, Crown, Eye, Lock,
  UserPlus, Settings, Key, Clock, AlertTriangle, Copy
} from 'lucide-react';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar: string;
  role: 'owner' | 'admin' | 'manager' | 'analyst' | 'viewer';
  status: 'active' | 'pending' | 'inactive';
  lastActive?: string;
  deals: number;
  joinedDate: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  memberCount: number;
  color: string;
}

const teamMembers: TeamMember[] = [
  {
    id: '1',
    name: 'Sarah Chen',
    email: 'sarah.chen@pivt.com',
    phone: '+1 (555) 123-4567',
    avatar: 'SC',
    role: 'owner',
    status: 'active',
    lastActive: 'Now',
    deals: 12,
    joinedDate: 'Jan 2024',
  },
  {
    id: '2',
    name: 'Michael Rodriguez',
    email: 'm.rodriguez@pivt.com',
    phone: '+1 (555) 234-5678',
    avatar: 'MR',
    role: 'admin',
    status: 'active',
    lastActive: '2 hours ago',
    deals: 8,
    joinedDate: 'Mar 2024',
  },
  {
    id: '3',
    name: 'Emily Watson',
    email: 'e.watson@pivt.com',
    avatar: 'EW',
    role: 'manager',
    status: 'active',
    lastActive: '1 day ago',
    deals: 5,
    joinedDate: 'Jun 2024',
  },
  {
    id: '4',
    name: 'David Park',
    email: 'd.park@pivt.com',
    avatar: 'DP',
    role: 'analyst',
    status: 'active',
    lastActive: '3 hours ago',
    deals: 3,
    joinedDate: 'Sep 2024',
  },
  {
    id: '5',
    name: 'Jennifer Liu',
    email: 'j.liu@pivt.com',
    avatar: 'JL',
    role: 'viewer',
    status: 'pending',
    deals: 0,
    joinedDate: 'Invited',
  },
  {
    id: '6',
    name: 'Robert Kim',
    email: 'r.kim@external.com',
    avatar: 'RK',
    role: 'viewer',
    status: 'inactive',
    lastActive: '30 days ago',
    deals: 2,
    joinedDate: 'Jul 2024',
  },
];

const roles: Role[] = [
  {
    id: 'owner',
    name: 'Owner',
    description: 'Full access to all features and settings',
    permissions: ['all'],
    memberCount: 1,
    color: '#FFD700',
  },
  {
    id: 'admin',
    name: 'Admin',
    description: 'Manage team, deals, and settings',
    permissions: ['manage_team', 'manage_deals', 'manage_settings', 'view_reports', 'approve_payments'],
    memberCount: 1,
    color: '#FF3B30',
  },
  {
    id: 'manager',
    name: 'Manager',
    description: 'Manage deals and approve payments',
    permissions: ['manage_deals', 'view_reports', 'approve_payments', 'edit_stakeholders'],
    memberCount: 1,
    color: '#007AFF',
  },
  {
    id: 'analyst',
    name: 'Analyst',
    description: 'View and edit deal data',
    permissions: ['view_deals', 'edit_deals', 'view_reports'],
    memberCount: 1,
    color: '#00C853',
  },
  {
    id: 'viewer',
    name: 'Viewer',
    description: 'View-only access to assigned deals',
    permissions: ['view_deals'],
    memberCount: 2,
    color: '#8E8E93',
  },
];

const allPermissions = [
  { id: 'manage_team', name: 'Manage Team', description: 'Add, remove, and modify team members' },
  { id: 'manage_deals', name: 'Manage Deals', description: 'Create and delete deals' },
  { id: 'manage_settings', name: 'Manage Settings', description: 'Modify organization settings' },
  { id: 'view_reports', name: 'View Reports', description: 'Access analytics and reports' },
  { id: 'approve_payments', name: 'Approve Payments', description: 'Approve payment disbursements' },
  { id: 'edit_stakeholders', name: 'Edit Stakeholders', description: 'Modify stakeholder information' },
  { id: 'view_deals', name: 'View Deals', description: 'View deal information' },
  { id: 'edit_deals', name: 'Edit Deals', description: 'Edit deal data and documents' },
];

export const TeamRolesCover: React.FC = () => {
  const [view, setView] = useState<'members' | 'roles'>('members');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMemberMenu, setShowMemberMenu] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('analyst');

  const roleColors: Record<string, string> = {
    owner: '#FFD700',
    admin: '#FF3B30',
    manager: '#007AFF',
    analyst: '#00C853',
    viewer: '#8E8E93',
  };

  const statusColors: Record<string, { bg: string; text: string }> = {
    active: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]' },
    pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]' },
    inactive: { bg: 'bg-[#8E8E93]/10', text: 'text-[#8E8E93]' },
  };

  const filteredMembers = teamMembers.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleInvite = () => {
    // Simulate invite
    console.log('Inviting:', inviteEmail, 'as', inviteRole);
    setShowInviteModal(false);
    setInviteEmail('');
    setInviteRole('analyst');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Team & Roles</h1>
          <p className="text-sm text-black/60 mt-1">Manage team members and permissions</p>
        </div>
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#007AFF] text-white rounded-xl text-sm font-medium hover:bg-[#0066CC] transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Invite Member
        </button>
      </div>

      {/* View Toggle */}
      <div className="flex gap-1 p-1 bg-black/5 rounded-xl w-fit">
        <button
          onClick={() => setView('members')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            view === 'members' ? 'bg-white text-black shadow-sm' : 'text-black/60 hover:text-black'
          }`}
        >
          <Users className="w-4 h-4" />
          Members ({teamMembers.length})
        </button>
        <button
          onClick={() => setView('roles')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            view === 'roles' ? 'bg-white text-black shadow-sm' : 'text-black/60 hover:text-black'
          }`}
        >
          <Shield className="w-4 h-4" />
          Roles ({roles.length})
        </button>
      </div>

      {/* Members View */}
      {view === 'members' && (
        <>
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
            <input
              type="text"
              placeholder="Search team members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white rounded-xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
            />
          </div>

          {/* Members Grid */}
          <div className="grid grid-cols-2 gap-4">
            {filteredMembers.map((member, index) => (
              <motion.div
                key={member.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springConfig.standard, delay: index * 0.05 }}
                className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedMember(member)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-medium"
                        style={{ backgroundColor: roleColors[member.role] }}
                      >
                        {member.avatar}
                      </div>
                      {member.status === 'active' && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#00C853] rounded-full border-2 border-white" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-black">{member.name}</h3>
                        {member.role === 'owner' && <Crown className="w-4 h-4 text-[#FFD700]" />}
                      </div>
                      <p className="text-xs text-black/50">{member.email}</p>
                    </div>
                  </div>
                  <div className="relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMemberMenu(showMemberMenu === member.id ? null : member.id);
                      }}
                      className="p-1 rounded hover:bg-black/5"
                    >
                      <MoreVertical className="w-4 h-4 text-black/40" />
                    </button>
                    <AnimatePresence>
                      {showMemberMenu === member.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="absolute right-0 top-8 z-10 bg-white rounded-lg shadow-lg border border-black/5 py-1 min-w-[150px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-black/70 hover:bg-black/5">
                            <Edit2 className="w-4 h-4" />
                            Edit
                          </button>
                          <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-black/70 hover:bg-black/5">
                            <Key className="w-4 h-4" />
                            Change Role
                          </button>
                          <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-black/70 hover:bg-black/5">
                            <Mail className="w-4 h-4" />
                            Send Email
                          </button>
                          {member.role !== 'owner' && (
                            <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#FF3B30] hover:bg-black/5">
                              <Trash2 className="w-4 h-4" />
                              Remove
                            </button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2 py-1 rounded-full text-xs font-medium capitalize"
                      style={{
                        backgroundColor: roleColors[member.role] + '20',
                        color: roleColors[member.role],
                      }}
                    >
                      {member.role}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${statusColors[member.status].bg} ${statusColors[member.status].text}`}>
                      {member.status}
                    </span>
                  </div>
                  <span className="text-xs text-black/40">{member.deals} deals</span>
                </div>

                {member.lastActive && (
                  <p className="text-xs text-black/40 mt-2 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {member.lastActive}
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </>
      )}

      {/* Roles View */}
      {view === 'roles' && (
        <div className="space-y-4">
          {roles.map((role, index) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springConfig.standard, delay: index * 0.05 }}
              className="bg-white rounded-xl shadow-sm p-6 cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedRole(role)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: role.color + '20' }}
                  >
                    <Shield className="w-6 h-6" style={{ color: role.color }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-black">{role.name}</h3>
                    <p className="text-sm text-black/60">{role.description}</p>
                  </div>
                </div>
                <span className="text-sm text-black/50">{role.memberCount} members</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {role.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2 py-1 bg-black/5 rounded-lg text-xs text-black/60"
                  >
                    {perm === 'all' ? 'All Permissions' : allPermissions.find(p => p.id === perm)?.name || perm}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Invite Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowInviteModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-black">Invite Team Member</h3>
                <button
                  onClick={() => setShowInviteModal(false)}
                  className="p-1 rounded-lg hover:bg-black/5"
                >
                  <X className="w-5 h-5 text-black/60" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="colleague@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  >
                    {roles.filter(r => r.id !== 'owner').map((role) => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </div>

                <div className="p-3 bg-black/5 rounded-xl">
                  <p className="text-xs text-black/50 mb-2">This role includes:</p>
                  <div className="flex flex-wrap gap-1">
                    {roles.find(r => r.id === inviteRole)?.permissions.map((perm) => (
                      <span key={perm} className="px-2 py-0.5 bg-white rounded text-xs text-black/70">
                        {allPermissions.find(p => p.id === perm)?.name || perm}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowInviteModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleInvite}
                  disabled={!inviteEmail}
                  className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send Invite
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Member Detail Modal */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedMember(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 bg-gradient-to-br from-black/5 to-transparent">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-medium"
                    style={{ backgroundColor: roleColors[selectedMember.role] }}
                  >
                    {selectedMember.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-semibold text-black">{selectedMember.name}</h3>
                      {selectedMember.role === 'owner' && <Crown className="w-5 h-5 text-[#FFD700]" />}
                    </div>
                    <p className="text-sm text-black/60">{selectedMember.email}</p>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-black/50">Role</span>
                  <span
                    className="px-3 py-1 rounded-full text-sm font-medium capitalize"
                    style={{
                      backgroundColor: roleColors[selectedMember.role] + '20',
                      color: roleColors[selectedMember.role],
                    }}
                  >
                    {selectedMember.role}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-black/50">Status</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${statusColors[selectedMember.status].bg} ${statusColors[selectedMember.status].text}`}>
                    {selectedMember.status}
                  </span>
                </div>
                {selectedMember.phone && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-black/50">Phone</span>
                    <span className="text-sm text-black">{selectedMember.phone}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-black/50">Deals Assigned</span>
                  <span className="text-sm text-black">{selectedMember.deals}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-black/50">Joined</span>
                  <span className="text-sm text-black">{selectedMember.joinedDate}</span>
                </div>
                {selectedMember.lastActive && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-black/50">Last Active</span>
                    <span className="text-sm text-black">{selectedMember.lastActive}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-black/5 flex gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors">
                  <Mail className="w-4 h-4" />
                  Email
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors">
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                {selectedMember.role !== 'owner' && (
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] font-medium hover:bg-[#FF3B30]/20 transition-colors">
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Role Detail Modal */}
      <AnimatePresence>
        {selectedRole && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedRole(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-4 mb-6">
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: selectedRole.color + '20' }}
                >
                  <Shield className="w-7 h-7" style={{ color: selectedRole.color }} />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-black">{selectedRole.name}</h3>
                  <p className="text-sm text-black/60">{selectedRole.memberCount} members</p>
                </div>
              </div>

              <p className="text-sm text-black/70 mb-4">{selectedRole.description}</p>

              <div className="space-y-2">
                <p className="text-xs font-medium text-black/50 uppercase">Permissions</p>
                {selectedRole.permissions[0] === 'all' ? (
                  <div className="p-3 bg-[#FFD700]/10 rounded-xl flex items-center gap-2">
                    <Crown className="w-5 h-5 text-[#FFD700]" />
                    <span className="text-sm font-medium text-[#FFD700]">Full Access to All Features</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {allPermissions.map((perm) => {
                      const hasPermission = selectedRole.permissions.includes(perm.id);
                      return (
                        <div
                          key={perm.id}
                          className={`p-3 rounded-xl flex items-center justify-between ${
                            hasPermission ? 'bg-[#00C853]/10' : 'bg-black/5'
                          }`}
                        >
                          <div>
                            <p className={`text-sm font-medium ${hasPermission ? 'text-black' : 'text-black/40'}`}>
                              {perm.name}
                            </p>
                            <p className={`text-xs ${hasPermission ? 'text-black/60' : 'text-black/30'}`}>
                              {perm.description}
                            </p>
                          </div>
                          {hasPermission ? (
                            <Check className="w-5 h-5 text-[#00C853]" />
                          ) : (
                            <Lock className="w-5 h-5 text-black/20" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedRole(null)}
                className="w-full mt-6 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TeamRolesCover;
