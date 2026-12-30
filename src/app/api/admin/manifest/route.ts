import { NextRequest } from 'next/server';
import { adminJson, adminOptions, requireAdminAuth } from '@/lib/adminAuth';
import { getGhostlyLiveUrl } from '@/lib/adminMappers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return adminOptions();
}

export async function GET(request: NextRequest) {
  const unauthorized = requireAdminAuth(request);
  if (unauthorized) return unauthorized;

  const platformUrl = getGhostlyLiveUrl();
  const apiBaseUrl = `${platformUrl}/api/admin`;

  return adminJson({
    id: 'ghostly',
    name: 'Ghostly',
    tagline: 'Private, effortless anonymous real-time chat',
    category: 'Communication',
    logoIcon: 'MessageSquare',
    accentColor: 'from-indigo-500 to-violet-600',
    platformUrl,
    apiBaseUrl,
    iconUrl: `${platformUrl}/favicon.ico`,
    navigation: [
      { key: 'overview', title: 'Overview', icon: 'LayoutDashboard', type: 'overview' },
      { key: 'users', title: 'Users', icon: 'Users', type: 'resource', endpoint: '/users' },
      { key: 'conversations', title: 'Conversations', icon: 'MessageSquare', type: 'resource', endpoint: '/conversations' },
      { key: 'messages', title: 'Messages', icon: 'MessagesSquare', type: 'resource', endpoint: '/messages' },
      { key: 'blocks', title: 'Blocked Pairs', icon: 'ShieldOff', type: 'resource', endpoint: '/blocks' },
    ],
    kpis: [
      { key: 'totalUsers', label: 'Total Users', icon: 'Users', tone: 'default', source: 'overview.kpis.totalUsers' },
      { key: 'onlineUsers', label: 'Online Now', icon: 'Activity', tone: 'success', source: 'overview.kpis.onlineUsers' },
      { key: 'totalConversations', label: 'Conversations', icon: 'MessageSquare', tone: 'default', source: 'overview.kpis.totalConversations' },
      { key: 'totalMessages', label: 'Total Messages', icon: 'MessagesSquare', tone: 'default', source: 'overview.kpis.totalMessages' },
      { key: 'flaggedConversations', label: 'Flagged Chats', icon: 'AlertTriangle', tone: 'warning', source: 'overview.kpis.flaggedConversations' },
      { key: 'suspendedUsers', label: 'Suspended Users', icon: 'ShieldAlert', tone: 'danger', source: 'overview.kpis.suspendedUsers' },
      { key: 'totalBlocks', label: 'Active Blocks', icon: 'ShieldOff', tone: 'warning', source: 'overview.kpis.totalBlocks' },
    ],
    charts: [
      { key: 'dailyActivity', title: 'Daily Chat Activity', type: 'area', endpoint: '/overview', seriesKey: 'daily' },
      { key: 'monthlyActivity', title: 'Monthly Growth & Volume', type: 'bar', endpoint: '/overview', seriesKey: 'monthly' },
    ],
    resources: [
      {
        key: 'users',
        title: 'Users',
        singular: 'User',
        description: 'Anonymous Ghostly accounts, live online presence, block counts, and suspension controls.',
        endpoint: '/users',
        idField: 'id',
        searchable: true,
        searchPlaceholder: 'Search by name, @username, or UID…',
        defaultSort: { field: 'createdAt', order: 'desc' },
        filters: [
          {
            key: 'status',
            label: 'Status',
            options: [
              { value: 'all', label: 'All' },
              { value: 'Active', label: 'Active' },
              { value: 'Suspended', label: 'Suspended' },
              { value: 'Pending Approval', label: 'Pending' },
              { value: 'Rejected', label: 'Rejected' },
            ],
          },
          {
            key: 'online',
            label: 'Presence',
            options: [
              { value: 'all', label: 'All' },
              { value: 'true', label: 'Online Now' },
              { value: 'false', label: 'Offline' },
            ],
          },
        ],
        columns: [
          { key: 'name', label: 'Display Name', type: 'text' },
          { key: 'username', label: 'Handle', type: 'text' },
          { key: 'status', label: 'Status', type: 'badge' },
          { key: 'online', label: 'Online', type: 'boolean' },
          { key: 'blockedCount', label: 'Blocks', type: 'number' },
          { key: 'lastLogin', label: 'Last Seen', type: 'text' },
          { key: 'registeredDate', label: 'Joined', type: 'date' },
        ],
        detailFields: [
          { key: 'id', label: 'Firebase UID', type: 'text' },
          { key: 'email', label: 'Synthetic Auth Email', type: 'email' },
          { key: 'role', label: 'Role', type: 'badge' },
          { key: 'statusMessage', label: 'Bio / Status Message', type: 'longtext' },
          { key: 'suspensionReason', label: 'Suspension Reason', type: 'longtext' },
          { key: 'conversationCount', label: 'Conversations', type: 'number' },
          { key: 'messageCount', label: 'Messages Sent', type: 'number' },
        ],
        rowActions: [
          {
            key: 'suspend',
            label: 'Suspend',
            method: 'POST',
            path: '/users/:id/suspend',
            tone: 'warning',
            confirm: true,
            showWhen: { field: 'status', notEquals: 'Suspended' },
            body: {},
          },
          {
            key: 'unsuspend',
            label: 'Unsuspend',
            method: 'POST',
            path: '/users/:id/unsuspend',
            tone: 'success',
            confirm: false,
            showWhen: { field: 'status', equals: 'Suspended' },
            body: {},
          },
          {
            key: 'delete',
            label: 'Delete User',
            method: 'DELETE',
            path: '/users/:id',
            tone: 'danger',
            confirm: true,
          },
        ],
        createFields: [],
      },
      {
        key: 'conversations',
        title: 'Conversations',
        singular: 'Conversation',
        description: 'Direct 1-to-1 chats between Ghostly users with moderation status and cascade delete.',
        endpoint: '/conversations',
        idField: 'id',
        searchable: true,
        searchPlaceholder: 'Search participants or last message…',
        defaultSort: { field: 'updatedAt', order: 'desc' },
        filters: [
          {
            key: 'status',
            label: 'Status',
            options: [
              { value: 'all', label: 'All' },
              { value: 'Approved', label: 'Approved' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Rejected', label: 'Flagged / Rejected' },
            ],
          },
        ],
        columns: [
          { key: 'title', label: 'Participants', type: 'text' },
          { key: 'lastMessageText', label: 'Last Message', type: 'text' },
          { key: 'status', label: 'Status', type: 'badge' },
          { key: 'unreadTotal', label: 'Unread', type: 'number' },
          { key: 'updatedAt', label: 'Last Active', type: 'datetime' },
        ],
        detailFields: [
          { key: 'id', label: 'Chat ID', type: 'text' },
          { key: 'participants', label: 'Participant UIDs', type: 'text' },
          { key: 'messageCount', label: 'Total Messages', type: 'number' },
          { key: 'rejectionReason', label: 'Flag / Rejection Reason', type: 'longtext' },
          { key: 'link', label: 'App Path', type: 'url' },
        ],
        rowActions: [
          {
            key: 'approve',
            label: 'Approve',
            method: 'POST',
            path: '/conversations/:id/approve',
            tone: 'success',
            confirm: false,
            showWhen: { field: 'status', notEquals: 'Approved' },
            body: {},
          },
          {
            key: 'reject',
            label: 'Flag / Reject',
            method: 'POST',
            path: '/conversations/:id/reject',
            tone: 'warning',
            confirm: true,
            showWhen: { field: 'status', notEquals: 'Rejected' },
            body: { reason: 'Flagged by admin' },
          },
          {
            key: 'delete',
            label: 'Delete Chat',
            method: 'DELETE',
            path: '/conversations/:id',
            tone: 'danger',
            confirm: true,
          },
        ],
        createFields: [
          { key: 'participants', label: 'Two Participant UIDs (JSON array)', type: 'text', required: true },
          { key: 'title', label: 'Optional Label', type: 'text', required: false },
        ],
      },
      {
        key: 'messages',
        title: 'Messages',
        singular: 'Message',
        description: 'Cross-conversation message stream for content moderation, soft-delete, and restore.',
        endpoint: '/messages',
        idField: 'id',
        searchable: true,
        searchPlaceholder: 'Search message text, sender, or chat ID…',
        defaultSort: { field: 'createdAt', order: 'desc' },
        filters: [
          {
            key: 'status',
            label: 'Status',
            options: [
              { value: 'all', label: 'All' },
              { value: 'Active', label: 'Active' },
              { value: 'Edited', label: 'Edited' },
              { value: 'Deleted', label: 'Deleted' },
            ],
          },
        ],
        columns: [
          { key: 'senderName', label: 'Sender', type: 'text' },
          { key: 'text', label: 'Message', type: 'text' },
          { key: 'status', label: 'Status', type: 'badge' },
          { key: 'deliveryStatus', label: 'Delivery', type: 'badge' },
          { key: 'reactionCount', label: 'Reactions', type: 'number' },
          { key: 'createdAt', label: 'Sent At', type: 'datetime' },
        ],
        detailFields: [
          { key: 'chatId', label: 'Conversation ID', type: 'text' },
          { key: 'senderId', label: 'Sender UID', type: 'text' },
          { key: 'text', label: 'Full Text', type: 'longtext' },
          { key: 'hasReply', label: 'Is Reply', type: 'boolean' },
          { key: 'edited', label: 'Edited', type: 'boolean' },
          { key: 'deleted', label: 'Deleted', type: 'boolean' },
        ],
        rowActions: [
          {
            key: 'softDelete',
            label: 'Remove Text',
            method: 'DELETE',
            path: '/messages/:id',
            tone: 'warning',
            confirm: true,
            showWhen: { field: 'deleted', notEquals: true },
          },
          {
            key: 'restore',
            label: 'Restore',
            method: 'POST',
            path: '/messages/:id/restore',
            tone: 'success',
            confirm: false,
            showWhen: { field: 'deleted', equals: true },
            body: {},
          },
          {
            key: 'hardDelete',
            label: 'Delete Permanently',
            method: 'DELETE',
            path: '/messages/:id?hard=true',
            tone: 'danger',
            confirm: true,
          },
        ],
        createFields: [],
      },
      {
        key: 'blocks',
        title: 'Blocked Pairs',
        singular: 'Block',
        description: 'Active user-to-user block relationships derived from users.blockedUsers[].',
        endpoint: '/blocks',
        idField: 'id',
        searchable: true,
        searchPlaceholder: 'Search blocker or blocked @username…',
        defaultSort: { field: 'blockerName', order: 'asc' },
        filters: [
          {
            key: 'status',
            label: 'Status',
            options: [
              { value: 'all', label: 'All' },
              { value: 'Active', label: 'Active' },
            ],
          },
        ],
        columns: [
          { key: 'blockerName', label: 'Blocker', type: 'text' },
          { key: 'blockerUsername', label: 'Blocker Handle', type: 'text' },
          { key: 'blockedName', label: 'Blocked User', type: 'text' },
          { key: 'blockedUsername', label: 'Blocked Handle', type: 'text' },
          { key: 'status', label: 'Status', type: 'badge' },
        ],
        detailFields: [
          { key: 'blockerId', label: 'Blocker UID', type: 'text' },
          { key: 'blockedId', label: 'Blocked UID', type: 'text' },
        ],
        rowActions: [
          {
            key: 'unblock',
            label: 'Remove Block',
            method: 'DELETE',
            path: '/blocks/:id',
            tone: 'success',
            confirm: true,
          },
        ],
        createFields: [],
      },
    ],
  });
}
