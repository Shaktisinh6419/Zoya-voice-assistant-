import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  CreditCard,
  Bell,
  BarChart3,
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Plus,
  Trash2,
  Download,
  Send,
  Eye,
  Lock,
  Unlock,
  ChevronLeft,
  Sparkles,
  TrendingUp,
  DollarSign,
  UserCheck,
  Check,
  ExternalLink,
  ShieldAlert,
  LogIn,
  UserPlus,
  UserMinus,
  Palette,
  Sliders,
  Edit3,
  CheckSquare,
  Square,
  Filter,
  Activity,
  HardDrive,
  Zap,
  Clock,
  ArrowUpRight,
  Layers,
  Cpu,
} from 'lucide-react';

interface AdminPanelProps {
  onBackToApp: () => void;
  onLoginAsUser?: (user: any) => void;
}

export type AdminTab =
  | 'overview'
  | 'users'
  | 'content'
  | 'payments'
  | 'notifications'
  | 'reports'
  | 'rbac';

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBackToApp, onLoginAsUser }) => {
  // Admin Login Authentication Gate (token held strictly in memory, verified on server)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState<boolean>(false);
  const [adminStatusLoading, setAdminStatusLoading] = useState<boolean>(true);
  const isAdminAuthenticated = Boolean(adminToken);
  const [adminInputId, setAdminInputId] = useState('');
  const [adminInputPass, setAdminInputPass] = useState('');
  const [adminInputPassConfirm, setAdminInputPassConfirm] = useState('');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);

  // Authenticated fetch helper attaching server-verified Bearer token
  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) || {}),
    };
    if (adminToken) {
      headers.Authorization = `Bearer ${adminToken}`;
    }
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      setAdminToken(null);
      setAdminAuthError('Session expired. Please sign in again.');
    }
    return res;
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((data) => {
        if (active) setAdminNeedsSetup(Boolean(data?.needsSetup));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overviewRange, setOverviewRange] = useState<'24H' | '7D' | '30D' | '1Y'>('7D');
  const [loading, setLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Module 1: User Management State
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'All' | 'Verified' | 'Blocked' | 'FaceID' | 'SuperAdmin'>('All');
  const [selectedUserDetail, setSelectedUserDetail] = useState<any | null>(null);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'User',
    plan: 'Free',
  });

  // Module 2: Content Management State
  const [content, setContent] = useState<{
    banners: any[];
    suggestedPrompts: string[];
    categories: any[];
  }>({
    banners: [],
    suggestedPrompts: [],
    categories: [],
  });
  const [newPromptText, setNewPromptText] = useState('');
  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    category: 'Announcements',
    badge: 'NEW',
    active: true,
  });
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);

  // Module 3: Payments & Transactions State
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txnFilter, setTxnFilter] = useState<'All' | 'Pending' | 'Successful' | 'Rejected' | 'Refunded' | 'Failed'>('All');
  const [refundModalTxn, setRefundModalTxn] = useState<any | null>(null);
  const [refundReason, setRefundReason] = useState('Customer requested cancellation');
  const [rejectModalTxn, setRejectModalTxn] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('UTR નંબર બેંક સ્ટેટમેન્ટ સાથે મેચ થયો નથી');
  const [txnActionLoadingId, setTxnActionLoadingId] = useState<string | null>(null);

  // Module 4: Notifications Broadcast State
  const [notifications, setNotifications] = useState<any[]>([]);
  const [newNotif, setNewNotif] = useState({
    title: '',
    message: '',
    category: 'Important Update',
    target: 'all',
  });

  // Module 5: Reports & Analytics State (100% real data from server)
  const [serverOnline, setServerOnline] = useState<boolean>(true);
  const [apiLatencyMs, setApiLatencyMs] = useState<number | null>(null);
  const [reportsStats, setReportsStats] = useState<any>({
    totalUsers: 0,
    verifiedUsers: 0,
    blockedUsers: 0,
    faceIdUsers: 0,
    proUsers: 0,
    freeUsers: 0,
    totalRevenue: 0,
    totalCommission: 0,
    totalRefunded: 0,
    totalTransactions: 0,
    successfulTransactions: 0,
    refundedTransactions: 0,
    failedTransactions: 0,
    totalMinutes: 0,
    totalQueries: 0,
    activeUsersToday: 0,
    activeUsers7d: 0,
    activeWsConnections: 0,
    totalLiveSessions: 0,
    totalLiveTurns: 0,
    totalBanners: 0,
    activeBanners: 0,
    totalPrompts: 0,
    totalNotifications: 0,
    totalTeamMembers: 0,
    serverUptimeSec: 0,
    serverMemoryMb: 0,
    geminiKeyConfigured: false,
    series: { '24H': [], '7D': [], '30D': [], '1Y': [] },
    generatedAt: null,
  });

  // Module 6: Roles & Permissions (RBAC) State - Enhanced Member Add/Remove/Edit
  const [team, setTeam] = useState<any[]>([]);
  const [teamSearch, setTeamSearch] = useState('');
  const [teamRoleFilter, setTeamRoleFilter] = useState<string>('All');
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamModalTab, setTeamModalTab] = useState<'existing' | 'new'>('existing');
  const [newTeamMember, setNewTeamMember] = useState({
    name: '',
    email: '',
    role: 'Support Manager',
    department: 'Customer Support',
    permissions: ['view_users', 'verify_users', 'block_users', 'send_notifications'],
    status: 'Active',
  });
  const [memberToRemove, setMemberToRemove] = useState<any | null>(null);
  const [memberToEdit, setMemberToEdit] = useState<any | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Admin Theme & Wallpaper Customizer State
  const [adminTheme, setAdminTheme] = useState<string>(() => {
    return localStorage.getItem('zoya_admin_theme') || 'cyber-midnight';
  });
  const [adminWallpaper, setAdminWallpaper] = useState<string>(() => {
    return localStorage.getItem('zoya_admin_wallpaper') || 'aurora-glass';
  });
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);

  // Load all admin data when authenticated
  useEffect(() => {
    if (isAdminAuthenticated) {
      fetchAdminData();
    }
  }, [isAdminAuthenticated]);

  const formatUptime = (sec: number) => {
    if (!sec || sec < 60) return `${sec || 0}s`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins}m ${sec % 60}s`;
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const t0 = performance.now();
      const healthReq = fetch('/api/health')
        .then(async (r) => {
          const ms = Math.round(performance.now() - t0);
          const json = await r.json();
          setApiLatencyMs(ms);
          setServerOnline(r.ok && json.status === 'ok');
          return json;
        })
        .catch(() => {
          setServerOnline(false);
          setApiLatencyMs(null);
          return null;
        });

      const [uRes, cRes, tRes, nRes, rRes, teamRes] = await Promise.all([
        adminFetch('/api/admin/users').then((r) => r.json()),
        adminFetch('/api/admin/content').then((r) => r.json()),
        adminFetch('/api/admin/transactions').then((r) => r.json()),
        adminFetch('/api/admin/notifications').then((r) => r.json()),
        adminFetch('/api/admin/reports').then((r) => r.json()),
        adminFetch('/api/admin/team').then((r) => r.json()),
        healthReq,
      ]);

      if (uRes.users) setUsers(uRes.users);
      if (cRes.content) setContent(cRes.content);
      if (tRes.transactions) setTransactions(tRes.transactions);
      if (nRes.notifications) setNotifications(nRes.notifications);
      if (rRes.stats) setReportsStats(rRes.stats);
      if (teamRes.team) setTeam(teamRes.team);
    } catch (err) {
      console.error('Failed to load admin data:', err);
      setServerOnline(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError(null);

    const enteredId = adminInputId.trim();
    const enteredPass = adminInputPass;

    if (adminNeedsSetup) {
      if (enteredId.length < 3) {
        setAdminAuthError('Admin ID must be at least 3 characters.');
        return;
      }
      if (enteredPass.length < 8) {
        setAdminAuthError('Admin password must be at least 8 characters.');
        return;
      }
      if (enteredPass !== adminInputPassConfirm) {
        setAdminAuthError('Passwords do not match.');
        return;
      }
    }

    setAdminAuthLoading(true);
    try {
      const endpoint = adminNeedsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: enteredId, password: enteredPass }),
      });
      const data = await res.json();

      if (res.ok && data.success && data.token) {
        setAdminNeedsSetup(false);
        setAdminToken(String(data.token));
        setAdminInputId('');
        setAdminInputPass('');
        setAdminInputPassConfirm('');
        showFeedback(`Admin Access Granted: ${data.admin?.username || enteredId}`, 'success');
      } else {
        if (data?.needsSetup) {
          setAdminNeedsSetup(true);
        }
        setAdminAuthError(data.error || 'ખોટો Admin ID અથવા Password. કૃપા કરીને સાચી વિગતો દાખલ કરો.');
        setAdminInputPass('');
        setAdminInputPassConfirm('');
      }
    } catch {
      setAdminAuthError('Unable to reach server. Please try again.');
      setAdminInputPass('');
      setAdminInputPassConfirm('');
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAdminInputId('');
    setAdminInputPass('');
    setAdminInputPassConfirm('');
    showFeedback('Admin Console Locked', 'success');
  };

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  // 1. User Management Actions
  const handleToggleBlock = async (email: string) => {
    try {
      const res = await adminFetch('/api/admin/users/toggle-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.email === email ? { ...u, isBlocked: data.isBlocked } : u))
        );
        showFeedback(`User ${email} ${data.isBlocked ? 'Blocked' : 'Unblocked'}`);
      }
    } catch {
      showFeedback('Action failed', 'error');
    }
  };

  const handleToggleVerify = async (email: string) => {
    try {
      const res = await adminFetch('/api/admin/users/toggle-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.email === email ? { ...u, isVerified: data.isVerified } : u))
        );
        showFeedback(`User verification status updated`);
      }
    } catch {
      showFeedback('Action failed', 'error');
    }
  };

  const handleDeleteUser = (email: string) => {
    setUserToDelete(email);
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    const email = userToDelete;
    setIsDeletingUser(true);
    try {
      const res = await adminFetch(`/api/admin/users/${encodeURIComponent(email)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) => prev.filter((u) => u.email !== email));
        if (selectedUserDetail?.email === email) {
          setSelectedUserDetail(null);
        }
        setUserToDelete(null);
        showFeedback(`User account deleted permanently`);
      } else {
        showFeedback(data.error || 'Failed to delete user', 'error');
      }
    } catch {
      showFeedback('Failed to delete user', 'error');
    } finally {
      setIsDeletingUser(false);
    }
  };

  const handleUpdateRole = async (email: string, role: string) => {
    try {
      const res = await adminFetch('/api/admin/users/update-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.email === email ? { ...u, role } : u))
        );
        if (selectedUserDetail && selectedUserDetail.email === email) {
          setSelectedUserDetail((prev: any) => ({ ...prev, role }));
        }
        showFeedback(`Role updated to ${role} for ${email}`);
      }
    } catch {
      showFeedback('Failed to update role', 'error');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim() || !newUser.password) {
      showFeedback('Please fill all required fields', 'error');
      return;
    }

    try {
      const res = await adminFetch('/api/admin/users/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) => [data.user, ...prev]);
        setIsAddUserModalOpen(false);
        setNewUser({ name: '', email: '', password: '', role: 'User', plan: 'Free' });
        showFeedback(`User account ${data.user.email} created successfully!`);
      } else {
        showFeedback(data.error || 'Failed to create user', 'error');
      }
    } catch {
      showFeedback('Error creating user account', 'error');
    }
  };

  // 2. Content Management Actions
  const handleAddPrompt = async () => {
    if (!newPromptText.trim()) return;
    const updated = [...content.suggestedPrompts, newPromptText.trim()];
    try {
      const res = await adminFetch('/api/admin/content/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompts: updated }),
      });
      const data = await res.json();
      if (data.success) {
        setContent((prev) => ({ ...prev, suggestedPrompts: updated }));
        setNewPromptText('');
        showFeedback('New voice quick prompt added!');
      }
    } catch {
      showFeedback('Failed to update prompts', 'error');
    }
  };

  const handleDeletePrompt = async (index: number) => {
    const updated = content.suggestedPrompts.filter((_, i) => i !== index);
    try {
      await adminFetch('/api/admin/content/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompts: updated }),
      });
      setContent((prev) => ({ ...prev, suggestedPrompts: updated }));
      showFeedback('Prompt removed');
    } catch {
      showFeedback('Failed to delete', 'error');
    }
  };

  const handleToggleBanner = async (id: string) => {
    const updated = content.banners.map((b) =>
      b.id === id ? { ...b, active: !b.active } : b
    );
    try {
      await adminFetch('/api/admin/content/banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ banners: updated }),
      });
      setContent((prev) => ({ ...prev, banners: updated }));
      showFeedback('Banner status updated live!');
    } catch {}
  };

  const handleAddBanner = async () => {
    if (!newBanner.title.trim()) return;
    const bannerItem = {
      id: 'ban_' + Date.now(),
      ...newBanner,
    };
    const updated = [bannerItem, ...content.banners];
    try {
      await adminFetch('/api/admin/content/banners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ banners: updated }),
      });
      setContent((prev) => ({ ...prev, banners: updated }));
      setIsBannerModalOpen(false);
      setNewBanner({
        title: '',
        subtitle: '',
        category: 'Announcements',
        badge: 'NEW',
        active: true,
      });
      showFeedback('New live banner published without app update!');
    } catch {
      showFeedback('Failed to add banner', 'error');
    }
  };

  // 3. Payments & Transactions Actions
  const handleApproveTransaction = async (txn: any) => {
    setTxnActionLoadingId(txn.id);
    try {
      const res = await adminFetch('/api/admin/transactions/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: txn.id }),
      });
      const data = await res.json();
      if (data.success && data.transaction) {
        setTransactions((prev) =>
          prev.map((t) => (t.id === txn.id ? data.transaction : t))
        );
        if (data.upgradedEmail) {
          setUsers((prev) =>
            prev.map((u) =>
              String(u.email || '').toLowerCase() === data.upgradedEmail
                ? { ...u, plan: 'Pro', isPro: true }
                : u
            )
          );
        }
        fetchAdminData();
        showFeedback(`Pro Approved for ${txn.userEmail} (UTR: ${txn.utr || txn.id})`);
      } else {
        showFeedback(data.error || 'Approval failed', 'error');
      }
    } catch {
      showFeedback('Approval failed', 'error');
    } finally {
      setTxnActionLoadingId(null);
    }
  };

  const handleRejectTransaction = async () => {
    if (!rejectModalTxn) return;
    setTxnActionLoadingId(rejectModalTxn.id);
    try {
      const res = await adminFetch('/api/admin/transactions/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: rejectModalTxn.id, reason: rejectReason }),
      });
      const data = await res.json();
      if (data.success && data.transaction) {
        setTransactions((prev) =>
          prev.map((t) => (t.id === rejectModalTxn.id ? data.transaction : t))
        );
        setRejectModalTxn(null);
        fetchAdminData();
        showFeedback(`Transaction ${data.transaction.id} Rejected`);
      } else {
        showFeedback(data.error || 'Reject failed', 'error');
      }
    } catch {
      showFeedback('Reject failed', 'error');
    } finally {
      setTxnActionLoadingId(null);
    }
  };

  const handleProcessRefund = async () => {
    if (!refundModalTxn) return;
    try {
      const res = await adminFetch('/api/admin/transactions/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: refundModalTxn.id, refundReason }),
      });
      const data = await res.json();
      if (data.success) {
        setTransactions((prev) =>
          prev.map((t) => (t.id === refundModalTxn.id ? data.transaction : t))
        );
        setRefundModalTxn(null);
        fetchAdminData();
        showFeedback(`Transaction ${data.transaction.id} Refunded Successfully`);
      }
    } catch {
      showFeedback('Refund processing failed', 'error');
    }
  };

  // 4. Notifications Broadcast Actions
  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNotif.title.trim() || !newNotif.message.trim()) return;
    try {
      const res = await adminFetch('/api/admin/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newNotif),
      });
      const data = await res.json();
      if (data.success) {
        setNotifications((prev) => [data.notification, ...prev]);
        setNewNotif({
          title: '',
          message: '',
          category: 'Important Update',
          target: 'all',
        });
        showFeedback('Broadcast Notification Sent to all users!');
      }
    } catch {
      showFeedback('Failed to send notification', 'error');
    }
  };

  // 5. Reports & Analytics Export Actions
  const handleExportCSV = () => {
    const headers = ['User ID', 'Name', 'Email', 'Plan', 'Role', 'Status', 'Queries', 'Voice Minutes', 'Created At'];
    const rows = users.map((u) => [
      u.uid,
      `"${u.name}"`,
      u.email,
      u.plan,
      u.role,
      u.isBlocked ? 'Blocked' : 'Active',
      u.voiceQueries || 0,
      u.voiceMinutes || 0,
      u.createdAt,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zoya_business_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showFeedback('CSV Business Report Downloaded!');
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ users, transactions, reportsStats, exportDate: new Date() }, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `zoya_platform_data_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showFeedback('Full JSON Platform Data Downloaded!');
  };

  // 6. RBAC Team Actions - Add Member, Remove Member, Edit Role & Status
  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamMember.name.trim() || !newTeamMember.email.trim()) {
      showFeedback('કૃપા કરીને સભ્યનું નામ અને ઈમેઈલ દાખલ કરો (Name and email required)', 'error');
      return;
    }
    try {
      const res = await adminFetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTeamMember),
      });
      const data = await res.json();
      if (data.success) {
        setTeam(data.team);
        setIsTeamModalOpen(false);
        setNewTeamMember({
          name: '',
          email: '',
          role: 'Support Manager',
          department: 'Customer Support',
          permissions: ['view_users', 'verify_users', 'block_users', 'send_notifications'],
          status: 'Active',
        });
        // Also refresh users list so any role change is reflected
        fetchAdminData();
        showFeedback('સભ્ય સફળતાપૂર્વક ઉમેરાયો! (Member assigned role successfully!)');
      } else {
        showFeedback(data.error || 'Failed to add member', 'error');
      }
    } catch {
      showFeedback('સભ્ય ઉમેરવામાં ભૂલ આવી (Failed to update team member)', 'error');
    }
  };

  const handleConfirmRemoveMember = async () => {
    if (!memberToRemove) return;
    try {
      const res = await adminFetch(`/api/admin/team/${memberToRemove.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setTeam(data.team);
        setMemberToRemove(null);
        fetchAdminData();
        showFeedback(`સભ્ય ${memberToRemove.name} ને એડમિન રોલમાંથી દૂર કરવામાં આવ્યો! (Member removed)`);
      } else {
        showFeedback(data.error || 'Failed to remove member', 'error');
      }
    } catch {
      showFeedback('સભ્ય દૂર કરવામાં ભૂલ આવી (Failed to remove member)', 'error');
    }
  };

  const handleSaveEditMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberToEdit) return;
    try {
      const res = await adminFetch(`/api/admin/team/${memberToEdit.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: memberToEdit.role,
          department: memberToEdit.department,
          permissions: memberToEdit.permissions,
          status: memberToEdit.status,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTeam(data.team);
        setIsEditModalOpen(false);
        setMemberToEdit(null);
        fetchAdminData();
        showFeedback('સભ્યની પરમિશન અને રોલ સફળતાપૂર્વક અપડેટ થયા! (Permissions updated)');
      } else {
        showFeedback(data.error || 'Failed to update member', 'error');
      }
    } catch {
      showFeedback('અપડેટ કરવામાં ભૂલ આવી', 'error');
    }
  };

  const handleToggleMemberStatus = async (member: any) => {
    const newStatus = member.status === 'Active' ? 'Suspended' : 'Active';
    try {
      const res = await adminFetch(`/api/admin/team/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setTeam(data.team);
        showFeedback(
          newStatus === 'Active'
            ? `${member.name} નું એકાઉન્ટ સક્રિય (Active) કરવામાં આવ્યું!`
            : `${member.name} નું એકાઉન્ટ સ્થગિત (Suspended) કરવામાં આવ્યું!`
        );
      } else {
        showFeedback(data.error || 'Status update failed', 'error');
      }
    } catch {
      showFeedback('Status update failed', 'error');
    }
  };

  const handleSelectExistingUserForMember = (user: any) => {
    setNewTeamMember((prev) => ({
      ...prev,
      name: user.name,
      email: user.email,
      role: user.role === 'Super Admin' ? 'Super Admin' : 'Support Manager',
      department: user.role === 'Super Admin' ? 'Executive' : 'Customer Support',
    }));
    setTeamModalTab('new');
    showFeedback(`Selected ${user.name} (${user.email})`);
  };

  // Filtered users for search & category filter
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.role && u.role.toLowerCase().includes(userSearch.toLowerCase()));

    if (!matchesSearch) return false;

    if (userFilter === 'Verified') return u.isVerified === true;
    if (userFilter === 'Blocked') return u.isBlocked === true;
    if (userFilter === 'FaceID') return Boolean(u.hasFaceId);
    if (userFilter === 'SuperAdmin') return u.role === 'Super Admin';
    return true;
  });

  // Filtered transactions
  const filteredTxns = transactions.filter((t) => {
    if (txnFilter === 'All') return true;
    return t.status === txnFilter;
  });

  // Filtered team members for RBAC search & category filter
  const filteredTeam = team.filter((m) => {
    const query = teamSearch.toLowerCase().trim();
    const matchesSearch =
      !query ||
      m.name?.toLowerCase().includes(query) ||
      m.email?.toLowerCase().includes(query) ||
      m.role?.toLowerCase().includes(query) ||
      m.department?.toLowerCase().includes(query);

    if (!matchesSearch) return false;
    if (teamRoleFilter !== 'All') {
      return m.role === teamRoleFilter;
    }
    return true;
  });

  // Theme & Wallpaper Style Configurations
  const THEME_CONFIGS: Record<
    string,
    { name: string; bg: string; headerBg: string; cardBg: string; border: string; accent: string; glow: string }
  > = {
    'cyber-midnight': {
      name: 'Cosmic Aurora Glass (Default)',
      bg: 'bg-[#060814]',
      headerBg: 'bg-[#0a0e23]/80 backdrop-blur-xl',
      cardBg: 'bg-[#0c1026]/75 backdrop-blur-xl',
      border: 'border-white/10 hover:border-white/20',
      accent: 'from-purple-600 via-indigo-600 to-orange-400',
      glow: 'rgba(168, 85, 247, 0.25)',
    },
    'neon-aurora': {
      name: 'Neon Aurora',
      bg: 'bg-[#050a1c]',
      headerBg: 'bg-[#08112e]/80 backdrop-blur-xl',
      cardBg: 'bg-[#0b173c]/75 backdrop-blur-xl',
      border: 'border-cyan-500/30',
      accent: 'from-pink-500 via-purple-500 to-cyan-500',
      glow: 'rgba(6, 182, 212, 0.22)',
    },
    'dark-obsidian': {
      name: 'Dark Obsidian',
      bg: 'bg-[#040507]',
      headerBg: 'bg-[#090a0f]/80 backdrop-blur-xl',
      cardBg: 'bg-[#0d0e14]/75 backdrop-blur-xl',
      border: 'border-zinc-800',
      accent: 'from-zinc-200 to-zinc-400',
      glow: 'rgba(255, 255, 255, 0.1)',
    },
    'matrix-green': {
      name: 'Matrix Cyberpunk',
      bg: 'bg-[#020b06]',
      headerBg: 'bg-[#05160c]/80 backdrop-blur-xl',
      cardBg: 'bg-[#081e11]/75 backdrop-blur-xl',
      border: 'border-emerald-500/30',
      accent: 'from-emerald-500 to-teal-500',
      glow: 'rgba(16, 185, 129, 0.22)',
    },
    'deep-cosmos': {
      name: 'Deep Cosmos',
      bg: 'bg-[#070617]',
      headerBg: 'bg-[#0c0926]/80 backdrop-blur-xl',
      cardBg: 'bg-[#110d34]/75 backdrop-blur-xl',
      border: 'border-purple-600/30',
      accent: 'from-fuchsia-600 to-indigo-600',
      glow: 'rgba(192, 38, 211, 0.22)',
    },
  };

  const currentTheme = THEME_CONFIGS[adminTheme] || THEME_CONFIGS['cyber-midnight'];

  const handleSelectTheme = (themeKey: string) => {
    setAdminTheme(themeKey);
    localStorage.setItem('zoya_admin_theme', themeKey);
    showFeedback(`Theme changed to ${THEME_CONFIGS[themeKey]?.name || themeKey}`);
  };

  const handleSelectWallpaper = (wpKey: string) => {
    setAdminWallpaper(wpKey);
    localStorage.setItem('zoya_admin_wallpaper', wpKey);
    showFeedback(`Wallpaper pattern updated`);
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="relative w-screen h-screen overflow-hidden bg-[#070914] text-white flex flex-col items-center justify-center p-4 font-sans select-none">
        {/* Ambient Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

        {/* Security Gate Card */}
        <div className="relative z-10 w-full max-w-[400px] rounded-[32px] bg-[#0c1020]/95 border border-[#232c4a] p-8 shadow-2xl backdrop-blur-xl flex flex-col items-center">
          {/* Top Security Icon */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-600/30 mb-5">
            <Lock className="w-8 h-8 text-white" />
          </div>

          <h2 className="text-xl font-extrabold text-white tracking-wide">
            {adminNeedsSetup ? 'First-Time Admin Setup' : 'Admin Authentication'}
          </h2>
          <p className="text-xs text-white/60 text-center mt-1 mb-6">
            {adminNeedsSetup
              ? 'Create your admin credentials once to lock this console.'
              : 'Restricted Console Access • Authorized Security Clearance'}
          </p>

          {/* Error Message */}
          {adminAuthError && (
            <div className="w-full mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{adminAuthError}</span>
            </div>
          )}

          {adminStatusLoading ? (
            <div className="py-8 flex items-center justify-center text-white/60 text-xs gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Checking security status...</span>
            </div>
          ) : (
            <form onSubmit={handleAdminAuthSubmit} className="w-full space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                  Admin ID
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={adminInputId}
                    onChange={(e) => setAdminInputId(e.target.value)}
                    placeholder={adminNeedsSetup ? 'Choose Admin ID (min 3 chars)' : 'Enter Admin ID'}
                    required
                    autoFocus
                    autoComplete="username"
                    aria-label="Admin ID"
                    className="w-full bg-[#121629] border border-[#232c4a] focus:border-purple-500 text-white rounded-2xl px-4 py-3 text-sm placeholder-white/55 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                  {adminNeedsSetup ? 'New Password (min 8 chars)' : 'Password'}
                </label>
                <div className="relative flex items-center">
                  <input
                    type="password"
                    value={adminInputPass}
                    onChange={(e) => setAdminInputPass(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete={adminNeedsSetup ? 'new-password' : 'current-password'}
                    aria-label="Admin password"
                    className="w-full bg-[#121629] border border-[#232c4a] focus:border-purple-500 text-white rounded-2xl px-4 py-3 text-sm placeholder-white/55 focus:outline-none tracking-widest transition-colors font-mono"
                  />
                </div>
              </div>

              {adminNeedsSetup && (
                <div>
                  <label className="block text-[11px] font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                    Confirm Password
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="password"
                      value={adminInputPassConfirm}
                      onChange={(e) => setAdminInputPassConfirm(e.target.value)}
                      placeholder="••••••••"
                      required
                      autoComplete="new-password"
                      aria-label="Confirm admin password"
                      className="w-full bg-[#121629] border border-[#232c4a] focus:border-purple-500 text-white rounded-2xl px-4 py-3 text-sm placeholder-white/55 focus:outline-none tracking-widest transition-colors font-mono"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={adminAuthLoading}
                className="w-full mt-2 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold tracking-wide shadow-lg shadow-purple-600/30 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {adminAuthLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>{adminNeedsSetup ? 'Save Admin & Open Console' : 'Verify & Access Console'}</span>
                  </>
                )}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onBackToApp}
            className="mt-5 text-xs text-white/40 hover:text-white/80 transition-colors flex items-center space-x-1.5 cursor-pointer py-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Cancel & Return to App</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden ${currentTheme.bg} text-white flex flex-col font-sans select-none transition-colors duration-500`}
    >
      {/* Background Wallpaper Pattern (Matches reference image UI) */}
      {(adminWallpaper === 'aurora-glass' || adminWallpaper === 'mesh') && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
          {/* Luminous Purple-Indigo Aurora Nebula */}
          <div
            className="absolute -top-40 right-[-10%] w-[750px] h-[750px] rounded-full blur-[160px] opacity-35 animate-pulse"
            style={{
              background: 'radial-gradient(circle, rgba(147, 51, 234, 0.45) 0%, rgba(99, 102, 241, 0.3) 50%, transparent 70%)',
              animationDuration: '12s',
            }}
          />
          {/* Warm Glowing Peach-Orange Radiant Nebula */}
          <div
            className="absolute top-[35%] left-[-10%] w-[700px] h-[700px] rounded-full blur-[170px] opacity-25"
            style={{
              background: 'radial-gradient(circle, rgba(251, 146, 60, 0.45) 0%, rgba(244, 63, 94, 0.3) 45%, transparent 70%)',
            }}
          />
          {/* Cyan-Electric Blue Highlight Orb */}
          <div
            className="absolute -bottom-32 right-[25%] w-[550px] h-[550px] rounded-full blur-[140px] opacity-20"
            style={{
              background: 'radial-gradient(circle, rgba(6, 182, 212, 0.4) 0%, rgba(59, 130, 246, 0.25) 50%, transparent 70%)',
            }}
          />
          {/* Cyber Dot-Matrix Grid */}
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.2) 1.2px, transparent 1.2px)',
              backgroundSize: '24px 24px',
            }}
          />
          {/* Soft Diagonal Lines */}
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'linear-gradient(45deg, rgba(255, 255, 255, 0.4) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
          {/* Perimeter Vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(6,8,20,0.85)_100%)]" />
        </div>
      )}
      {adminWallpaper === 'grid' && (
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.07) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
      )}
      {adminWallpaper === 'cosmic' && (
        <div className="absolute inset-0 pointer-events-none opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-800/20 via-purple-950/20 to-transparent" />
      )}
      {adminWallpaper === 'minimal' && (
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/[0.02] to-transparent" />
      )}

      {/* Top Admin Header Bar */}
      <header
        className={`w-full ${currentTheme.headerBg} border-b ${currentTheme.border} px-4 sm:px-8 py-3.5 flex items-center justify-between z-30 shrink-0 transition-colors duration-300`}
      >
        <div className="flex items-center space-x-3">
          <div
            className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${currentTheme.accent} flex items-center justify-center shadow-lg shadow-purple-500/20`}
          >
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-black text-white tracking-wider uppercase">
                Zoya Admin Portal
              </h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-mono font-bold">
                PROD v2.4
              </span>
            </div>
            <p className="text-[11px] text-white/50 font-mono">
              The 6 Core Management Pillars • Real Account Telemetry
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          {/* Authenticated Admin Identity */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-purple-500/10 border border-purple-500/30">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-purple-200 font-mono font-semibold">Admin: Kali</span>
          </div>

          {/* Theme & Wallpaper Selector Button */}
          <button
            onClick={() => setIsThemeModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer"
            title="થીમ અને વૉલપેપર બદલો (Theme & Wallpaper)"
          >
            <Palette className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline text-[11px]">થીમ & Wallpaper</span>
          </button>

          <button
            onClick={fetchAdminData}
            disabled={loading}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
            title="Refresh Real-Time Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-purple-400' : ''}`} />
          </button>

          <button
            onClick={handleAdminLogout}
            className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer active:scale-95"
            title="Lock Admin Session"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lock</span>
          </button>

          <button
            onClick={onBackToApp}
            className={`px-3.5 py-2 rounded-xl bg-gradient-to-r ${currentTheme.accent} hover:opacity-90 text-white text-xs font-bold tracking-wide flex items-center space-x-1.5 shadow-lg shadow-purple-600/20 transition-all cursor-pointer active:scale-95`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to App</span>
          </button>
        </div>
      </header>

      {/* Toast Notification Alert */}
      {feedbackMsg && (
        <div
          className={`absolute top-16 right-6 z-50 px-4 py-2.5 rounded-2xl border text-xs font-semibold shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-3 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300'
              : 'bg-rose-950/90 border-rose-500/50 text-rose-300'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          )}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Main Container with 7 Tab Switcher */}
      <div className="flex-1 flex flex-col sm:flex-row overflow-hidden relative z-10">
        {/* Left Side Navigation (Desktop Sidebar / Mobile Top Pill Bar) */}
        <aside className="w-full sm:w-64 bg-[#080c20]/80 backdrop-blur-2xl border-b sm:border-b-0 sm:border-r border-white/10 p-2 sm:p-4 flex sm:flex-col overflow-x-auto sm:overflow-y-auto space-x-2 sm:space-x-0 sm:space-y-1.5 shrink-0 no-scrollbar">
          <div className="hidden sm:block text-[10px] font-mono uppercase tracking-widest text-white/40 px-3 py-2">
            Admin Console • કંટ્રોલ સેન્ટર
          </div>

          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-orange-500 text-white shadow-lg shadow-purple-600/30 font-bold border border-white/20'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-purple-300" />
            <span>0. Overview (ડેશબોર્ડ)</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'users'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>1. User Management</span>
          </button>

          <button
            onClick={() => setActiveTab('content')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'content'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>2. Content Management</span>
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>3. Payments & Txns</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>4. Notifications</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>5. Reports & Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab('rbac')}
            className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'rbac'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 font-bold'
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>6. Roles & Permissions</span>
          </button>
        </aside>

        {/* Tab Content Display Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-transparent no-scrollbar relative z-10">
          {/* =========================================================
              MODULE 0: OVERVIEW & INTELLIGENCE DASHBOARD (Matches User Reference)
          ========================================================== */}
          {activeTab === 'overview' && (() => {
            const totalUsersCount = users.length;
            const activeUsersCount = users.filter((u) => !u.isBlocked).length;
            const verifiedUsersCount = users.filter((u) => u.isVerified).length;
            const faceIdUsersCount = users.filter((u) => u.hasFaceId).length;
            const proUsersCount = users.filter((u) =>
              String(u.plan || '').toLowerCase().includes('pro')
            ).length;
            const totalTxnsCount = transactions.length;
            const successTxnsCount = transactions.filter((t) => t.status === 'Successful').length;
            const refundedTxnsCount = transactions.filter((t) => t.status === 'Refunded').length;
            const failedTxnsCount = transactions.filter((t) => t.status === 'Failed').length;

            const verifiedPct = totalUsersCount
              ? Math.round((verifiedUsersCount / totalUsersCount) * 100)
              : 0;
            const faceIdPct = totalUsersCount
              ? Math.round((faceIdUsersCount / totalUsersCount) * 100)
              : 0;
            const paymentSuccessPct = totalTxnsCount
              ? Math.round((successTxnsCount / totalTxnsCount) * 100)
              : 0;
            const activeBannerPct = reportsStats.totalBanners
              ? Math.round((reportsStats.activeBanners / reportsStats.totalBanners) * 100)
              : 0;

            const chartData: { label: string; signups: number; revenue: number; txnCount: number }[] =
              reportsStats.series?.[overviewRange] || [];
            const maxRevenue = Math.max(...chartData.map((d) => d.revenue), 0);
            const maxSignups = Math.max(...chartData.map((d) => d.signups), 0);
            const hasChartActivity = maxRevenue > 0 || maxSignups > 0;
            const totalRangeRevenue = chartData.reduce((s, d) => s + d.revenue, 0);
            const totalRangeSignups = chartData.reduce((s, d) => s + d.signups, 0);
            const peakPoint = chartData.reduce(
              (best, curr) =>
                curr.revenue + curr.signups * 500 > best.revenue + best.signups * 500
                  ? curr
                  : best,
              chartData[0] || { label: '-', signups: 0, revenue: 0, txnCount: 0 }
            );

            return (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Header Telemetry Banner */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 shadow-2xl relative overflow-hidden">
                <div className="absolute -top-12 -right-12 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                        serverOnline
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          serverOnline ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'
                        }`}
                      />
                      {serverOnline ? 'SERVER ONLINE' : 'SERVER OFFLINE'}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20">
                      <Zap className="w-3 h-3 mr-1" />
                      {apiLatencyMs !== null ? `${apiLatencyMs}ms API` : 'Measuring...'}
                    </span>
                    <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono text-white/60 bg-white/5 border border-white/10">
                      Uptime: {formatUptime(reportsStats.serverUptimeSec)} • {reportsStats.activeWsConnections} Live WS
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
                    Zoya AI • Command Center (ડેશબોર્ડ કંટ્રોલ)
                  </h2>
                  <p className="text-xs text-white/60 mt-0.5">
                    Real data from live server store & telemetry
                    {reportsStats.generatedAt
                      ? ` • Synced ${new Date(reportsStats.generatedAt).toLocaleTimeString()}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 relative z-10">
                  <button
                    onClick={() => {
                      setActiveTab('rbac');
                      setIsTeamModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-2xl bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer shadow-lg shadow-indigo-600/20 active:scale-95"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-indigo-400" />
                    <span>+ સભ્ય ઉમેરો (Add Member)</span>
                  </button>

                  <button
                    onClick={() => {
                      setActiveTab('users');
                      setIsAddUserModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-2xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer shadow-lg shadow-purple-600/20 active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5 text-purple-400" />
                    <span>+ વપરાશકર્તા (Add User)</span>
                  </button>

                  <button
                    onClick={() => setIsThemeModalOpen(true)}
                    className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-white/90 text-xs font-bold flex items-center space-x-1.5 transition-all cursor-pointer active:scale-95"
                  >
                    <Palette className="w-3.5 h-3.5 text-cyan-400" />
                    <span>થીમ & Wallpaper</span>
                  </button>
                </div>
              </div>

              {/* Top 4 KPI Metric Cards (100% Real Computed Values) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Total Registered Users */}
                <div className="p-5 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 hover:border-purple-500/40 transition-all shadow-xl hover:shadow-purple-500/10 group">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-white/60">કુલ વપરાશકર્તાઓ (Users)</span>
                    <div className="w-9 h-9 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 group-hover:scale-105 transition-transform">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline space-x-2 mb-2">
                    <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      {totalUsersCount.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[11px] font-bold text-purple-300 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full">
                      {verifiedPct}% Verified
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/50 pt-2 border-t border-white/5">
                    <span>સક્રિય: {activeUsersCount}</span>
                    <span className="text-purple-300 font-medium">વેરિફાઇડ: {verifiedUsersCount}</span>
                  </div>
                </div>

                {/* 2. Real Recorded Revenue */}
                <div className="p-5 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 hover:border-emerald-500/40 transition-all shadow-xl hover:shadow-emerald-500/10 group">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-white/60">કુલ આવક (Recorded Revenue)</span>
                    <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300 group-hover:scale-105 transition-transform">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline space-x-2 mb-2">
                    <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      ₹{Number(reportsStats.totalRevenue || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                      {successTxnsCount} Paid
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/50 pt-2 border-t border-white/5">
                    <span>{proUsersCount} Pro Plans</span>
                    <span className="text-amber-300 font-medium">
                      {refundedTxnsCount} Refund • {failedTxnsCount} Fail
                    </span>
                  </div>
                </div>

                {/* 3. Recorded Voice Usage */}
                <div className="p-5 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 hover:border-orange-500/40 transition-all shadow-xl hover:shadow-orange-500/10 group">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-white/60">વૉઇસ વપરાશ (Voice Usage)</span>
                    <div className="w-9 h-9 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-300 group-hover:scale-105 transition-transform">
                      <HardDrive className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline space-x-2 mb-2">
                    <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      {Number(reportsStats.totalMinutes || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-white/50 font-mono">Mins</span>
                    <span className="text-[10px] font-bold text-orange-400 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded-full ml-auto">
                      {reportsStats.totalQueries || 0} Queries
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#070b1a] rounded-full p-[2px] border border-white/10 shadow-inner overflow-hidden relative mb-2">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-500 to-orange-400 relative shadow-lg shadow-purple-500/40 transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          totalUsersCount > 0
                            ? Math.round((reportsStats.totalMinutes / (totalUsersCount * 60)) * 100)
                            : 0
                        )}%`,
                      }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/70 rounded-full" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/50 pt-1">
                    <span>{reportsStats.totalLiveSessions || 0} Live WS (session)</span>
                    <span className="text-orange-300 font-medium">{faceIdUsersCount} Face ID</span>
                  </div>
                </div>

                {/* 4. Payment Success & Live Server Latency */}
                <div className="p-5 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 hover:border-cyan-500/40 transition-all shadow-xl hover:shadow-cyan-500/10 group">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-white/60">પેમેન્ટ સક્સેસ & સર્વર (Health)</span>
                    <div className="w-9 h-9 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 group-hover:scale-105 transition-transform">
                      <Zap className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline space-x-2 mb-2">
                    <span className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      {paymentSuccessPct}%
                    </span>
                    <span className="text-[11px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full ml-auto">
                      {apiLatencyMs !== null ? `${apiLatencyMs}ms` : '--'}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#070b1a] rounded-full p-[2px] border border-white/10 shadow-inner overflow-hidden relative mb-2">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 relative shadow-lg shadow-cyan-500/40 transition-all"
                      style={{ width: `${paymentSuccessPct}%` }}
                    >
                      <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/70 rounded-full" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/50 pt-1">
                    <span>RAM: {reportsStats.serverMemoryMb || 0} MB</span>
                    <span className={reportsStats.geminiKeyConfigured ? 'text-emerald-300 font-medium' : 'text-rose-300 font-medium'}>
                      {reportsStats.geminiKeyConfigured ? 'Gemini Key OK' : 'Gemini Key Missing'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Middle Section: Real Activity & Revenue Chart & Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Real Data-Driven Revenue & Signup Chart */}
                <div className="lg:col-span-2 p-6 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 shadow-2xl relative overflow-hidden flex flex-col justify-between">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <Activity className="w-4 h-4 text-orange-400" />
                        <span>Real Signups & Revenue ({overviewRange})</span>
                      </h3>
                      <p className="text-xs text-white/50 mt-0.5">
                        {totalRangeSignups} signups • ₹{totalRangeRevenue.toLocaleString('en-IN')} successful revenue in this period
                      </p>
                    </div>

                    <div className="flex items-center space-x-1 p-1 rounded-2xl bg-black/40 border border-white/10 shrink-0 self-start sm:self-auto">
                      {(['24H', '7D', '30D', '1Y'] as const).map((r) => (
                        <button
                          key={r}
                          onClick={() => setOverviewRange(r)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            overviewRange === r
                              ? 'bg-gradient-to-r from-purple-600 to-orange-500 text-white shadow-md shadow-orange-500/20'
                              : 'text-white/60 hover:text-white'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dynamic Data Chart (Zero hardcoded points) */}
                  <div className="relative w-full h-[220px] sm:h-[260px] rounded-2xl bg-[#070b1c]/80 border border-white/5 p-4 flex flex-col justify-between">
                    {!hasChartActivity ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center">
                        <BarChart3 className="w-8 h-8 text-white/20 mb-2" />
                        <p className="text-xs font-semibold text-white/60">
                          No recorded signups or payments in the last {overviewRange}
                        </p>
                        <p className="text-[11px] text-white/40 mt-1">
                          Try switching to <span className="text-orange-300 font-semibold">1Y</span> to view historical records.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-[10px] font-mono text-white/50 mb-2">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-t from-purple-600 to-orange-400 inline-block" />
                              Revenue (₹)
                            </span>
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" />
                              New Users
                            </span>
                          </div>
                          <span>
                            Peak ({peakPoint.label}): ₹{peakPoint.revenue.toLocaleString('en-IN')} / {peakPoint.signups} users
                          </span>
                        </div>

                        <div className="flex-1 flex items-end justify-between gap-2 pt-3 pb-1 border-b border-white/10">
                          {chartData.map((d, idx) => {
                            const revHeight = maxRevenue > 0 ? Math.max(d.revenue > 0 ? 10 : 2, Math.round((d.revenue / maxRevenue) * 100)) : 2;
                            const sigHeight = maxSignups > 0 ? Math.max(d.signups > 0 ? 10 : 2, Math.round((d.signups / maxSignups) * 100)) : 2;
                            return (
                              <div key={`${d.label}-${idx}`} className="flex-1 h-full flex flex-col items-center justify-end group relative">
                                <div className="w-full h-full flex items-end justify-center gap-1 px-0.5">
                                  <div
                                    title={`${d.label}: ₹${d.revenue.toLocaleString('en-IN')}`}
                                    className="w-1/2 max-w-[18px] rounded-t-md bg-gradient-to-t from-purple-600 via-pink-500 to-orange-400 transition-all"
                                    style={{ height: `${revHeight}%` }}
                                  />
                                  <div
                                    title={`${d.label}: ${d.signups} new user(s)`}
                                    className="w-1/2 max-w-[18px] rounded-t-md bg-gradient-to-t from-blue-600 to-cyan-400 transition-all"
                                    style={{ height: `${sigHeight}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {/* Real Bucket Axis Labels */}
                    <div className="flex justify-between text-[10px] font-mono text-white/45 pt-2">
                      {chartData.map((d, idx) => (
                        <span key={`lbl-${idx}`} className="flex-1 text-center truncate">
                          {d.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right 1 Col: Real Platform Distribution */}
                <div className="p-6 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 shadow-2xl space-y-4 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-purple-400" />
                      <span>Platform Breakdown (Real Stats)</span>
                    </h3>
                    <p className="text-xs text-white/50 mt-0.5">
                      Calculated live from registered users, transactions & content
                    </p>
                  </div>

                  <div className="space-y-4">
                    {/* 1. Verified Accounts */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-white/80">Verified Users</span>
                        <span className="font-mono font-bold text-orange-400">{verifiedPct}%</span>
                      </div>
                      <div className="h-3 w-full bg-[#070b1a] rounded-full p-[2px] border border-white/10 shadow-inner overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 relative transition-all"
                          style={{ width: `${verifiedPct}%` }}
                        >
                          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/70 rounded-full" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/40 mt-1">
                        <span>{verifiedUsersCount} verified</span>
                        <span className="text-purple-300">{totalUsersCount - verifiedUsersCount} unverified</span>
                      </div>
                    </div>

                    {/* 2. Face ID Adoption */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-white/80">Face ID Enrolled</span>
                        <span className="font-mono font-bold text-cyan-400">{faceIdPct}%</span>
                      </div>
                      <div className="h-3 w-full bg-[#070b1a] rounded-full p-[2px] border border-white/10 shadow-inner overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-600 relative transition-all"
                          style={{ width: `${faceIdPct}%` }}
                        >
                          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/70 rounded-full" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/40 mt-1">
                        <span>{faceIdUsersCount} users enrolled</span>
                        <span className="text-cyan-300">{totalUsersCount} total accounts</span>
                      </div>
                    </div>

                    {/* 3. Payment Success Rate */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-white/80">Payment Success Rate</span>
                        <span className="font-mono font-bold text-fuchsia-400">{paymentSuccessPct}%</span>
                      </div>
                      <div className="h-3 w-full bg-[#070b1a] rounded-full p-[2px] border border-white/10 shadow-inner overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 relative transition-all"
                          style={{ width: `${paymentSuccessPct}%` }}
                        >
                          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/70 rounded-full" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/40 mt-1">
                        <span>{successTxnsCount} of {totalTxnsCount} txns</span>
                        <span className="text-fuchsia-300">₹{Number(reportsStats.totalRefunded || 0).toLocaleString('en-IN')} refunded</span>
                      </div>
                    </div>

                    {/* 4. Active Content Banners */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-white/80">Active Live Banners</span>
                        <span className="font-mono font-bold text-emerald-400">{activeBannerPct}%</span>
                      </div>
                      <div className="h-3 w-full bg-[#070b1a] rounded-full p-[2px] border border-white/10 shadow-inner overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 relative transition-all"
                          style={{ width: `${activeBannerPct}%` }}
                        >
                          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/70 rounded-full" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/40 mt-1">
                        <span>{reportsStats.activeBanners || 0} / {reportsStats.totalBanners || 0} banners active</span>
                        <span className="text-emerald-300">{reportsStats.totalPrompts || 0} prompts</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Live Telemetry Feed & Quick Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Real Activity Feed */}
                <div className="lg:col-span-2 p-6 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <Clock className="w-4 h-4 text-cyan-400" />
                        <span>તાજેતરની એક્ટિવિટી (Recent Recorded Activity)</span>
                      </h3>
                      <p className="text-xs text-white/50">Latest transactions, registered users & broadcast notifications</p>
                    </div>
                    <button
                      onClick={fetchAdminData}
                      className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs flex items-center space-x-1 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                      <span>Sync</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {transactions.length === 0 && users.length === 0 && notifications.length === 0 && (
                      <div className="p-6 text-center rounded-2xl bg-white/[0.02] border border-white/5 text-xs text-white/50">
                        No activity records yet.
                      </div>
                    )}

                    {/* Latest Transactions */}
                    {transactions.slice(0, 3).map((txn, idx) => (
                      <div
                        key={txn.id || `txn-${idx}`}
                        className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 font-bold text-xs">
                            ₹
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">{txn.plan || 'Plan'} • ₹{txn.amount}</p>
                            <p className="text-[11px] text-white/50">
                              {txn.userName || txn.userEmail || 'Customer'} • {txn.date ? new Date(txn.date).toLocaleDateString() : ''}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            txn.status === 'Successful'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : txn.status === 'Refunded'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {txn.status}
                        </span>
                      </div>
                    ))}

                    {/* Latest Registered Users */}
                    {[...users]
                      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                      .slice(0, 2)
                      .map((user, idx) => (
                        <div
                          key={user.uid || user.email || `user-ov-${idx}`}
                          className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs">
                              {user.name?.charAt(0) || 'U'}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-white">{user.name}</p>
                              <p className="text-[11px] text-white/50">
                                {user.email} • {user.plan || 'Free'}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                            {user.isBlocked ? 'Blocked' : user.isVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </div>
                      ))}

                    {/* Latest Broadcast Notification */}
                    {notifications.slice(0, 1).map((n, idx) => (
                      <div
                        key={n.id || `notif-ov-${idx}`}
                        className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                            <Bell className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">{n.title}</p>
                            <p className="text-[11px] text-white/50">
                              {n.category} • Reach: {n.reachCount ?? 0} users
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          SENT
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right 1 Col: Quick Control Hub */}
                <div className="p-6 rounded-3xl bg-[#0c1024]/75 backdrop-blur-2xl border border-white/10 shadow-2xl space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span>ઝડપી એડમિન શૉર્ટકટ્સ (Quick Actions)</span>
                    </h3>
                    <p className="text-xs text-white/50 mt-0.5">Direct shortcuts to primary management operations</p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 pt-1">
                    <button
                      onClick={() => {
                        setActiveTab('rbac');
                        setIsTeamModalOpen(true);
                      }}
                      className="p-3 rounded-2xl bg-white/[0.04] hover:bg-indigo-600/20 border border-white/10 hover:border-indigo-500/40 text-left transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 group-hover:scale-105 transition-transform">
                          <UserPlus className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-indigo-200">
                            સભ્ય ઉમેરો (Add Member)
                          </p>
                          <p className="text-[11px] text-white/50">Assign RBAC roles & permissions</p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-indigo-400 transition-colors" />
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('users');
                        setIsAddUserModalOpen(true);
                      }}
                      className="p-3 rounded-2xl bg-white/[0.04] hover:bg-purple-600/20 border border-white/10 hover:border-purple-500/40 text-left transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 group-hover:scale-105 transition-transform">
                          <Plus className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-purple-200">
                            વપરાશકર્તા ઉમેરો (Add User)
                          </p>
                          <p className="text-[11px] text-white/50">Create platform user credentials</p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-purple-400 transition-colors" />
                    </button>

                    <button
                      onClick={() => setActiveTab('notifications')}
                      className="p-3 rounded-2xl bg-white/[0.04] hover:bg-pink-600/20 border border-white/10 hover:border-pink-500/40 text-left transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-300 group-hover:scale-105 transition-transform">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-pink-200">
                            બ્રોડકાસ્ટ મોકલો (Broadcast)
                          </p>
                          <p className="text-[11px] text-white/50">Send live system announcement</p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-pink-400 transition-colors" />
                    </button>

                    <button
                      onClick={() => setIsThemeModalOpen(true)}
                      className="p-3 rounded-2xl bg-white/[0.04] hover:bg-orange-600/20 border border-white/10 hover:border-orange-500/40 text-left transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-300 group-hover:scale-105 transition-transform">
                          <Palette className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-orange-200">
                            થીમ & વૉલપેપર બદલો
                          </p>
                          <p className="text-[11px] text-white/50">Customize background & palette</p>
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/40 group-hover:text-orange-400 transition-colors" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            );
          })()}

          {/* =========================================================
              MODULE 1: USER MANAGEMENT (View, Verify, Block, Manage)
          ========================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Pillar 1 Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-400" />
                    User Management
                  </h2>
                  <p className="text-xs text-white/60">
                    “User ko View, Verify, Block ya Manage kar pao” (Real Registered Accounts)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-full sm:w-60">
                    <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, role..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0f142e] border border-[#202958] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    onClick={() => setIsAddUserModalOpen(true)}
                    className="px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-purple-600/30 whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add New User</span>
                  </button>
                </div>
              </div>

              {/* Real-time Metric Badges & Filter Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  onClick={() => setUserFilter('All')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    userFilter === 'All'
                      ? 'bg-purple-950/40 border-purple-500 ring-1 ring-purple-500'
                      : 'bg-[#0f142e] border-[#202958] hover:border-purple-500/40'
                  }`}
                >
                  <span className="text-[11px] text-white/50 block font-mono">Total Users</span>
                  <span className="text-xl font-bold text-white">{users.length}</span>
                </button>

                <button
                  onClick={() => setUserFilter('Verified')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    userFilter === 'Verified'
                      ? 'bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500'
                      : 'bg-[#0f142e] border-emerald-500/30 hover:border-emerald-500/60'
                  }`}
                >
                  <span className="text-[11px] text-emerald-400 block font-mono">Verified Accounts</span>
                  <span className="text-xl font-bold text-emerald-300">
                    {users.filter((u) => u.isVerified).length}
                  </span>
                </button>

                <button
                  onClick={() => setUserFilter('Blocked')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    userFilter === 'Blocked'
                      ? 'bg-rose-950/40 border-rose-500 ring-1 ring-rose-500'
                      : 'bg-[#0f142e] border-rose-500/30 hover:border-rose-500/60'
                  }`}
                >
                  <span className="text-[11px] text-rose-400 block font-mono">Blocked Users</span>
                  <span className="text-xl font-bold text-rose-300">
                    {users.filter((u) => u.isBlocked).length}
                  </span>
                </button>

                <button
                  onClick={() => setUserFilter('FaceID')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    userFilter === 'FaceID'
                      ? 'bg-cyan-950/40 border-cyan-500 ring-1 ring-cyan-500'
                      : 'bg-[#0f142e] border-cyan-500/30 hover:border-cyan-500/60'
                  }`}
                >
                  <span className="text-[11px] text-cyan-400 block font-mono">Face ID Enrolled</span>
                  <span className="text-xl font-bold text-cyan-300">
                    {users.filter((u) => u.hasFaceId).length}
                  </span>
                </button>
              </div>

              {/* Users Table */}
              <div className="rounded-2xl bg-[#0f142e] border border-[#1e2752] overflow-x-auto shadow-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#141b3e] text-white/60 uppercase font-mono text-[10px] tracking-wider border-b border-[#202958]">
                    <tr>
                      <th className="py-3 px-4">User Details</th>
                      <th className="py-3 px-4">Plan & Role</th>
                      <th className="py-3 px-4">Voice Activity</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions (Verify / Block / Delete)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1b2349]">
                    {filteredUsers.map((u, idx) => (
                      <tr key={u.email || u.uid || `user-${idx}`} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-3">
                            <div className="relative w-8 h-8 rounded-full overflow-hidden bg-purple-600/30 border border-purple-500/40 flex items-center justify-center font-bold text-xs text-white">
                              {u.facePhoto ? (
                                <img src={u.facePhoto} alt={u.name} className="w-full h-full object-cover" />
                              ) : (
                                u.name.charAt(0)
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-white flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {u.hasFaceId && (
                                  <span className="text-[9px] px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                                    Face ID
                                  </span>
                                )}
                              </div>
                              <span className="text-white/50 text-[11px] block">{u.email}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {u.role || 'User'}
                          </span>
                          <span className="text-white/40 block text-[10px] mt-0.5">{u.plan || 'Free'}</span>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px]">
                          <div>{u.voiceQueries || 0} queries</div>
                          <span className="text-white/40 text-[10px]">{u.voiceMinutes || 0} mins voice</span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-col space-y-1">
                            <span
                              className={`w-fit px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                u.isBlocked
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              }`}
                            >
                              {u.isBlocked ? 'Blocked' : 'Active'}
                            </span>
                            <span
                              className={`w-fit text-[9px] font-mono ${
                                u.isVerified ? 'text-emerald-400' : 'text-amber-400'
                              }`}
                            >
                              {u.isVerified ? '✓ Verified' : '⚠ Unverified'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-1.5">
                            {/* Login As User Button */}
                            {onLoginAsUser && !u.isBlocked && (
                              <button
                                onClick={() => {
                                  onLoginAsUser({
                                    uid: u.uid,
                                    name: u.name,
                                    email: u.email,
                                    photoURL: u.facePhoto,
                                    authProvider: u.hasFaceId ? 'biometric' : 'password',
                                  });
                                  showFeedback(`Switched to account: ${u.name}`);
                                }}
                                className="px-2 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-[11px] flex items-center gap-1 shadow-md shadow-purple-600/30 transition-all cursor-pointer active:scale-95"
                                title="Login and launch application as this user"
                              >
                                <LogIn className="w-3 h-3" />
                                <span>Login</span>
                              </button>
                            )}

                            {/* Toggle Verify Button */}
                            <button
                              onClick={() => handleToggleVerify(u.email)}
                              className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                                u.isVerified
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                              }`}
                              title={u.isVerified ? 'Unverify user' : 'Verify user'}
                            >
                              {u.isVerified ? 'Unverify' : 'Verify'}
                            </button>

                            {/* Toggle Block Button */}
                            <button
                              onClick={() => handleToggleBlock(u.email)}
                              className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                                u.isBlocked
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                                  : 'bg-rose-500/20 border-rose-500/50 text-rose-300 hover:bg-rose-500/30'
                              }`}
                              title={u.isBlocked ? 'Unblock user' : 'Block user'}
                            >
                              {u.isBlocked ? (
                                <span className="flex items-center gap-1">
                                  <Unlock className="w-3 h-3" /> Unblock
                                </span>
                              ) : (
                                <span className="flex items-center gap-1">
                                  <Lock className="w-3 h-3" /> Block
                                </span>
                              )}
                            </button>

                            {/* View Profile Detail */}
                            <button
                              onClick={() => setSelectedUserDetail(u)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                              title="Inspect Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete User */}
                            <button
                              onClick={() => handleDeleteUser(u.email)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 transition-colors cursor-pointer"
                              title="Delete Account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* User Detail Modal */}
              {selectedUserDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl relative">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <UserCheck className="w-5 h-5 text-purple-400" /> User Profile Inspection
                      </h3>
                      <button
                        onClick={() => setSelectedUserDetail(null)}
                        className="text-white/50 hover:text-white text-sm"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="mt-4 space-y-3 text-xs">
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Full Name:</span>
                        <span className="font-bold text-white">{selectedUserDetail.name}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Email / Phone:</span>
                        <span className="text-white font-mono">{selectedUserDetail.email}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Role (Assign Level):</span>
                        <select
                          value={selectedUserDetail.role || 'User'}
                          onChange={(e) => handleUpdateRole(selectedUserDetail.email, e.target.value)}
                          className="bg-[#141b3e] border border-[#232d60] rounded-lg px-2 py-1 text-purple-300 font-bold text-xs focus:outline-none"
                        >
                          <option value="Super Admin">Super Admin</option>
                          <option value="Admin">Admin</option>
                          <option value="User">User</option>
                          <option value="Support Manager">Support Manager</option>
                          <option value="Moderator">Moderator</option>
                        </select>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Plan:</span>
                        <span className="text-amber-400 font-bold">{selectedUserDetail.plan || 'Free'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">UID:</span>
                        <span className="text-purple-300 font-mono">{selectedUserDetail.uid}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Face Biometrics:</span>
                        <span className={selectedUserDetail.hasFaceId ? 'text-cyan-400 font-bold' : 'text-white/40'}>
                          {selectedUserDetail.hasFaceId ? 'Enrolled (Hardware Validated)' : 'Not Enrolled'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Voice Session Queries:</span>
                        <span className="font-mono text-emerald-400">{selectedUserDetail.voiceQueries} queries</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Voice Audio Stream Time:</span>
                        <span className="font-mono text-pink-400">{selectedUserDetail.voiceMinutes} minutes</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-white/5">
                        <span className="text-white/50">Registered At:</span>
                        <span className="text-white/70 font-mono">{new Date(selectedUserDetail.createdAt).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-white/50">Account Status:</span>
                        <span className={selectedUserDetail.isBlocked ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                          {selectedUserDetail.isBlocked ? 'Blocked by Admin' : 'Active & Verified'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex gap-2">
                      {onLoginAsUser && !selectedUserDetail.isBlocked && (
                        <button
                          onClick={() => {
                            onLoginAsUser({
                              uid: selectedUserDetail.uid,
                              name: selectedUserDetail.name,
                              email: selectedUserDetail.email,
                              photoURL: selectedUserDetail.facePhoto,
                              authProvider: selectedUserDetail.hasFaceId ? 'biometric' : 'password',
                            });
                            setSelectedUserDetail(null);
                          }}
                          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-purple-600/30"
                        >
                          <LogIn className="w-4 h-4" />
                          <span>Login As This User</span>
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedUserDetail(null)}
                        className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-bold text-xs cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Add New User Modal */}
              {isAddUserModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl relative space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-purple-400" /> Create New Real User Account
                      </h3>
                      <button
                        onClick={() => setIsAddUserModalOpen(false)}
                        className="text-white/50 hover:text-white text-sm"
                      >
                        ✕
                      </button>
                    </div>

                    <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                      <div>
                        <label className="text-[11px] text-white/60 block mb-1">Full Name</label>
                        <input
                          type="text"
                          value={newUser.name}
                          onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                          placeholder="e.g. Shaktisinh Padhiyar"
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-white/60 block mb-1">Email or Username</label>
                        <input
                          type="text"
                          value={newUser.email}
                          onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                          placeholder="e.g. shaktisinhpadhiyar771@gmail.com"
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-white/60 block mb-1">Password</label>
                        <input
                          type="password"
                          value={newUser.password}
                          onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                          placeholder="Account password (e.g. 123456)"
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] text-white/60 block mb-1">Role</label>
                          <select
                            value={newUser.role}
                            onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                            className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white focus:outline-none"
                          >
                            <option value="User">User</option>
                            <option value="Super Admin">Super Admin</option>
                            <option value="Admin">Admin</option>
                            <option value="Support Manager">Support Manager</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[11px] text-white/60 block mb-1">Plan</label>
                          <select
                            value={newUser.plan}
                            onChange={(e) => setNewUser({ ...newUser, plan: e.target.value })}
                            className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white focus:outline-none"
                          >
                            <option value="Free">Free</option>
                            <option value="Pro Annual">Pro Annual</option>
                            <option value="Enterprise">Enterprise</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button
                          type="submit"
                          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-purple-600/30"
                        >
                          Create Account Now
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAddUserModalOpen(false)}
                          className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/70 font-semibold text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              MODULE 2: CONTENT MANAGEMENT (Banners, Prompts, Categories)
          ========================================================== */}
          {activeTab === 'content' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-pink-400" />
                  Content Management
                </h2>
                <p className="text-xs text-white/60">
                  “Banner, Category, Listing ya Content bina app update ke change kar pao”
                </p>
              </div>

              {/* Banners & Announcement Management */}
              <div className="p-5 rounded-2xl bg-[#0f142e] border border-[#202958] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400" /> Live In-App Banners & Flash News
                    </h3>
                    <p className="text-[11px] text-white/50">
                      Changes appear instantly in user apps without deploying a new build.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsBannerModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add New Banner
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {content.banners.map((b, idx) => (
                    <div
                      key={b.id || `banner-${idx}`}
                      className={`p-3.5 rounded-xl border transition-all ${
                        b.active
                          ? 'bg-[#141b3e] border-purple-500/40 shadow-md'
                          : 'bg-black/30 border-white/10 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">
                          {b.badge} • {b.category}
                        </span>
                        <button
                          onClick={() => handleToggleBanner(b.id)}
                          className={`text-xs px-2 py-0.5 rounded-md font-mono cursor-pointer ${
                            b.active
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-white/10 text-white/50 border border-white/20'
                          }`}
                        >
                          {b.active ? 'Active' : 'Disabled'}
                        </button>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-2">{b.title}</h4>
                      <p className="text-[11px] text-white/60 mt-0.5 leading-snug">{b.subtitle}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Voice Quick Prompts Management */}
              <div className="p-5 rounded-2xl bg-[#0f142e] border border-[#202958] space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-cyan-400" /> Suggested Quick Prompts (Home Screen Chips)
                  </h3>
                  <p className="text-[11px] text-white/50">
                    Add or remove quick speech prompts shown to users above the microphone.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPromptText}
                    onChange={(e) => setNewPromptText(e.target.value)}
                    placeholder="Enter new prompt, e.g. 'Mujhe ek mast Bollywood quote sunao!'"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#090c1e] border border-[#232c52] text-xs text-white placeholder-white/55 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={handleAddPrompt}
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Prompt
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {content.suggestedPrompts.map((p, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 flex items-center space-x-2 text-xs text-white/80"
                    >
                      <span>“{p}”</span>
                      <button
                        onClick={() => handleDeletePrompt(idx)}
                        className="text-white/40 hover:text-rose-400 cursor-pointer"
                        title="Remove prompt"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Banner Modal */}
              {isBannerModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <h3 className="text-base font-bold text-white">Publish New Live Banner</h3>
                      <button onClick={() => setIsBannerModalOpen(false)} className="text-white/50 hover:text-white">✕</button>
                    </div>
                    <div>
                      <label className="text-[11px] text-white/60 block mb-1">Banner Headline</label>
                      <input
                        type="text"
                        value={newBanner.title}
                        onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
                        placeholder="e.g. Diwali Special 50% Off"
                        className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-white/60 block mb-1">Description / Subtitle</label>
                      <textarea
                        value={newBanner.subtitle}
                        onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
                        placeholder="Banner details..."
                        rows={2}
                        className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-white/60 block mb-1">Category</label>
                        <select
                          value={newBanner.category}
                          onChange={(e) => setNewBanner({ ...newBanner, category: e.target.value })}
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                        >
                          <option value="Announcements">Announcements</option>
                          <option value="Offers">Offers</option>
                          <option value="Important Update">Important Update</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-white/60 block mb-1">Badge</label>
                        <input
                          type="text"
                          value={newBanner.badge}
                          onChange={(e) => setNewBanner({ ...newBanner, badge: e.target.value })}
                          placeholder="NEW / HOT"
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleAddBanner}
                      className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-xs cursor-pointer mt-2"
                    >
                      Publish Banner Instantly
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              MODULE 3: PAYMENTS & TRANSACTIONS (Payments, Refunds, Failed)
          ========================================================== */}
          {activeTab === 'payments' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-emerald-400" />
                    Payments & Transactions
                  </h2>
                  <p className="text-xs text-white/60">
                    “Payment, Refund, Failed Transactions aur Commission easily track kar pao”
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0f142e] border border-[#202958]">
                  {(['All', 'Pending', 'Successful', 'Rejected', 'Refunded', 'Failed'] as const).map((filter) => {
                    const pendingCount = transactions.filter((t) => t.status === 'Pending').length;
                    return (
                      <button
                        key={filter}
                        onClick={() => setTxnFilter(filter)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                          txnFilter === filter
                            ? 'bg-purple-600 text-white'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        <span>{filter}</span>
                        {filter === 'Pending' && pendingCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded bg-amber-400 text-black text-[10px] font-bold tabular-nums">
                            {pendingCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pending UTR Verification Alert */}
              {transactions.some((t) => t.status === 'Pending') && (
                <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 text-amber-200">
                    <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>
                      <strong className="text-white">
                        {transactions.filter((t) => t.status === 'Pending').length} UTR પેમેન્ટ
                      </strong>{' '}
                      તમારી મંજૂરી માટે બાકી છે — બેંક ખાતામાં ₹499 ચેક કરીને Approve કરો.
                    </span>
                  </div>
                  {txnFilter !== 'Pending' && (
                    <button
                      onClick={() => setTxnFilter('Pending')}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-bold text-xs cursor-pointer shrink-0"
                    >
                      Pending જુઓ
                    </button>
                  )}
                </div>
              )}

              {/* Financial Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#0f142e] border border-emerald-500/30">
                  <span className="text-[11px] text-emerald-400 block font-mono">Total Revenue</span>
                  <span className="text-xl font-bold text-emerald-300 tabular-nums">
                    ₹{reportsStats.totalRevenue.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#0f142e] border border-amber-400/35">
                  <span className="text-[11px] text-amber-300 block font-mono">Pending UTR Review</span>
                  <span className="text-xl font-bold text-amber-200 tabular-nums">
                    {transactions.filter((t) => t.status === 'Pending').length}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#0f142e] border border-cyan-500/30">
                  <span className="text-[11px] text-cyan-400 block font-mono">Pro Members</span>
                  <span className="text-xl font-bold text-cyan-300 tabular-nums">
                    {reportsStats.proUsers}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#0f142e] border border-rose-500/30">
                  <span className="text-[11px] text-rose-400 block font-mono">Rejected / Failed</span>
                  <span className="text-xl font-bold text-rose-300 tabular-nums">
                    {reportsStats.failedTransactions}
                  </span>
                </div>
              </div>

              {/* Transactions Table */}
              <div className="rounded-2xl bg-[#0f142e] border border-[#1e2752] overflow-x-auto shadow-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#141b3e] text-white/60 uppercase font-mono text-[10px] tracking-wider border-b border-[#202958]">
                    <tr>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">UTR / Ref No.</th>
                      <th className="py-3 px-4">Plan</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1b2349]">
                    {filteredTxns.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-white/50">
                          આ ફિલ્ટરમાં કોઈ ટ્રાન્ઝેક્શન નથી.
                        </td>
                      </tr>
                    ) : (
                      filteredTxns.map((t, idx) => (
                        <tr key={t.id || `txn-${idx}`} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-purple-300 tabular-nums">{t.id}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-white">{t.userName}</div>
                            <span className="text-white/45 text-[11px] block">{t.userEmail}</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-amber-300 font-semibold">
                            {t.utr || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-white/80">{t.plan}</td>
                          <td className="py-3.5 px-4 font-bold text-white tabular-nums">₹{t.amount}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-[11px] font-bold ${
                                t.status === 'Successful'
                                  ? 'text-emerald-300'
                                  : t.status === 'Pending'
                                  ? 'text-amber-300'
                                  : t.status === 'Refunded'
                                  ? 'text-cyan-300'
                                  : 'text-rose-300'
                              }`}
                            >
                              {t.status}
                            </span>
                            {t.rejectionReason && t.status === 'Rejected' && (
                              <span className="block text-[10px] text-white/45 max-w-[160px] truncate" title={t.rejectionReason}>
                                {t.rejectionReason}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {t.status === 'Pending' ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={txnActionLoadingId === t.id}
                                  onClick={() => handleApproveTransaction(t)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-[11px] cursor-pointer disabled:opacity-50"
                                >
                                  {txnActionLoadingId === t.id ? '...' : 'Approve Pro'}
                                </button>
                                <button
                                  type="button"
                                  disabled={txnActionLoadingId === t.id}
                                  onClick={() => {
                                    setRejectReason('UTR નંબર બેંક સ્ટેટમેન્ટ સાથે મેચ થયો નથી');
                                    setRejectModalTxn(t);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : t.status === 'Successful' ? (
                              <button
                                type="button"
                                onClick={() => setRefundModalTxn(t)}
                                className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-[11px] font-medium cursor-pointer"
                              >
                                Process Refund
                              </button>
                            ) : (
                              <span className="text-[11px] text-white/40 font-mono">
                                {t.status}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Reject UTR Modal */}
              {rejectModalTxn && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#0f142e] border border-rose-500/40 rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <h3 className="text-base font-bold text-white">Reject Payment {rejectModalTxn.id}</h3>
                      <button onClick={() => setRejectModalTxn(null)} className="text-white/50 hover:text-white cursor-pointer">✕</button>
                    </div>
                    <div className="text-xs text-white/70 space-y-1">
                      <p><strong className="text-white">Customer:</strong> {rejectModalTxn.userName} ({rejectModalTxn.userEmail})</p>
                      <p><strong className="text-white">Submitted UTR:</strong> <span className="font-mono text-amber-300">{rejectModalTxn.utr || '—'}</span></p>
                    </div>
                    <div>
                      <label className="text-[11px] text-white/60 block mb-1">Reason for Rejection</label>
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleRejectTransaction}
                        disabled={txnActionLoadingId === rejectModalTxn.id}
                        className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                      >
                        Confirm Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectModalTxn(null)}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Refund Modal */}
              {refundModalTxn && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <h3 className="text-base font-bold text-white">Process Refund for {refundModalTxn.id}</h3>
                      <button onClick={() => setRefundModalTxn(null)} className="text-white/50 hover:text-white">✕</button>
                    </div>
                    <div className="text-xs text-white/70 space-y-1">
                      <p><strong className="text-white">Customer:</strong> {refundModalTxn.userName} ({refundModalTxn.userEmail})</p>
                      <p><strong className="text-white">Amount:</strong> ₹{refundModalTxn.amount}</p>
                    </div>
                    <div>
                      <label className="text-[11px] text-white/60 block mb-1">Reason for Refund</label>
                      <input
                        type="text"
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={handleProcessRefund}
                        className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs cursor-pointer"
                      >
                        Confirm & Issue Refund
                      </button>
                      <button
                        onClick={() => setRefundModalTxn(null)}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              MODULE 4: NOTIFICATIONS (Important Updates, Offers, Announcements)
          ========================================================== */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-400" />
                  Notifications & Broadcasts
                </h2>
                <p className="text-xs text-white/60">
                  “Important Updates, Offers, Announcements directly users ko send kar pao”
                </p>
              </div>

              {/* Compose Broadcast Form */}
              <div className="p-5 rounded-2xl bg-[#0f142e] border border-[#202958] space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-purple-400" /> Send Broadcast to App Users
                </h3>

                <form onSubmit={handleSendNotification} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-white/60 block mb-1">Notification Title</label>
                      <input
                        type="text"
                        value={newNotif.title}
                        onChange={(e) => setNewNotif({ ...newNotif, title: e.target.value })}
                        placeholder="e.g. Special Festive Offer!"
                        className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-white/60 block mb-1">Category (From Video)</label>
                      <select
                        value={newNotif.category}
                        onChange={(e) => setNewNotif({ ...newNotif, category: e.target.value })}
                        className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                      >
                        <option value="Important Update">📣 Important Update</option>
                        <option value="Offers">🎁 Offers & Discounts</option>
                        <option value="Announcements">📢 Announcements</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] text-white/60 block mb-1">Message Content</label>
                    <textarea
                      value={newNotif.message}
                      onChange={(e) => setNewNotif({ ...newNotif, message: e.target.value })}
                      placeholder="Write message to broadcast to all registered users..."
                      rows={2}
                      className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-90 font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-600/25 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Broadcast Now to All Users
                  </button>
                </form>
              </div>

              {/* Sent Broadcasts History */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider text-xs">
                  Sent Notifications Log ({notifications.length})
                </h3>

                <div className="space-y-2">
                  {notifications.map((n, idx) => (
                    <div
                      key={n.id || `notif-${idx}`}
                      className="p-4 rounded-2xl bg-[#0f142e] border border-[#1e2752] flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                              n.category === 'Offers'
                                ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                                : n.category === 'Announcements'
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            }`}
                          >
                            {n.category}
                          </span>
                          <h4 className="text-sm font-bold text-white">{n.title}</h4>
                        </div>
                        <p className="text-xs text-white/70 mt-1">{n.message}</p>
                      </div>

                      <div className="text-right text-[11px] font-mono text-white/50 shrink-0 ml-4">
                        <div>Reached: <span className="text-emerald-400 font-bold">{n.reachCount ?? 0} users</span></div>
                        <span className="text-[10px] text-white/40">{new Date(n.sentAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              MODULE 5: REPORTS & ANALYTICS (Growth, Export CSV/JSON)
          ========================================================== */}
          {activeTab === 'reports' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-purple-400" />
                    Reports & Analytics
                  </h2>
                  <p className="text-xs text-white/60">
                    “Business reports easily generate aur export kar sako bina dev team ke”
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleExportCSV}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export CSV Report
                  </button>

                  <button
                    onClick={handleExportJSON}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-purple-600/20 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export JSON
                  </button>
                </div>
              </div>

              {/* Real Verification & Payment Summary Banner */}
              <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-900/60 via-indigo-900/40 to-[#0f142e] border border-purple-500/40 shadow-2xl relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-16 h-16 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
                      <TrendingUp className="w-8 h-8" />
                    </div>
                    <div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-3xl sm:text-4xl font-black text-white">
                          {reportsStats.totalUsers > 0
                            ? `${Math.round((reportsStats.verifiedUsers / reportsStats.totalUsers) * 100)}%`
                            : '0%'}
                        </span>
                        <span className="text-xs text-purple-300 font-mono font-bold uppercase tracking-wider">
                          Verified Accounts
                        </span>
                      </div>
                      <p className="text-xs text-white/80 mt-1 max-w-lg">
                        {reportsStats.verifiedUsers} of {reportsStats.totalUsers} registered users verified • {reportsStats.proUsers} Pro / {reportsStats.freeUsers} Free • {reportsStats.blockedUsers} Blocked
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right text-[11px] font-mono text-white/60 space-y-1">
                    <div>Uptime: <span className="text-emerald-300 font-bold">{formatUptime(reportsStats.serverUptimeSec)}</span></div>
                    <div>Server RAM: <span className="text-cyan-300 font-bold">{reportsStats.serverMemoryMb || 0} MB</span></div>
                    <div>Live WS: <span className="text-purple-300 font-bold">{reportsStats.activeWsConnections || 0}</span></div>
                  </div>
                </div>
              </div>

              {/* Real Platform Performance Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-[#0f142e] border border-[#202958]">
                  <span className="text-[11px] text-white/50 block font-mono">Total Voice Minutes</span>
                  <span className="text-2xl font-bold text-white font-mono">{Number(reportsStats.totalMinutes || 0)}m</span>
                  <span className="text-[10px] text-emerald-400 mt-1 block">{reportsStats.totalQueries || 0} recorded queries</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#0f142e] border border-[#202958]">
                  <span className="text-[11px] text-white/50 block font-mono">Live API Latency</span>
                  <span className="text-2xl font-bold text-cyan-300 font-mono">
                    {apiLatencyMs !== null ? `${apiLatencyMs}ms` : '--'}
                  </span>
                  <span className="text-[10px] text-cyan-400 mt-1 block">Measured via /api/health</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#0f142e] border border-[#202958]">
                  <span className="text-[11px] text-white/50 block font-mono">Active Users (24H)</span>
                  <span className="text-2xl font-bold text-purple-300 font-mono">{reportsStats.activeUsersToday || 0}</span>
                  <span className="text-[10px] text-purple-400 mt-1 block">{reportsStats.activeUsers7d || 0} active in 7 days</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#0f142e] border border-[#202958]">
                  <span className="text-[11px] text-white/50 block font-mono">Revenue Realized</span>
                  <span className="text-2xl font-bold text-emerald-300 font-mono">₹{Number(reportsStats.totalRevenue || 0).toLocaleString('en-IN')}</span>
                  <span className="text-[10px] text-emerald-400 mt-1 block">{reportsStats.successfulTransactions || 0} successful / {reportsStats.totalTransactions || 0} total</span>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              MODULE 6: ROLES & PERMISSIONS (RBAC) - MEMBER ADD / REMOVE
          ========================================================== */}
          {activeTab === 'rbac' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Header with Gujarati Context and Add Member Trigger */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/5">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-indigo-400" />
                    <span>રોલ્સ અને પરમિશન કંટ્રોલ (RBAC & Team Members)</span>
                  </h2>
                  <p className="text-xs text-white/60 mt-1">
                    ટીમ મેમ્બર્સ ઉમેરો (Add Member), સુરક્ષિત રીતે દૂર કરો (Remove Member) અને એક્સેસ લેવલ નિયંત્રિત કરો • Role-Based Access Control
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => {
                      setTeamModalTab('existing');
                      setIsTeamModalOpen(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-600/30 transition-all active:scale-95"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ સભ્ય ઉમેરો (Add Member)</span>
                  </button>
                </div>
              </div>

              {/* Quick Summary Pill Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center font-bold">
                    {team.length}
                  </div>
                  <div>
                    <span className="text-[10px] text-white/50 block font-mono">કુલ સભ્યો</span>
                    <span className="text-xs font-bold text-white">Total Members</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-pink-500/20 text-pink-300 flex items-center justify-center font-bold">
                    {team.filter((m) => m.role === 'Super Admin').length}
                  </div>
                  <div>
                    <span className="text-[10px] text-white/50 block font-mono">સુપર એડમિન</span>
                    <span className="text-xs font-bold text-white">Super Admins</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-bold">
                    {team.filter((m) => m.role === 'Support Manager').length}
                  </div>
                  <div>
                    <span className="text-[10px] text-white/50 block font-mono">સપોર્ટ મેનેજર</span>
                    <span className="text-xs font-bold text-white">Support Mgrs</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-fuchsia-500/20 text-fuchsia-300 flex items-center justify-center font-bold">
                    {team.filter((m) => m.role === 'Content Editor').length}
                  </div>
                  <div>
                    <span className="text-[10px] text-white/50 block font-mono">કન્ટેન્ટ એડિટર</span>
                    <span className="text-xs font-bold text-white">Content Editors</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold">
                    {team.filter((m) => m.role === 'Billing Admin').length}
                  </div>
                  <div>
                    <span className="text-[10px] text-white/50 block font-mono">બિલિંગ એડમિન</span>
                    <span className="text-xs font-bold text-white">Billing Admins</span>
                  </div>
                </div>
              </div>

              {/* Role Matrix Explainer Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-[#0f142e] border border-purple-500/40 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-purple-300">Super Admin (સુપર એડમિન)</h4>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono">Full Access</span>
                  </div>
                  <p className="text-[11px] text-white/70 mt-1.5">
                    સંપૂર્ણ નિયંત્રણ: તમામ વપરાશકર્તાઓ, પેમેન્ટ્સ, ડાયનેમિક કન્ટેન્ટ, અને RBAC પરમિશન્સ.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#0f142e] border border-cyan-500/40 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-cyan-300">Support Manager (સપોર્ટ)</h4>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">User Scope</span>
                  </div>
                  <p className="text-[11px] text-white/70 mt-1.5">
                    વપરાશકર્તાઓ જુઓ, KYC અને ફેસ આઈડી વેરિફાય કરો, બ્લોક/અનબ્લોક કરો અને બ્રોડકાસ્ટ મોકલો.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#0f142e] border border-pink-500/40 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-pink-300">Content Editor (કન્ટેન્ટ)</h4>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 font-mono">Content Scope</span>
                  </div>
                  <p className="text-[11px] text-white/70 mt-1.5">
                    એપ અપડેટ વિના લાઇવ બેનર્સ, પ્રોમ્પ્ટ્સ, કેટેગરીઝ અને ઓડિયો પ્રીસેટ્સ પબ્લિશ કરો.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#0f142e] border border-emerald-500/40 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Billing Admin (બિલિંગ)</h4>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">Finance Scope</span>
                  </div>
                  <p className="text-[11px] text-white/70 mt-1.5">
                    પેમેન્ટ હિસ્ટ્રી ટ્રેકિંગ, ગ્રાહક રિફંડ પ્રોસેસિંગ, અને રેવન્યુ ગ્રોથ એનાલિટિક્સ.
                  </p>
                </div>
              </div>

              {/* Search & Role Filter Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0f142e] border border-[#1e2752]">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder="સભ્યનું નામ, ઈમેઈલ અથવા વિભાગ શોધો... (Search member)"
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#0a0d20] border border-[#202958] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <span className="text-[11px] text-white/40 font-mono mr-1 hidden sm:inline">ફિલ્ટર:</span>
                  {['All', 'Super Admin', 'Support Manager', 'Content Editor', 'Billing Admin'].map((role) => (
                    <button
                      key={role}
                      onClick={() => setTeamRoleFilter(role)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        teamRoleFilter === role
                          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                          : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {role === 'All' ? 'બધા (All)' : role}
                    </button>
                  ))}
                </div>
              </div>

              {/* Team Members List Table */}
              <div className="rounded-2xl bg-[#0f142e] border border-[#1e2752] overflow-x-auto shadow-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#141b3e] text-white/60 uppercase font-mono text-[10px] tracking-wider border-b border-[#202958]">
                    <tr>
                      <th className="py-3.5 px-4">સભ્યનું નામ (Member Name)</th>
                      <th className="py-3.5 px-4">સોંપાયેલ રોલ (Role)</th>
                      <th className="py-3.5 px-4">વિભાગ (Dept)</th>
                      <th className="py-3.5 px-4">પરમિશન્સ (Permissions)</th>
                      <th className="py-3.5 px-4">સ્થિતિ (Status)</th>
                      <th className="py-3.5 px-4">છેલ્લું લોગિન</th>
                      <th className="py-3.5 px-4 text-right">એક્શન (Action)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1b2349]">
                    {filteredTeam.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-white/40">
                          કોઈ ટીમ સભ્ય મળ્યા નથી (No team members match search query)
                        </td>
                      </tr>
                    ) : (
                      filteredTeam.map((m, idx) => {
                        const isRootSuperAdmin = m.email === 'shaktisinhpadhiyar771@gmail.com' || m.id === 'adm_1';
                        return (
                          <tr key={m.id || m.email || `team-${idx}`} className="hover:bg-white/[0.02] transition-colors">
                            {/* Member Name with Avatar */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow">
                                  {m.name ? m.name.charAt(0).toUpperCase() : 'U'}
                                </div>
                                <div>
                                  <div className="font-bold text-white flex items-center gap-1.5">
                                    <span>{m.name}</span>
                                    {isRootSuperAdmin && (
                                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono border border-amber-500/40">
                                        Root Owner
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-white/50 text-[11px] font-mono">{m.email}</span>
                                </div>
                              </div>
                            </td>

                            {/* Role Badge */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                  m.role === 'Super Admin'
                                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                                    : m.role === 'Support Manager'
                                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                                    : m.role === 'Content Editor'
                                    ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
                                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                }`}
                              >
                                {m.role}
                              </span>
                            </td>

                            {/* Department */}
                            <td className="py-3.5 px-4 text-white/70 font-mono text-[11px]">
                              {m.department || (m.role === 'Super Admin' ? 'Executive' : 'Operations')}
                            </td>

                            {/* Permissions Summary */}
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {m.permissions?.includes('all') ? (
                                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-200 border border-purple-500/20 font-medium">
                                    પૂર્ણ એક્સેસ (All Modules)
                                  </span>
                                ) : (
                                  m.permissions?.slice(0, 2).map((p: string, pIdx: number) => (
                                    <span
                                      key={`${p}-${pIdx}`}
                                      className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-white/70 border border-white/10"
                                    >
                                      {p.replace('_', ' ')}
                                    </span>
                                  ))
                                )}
                                {m.permissions && !m.permissions.includes('all') && m.permissions.length > 2 && (
                                  <span className="text-[10px] px-1 py-0.5 text-white/40 font-mono">
                                    +{m.permissions.length - 2} more
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Status Pill & Toggle */}
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => !isRootSuperAdmin && handleToggleMemberStatus(m)}
                                disabled={isRootSuperAdmin}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                                  m.status === 'Suspended'
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                } ${isRootSuperAdmin ? 'cursor-default' : 'hover:opacity-80'}`}
                                title={isRootSuperAdmin ? 'Root Admin cannot be suspended' : 'Click to toggle Active/Suspended'}
                              >
                                <div
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    m.status === 'Suspended' ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
                                  }`}
                                />
                                <span>{m.status === 'Suspended' ? 'સ્થગિત (Suspended)' : 'સક્રિય (Active)'}</span>
                              </button>
                            </td>

                            {/* Last Login */}
                            <td className="py-3.5 px-4 text-white/50 font-mono text-[11px]">
                              {m.lastLogin ? new Date(m.lastLogin).toLocaleDateString() : 'Never'}
                            </td>

                            {/* Actions Column: Edit Role or Remove Member */}
                            <td className="py-3.5 px-4 text-right">
                              {isRootSuperAdmin ? (
                                <span className="inline-flex items-center gap-1 text-[11px] text-white/55 font-mono">
                                  <Lock className="w-3 h-3 text-purple-400" />
                                  <span>સુરક્ષિત (Protected)</span>
                                </span>
                              ) : (
                                <div className="flex items-center justify-end space-x-2">
                                  {/* Edit Role Button */}
                                  <button
                                    onClick={() => {
                                      setMemberToEdit(m);
                                      setIsEditModalOpen(true);
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-indigo-300 hover:text-indigo-200 text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-colors"
                                    title="Edit role and permissions"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>ફેરફાર</span>
                                  </button>

                                  {/* Remove Member Button */}
                                  <button
                                    onClick={() => setMemberToRemove(m)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                                    title="રીમુવ સભ્ય (Remove member from team)"
                                  >
                                    <UserMinus className="w-3 h-3" />
                                    <span>રીમુવ સભ્ય</span>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* =========================================================
                  MODAL 1: ADD MEMBER MODAL (સભ્ય ઉમેરો)
              ========================================================== */}
              {isTeamModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
                  <div className="w-full max-w-lg bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          <UserPlus className="w-5 h-5 text-purple-400" />
                          <span>નવો ટીમ સભ્ય ઉમેરો (Add Team Member - RBAC)</span>
                        </h3>
                        <p className="text-xs text-white/50">
                          નોંધાયેલા વપરાશકર્તાઓમાંથી પસંદ કરો અથવા નવો સભ્ય ઉમેરો
                        </p>
                      </div>
                      <button
                        onClick={() => setIsTeamModalOpen(false)}
                        className="p-1 rounded-lg hover:bg-white/10 text-white/50 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Dual Tabs: Registered User or New Custom Member */}
                    <div className="flex rounded-xl bg-[#090c1e] p-1 border border-[#202958]">
                      <button
                        type="button"
                        onClick={() => setTeamModalTab('existing')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          teamModalTab === 'existing'
                            ? 'bg-purple-600 text-white shadow'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        નોંધાયેલા યુઝર્સ (Registered Users)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTeamModalTab('new')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          teamModalTab === 'new'
                            ? 'bg-purple-600 text-white shadow'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        નવા સભ્યની વિગતો (New Member Form)
                      </button>
                    </div>

                    {teamModalTab === 'existing' ? (
                      /* Tab 1: Pick from real registered app users */
                      <div className="space-y-3">
                        <p className="text-xs text-white/60">
                          નીચેના વપરાશકર્તાઓમાંથી પસંદ કરો જેને તમે એડમિન/ટીમ રોલ સોંપવા માંગો છો:
                        </p>
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                          {users.map((u, idx) => {
                            const isAlreadyInTeam = team.some(
                              (m) => m.email.toLowerCase() === u.email.toLowerCase()
                            );
                            return (
                              <div
                                key={u.uid || u.email || `usr-team-${idx}`}
                                className="p-3 rounded-xl bg-[#090c1e] border border-[#202958] flex items-center justify-between hover:border-purple-500/50 transition-colors"
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 rounded-full bg-indigo-600/30 text-indigo-300 font-bold flex items-center justify-center text-xs">
                                    {u.name.charAt(0)}
                                  </div>
                                  <div>
                                    <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                                      <span>{u.name}</span>
                                      <span className="text-[10px] text-purple-300 font-mono">({u.role || 'User'})</span>
                                    </div>
                                    <span className="text-[11px] text-white/50 font-mono">{u.email}</span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleSelectExistingUserForMember(u)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    isAlreadyInTeam
                                      ? 'bg-white/10 text-white/70 hover:bg-white/20'
                                      : 'bg-purple-600 hover:bg-purple-500 text-white shadow'
                                  }`}
                                >
                                  {isAlreadyInTeam ? 'રોલ બદલો (Edit)' : 'પસંદ કરો (Select)'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      /* Tab 2: Custom details and permissions */
                      <form onSubmit={handleAddTeamMember} className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-white/70 block mb-1">
                              સભ્યનું પૂરું નામ (Full Name) *
                            </label>
                            <input
                              type="text"
                              value={newTeamMember.name}
                              onChange={(e) => setNewTeamMember({ ...newTeamMember, name: e.target.value })}
                              placeholder="દા.ત. શક્તિસિંહ પઢિયાર / Anand Varma"
                              className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white focus:outline-none focus:border-purple-500"
                              required
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-white/70 block mb-1">
                              ઈમેઈલ સરનામું (Email) *
                            </label>
                            <input
                              type="email"
                              value={newTeamMember.email}
                              onChange={(e) => setNewTeamMember({ ...newTeamMember, email: e.target.value })}
                              placeholder="user@zoya.ai"
                              className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white focus:outline-none focus:border-purple-500"
                              required
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-white/70 block mb-1">
                              વિભાગ (Department)
                            </label>
                            <input
                              type="text"
                              value={newTeamMember.department}
                              onChange={(e) => setNewTeamMember({ ...newTeamMember, department: e.target.value })}
                              placeholder="Customer Support / Tech / Marketing"
                              className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white focus:outline-none focus:border-purple-500"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-white/70 block mb-1">
                              એડમિન રોલ લેવલ (Role) *
                            </label>
                            <select
                              value={newTeamMember.role}
                              onChange={(e) => {
                                const chosenRole = e.target.value;
                                const defaultPerms =
                                  chosenRole === 'Super Admin'
                                    ? ['all']
                                    : chosenRole === 'Support Manager'
                                    ? ['view_users', 'verify_users', 'block_users', 'send_notifications']
                                    : chosenRole === 'Content Editor'
                                    ? ['manage_content', 'edit_prompts', 'manage_banners']
                                    : ['view_transactions', 'process_refunds', 'view_reports'];
                                setNewTeamMember({
                                  ...newTeamMember,
                                  role: chosenRole,
                                  permissions: defaultPerms,
                                });
                              }}
                              className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white focus:outline-none focus:border-purple-500"
                            >
                              <option value="Support Manager">Support Manager (વપરાશકર્તા & નોટિફિકેશન)</option>
                              <option value="Content Editor">Content Editor (લાઇવ બેનર્સ & પ્રોમ્પ્ટ્સ)</option>
                              <option value="Billing Admin">Billing Admin (પેમેન્ટ્સ & રિફંડ)</option>
                              <option value="Super Admin">Super Admin (સંપૂર્ણ અનિયંત્રિત એક્સેસ)</option>
                            </select>
                          </div>
                        </div>

                        {/* Granular Permission Toggles */}
                        <div>
                          <label className="text-[11px] font-semibold text-white/70 block mb-1.5">
                            પરમિશન સેટિંગ્સ (Granular Permissions)
                          </label>
                          <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs">
                            {[
                              { id: 'view_users', label: 'વપરાશકર્તાઓ જુઓ (View Users)' },
                              { id: 'verify_users', label: 'એકાઉન્ટ વેરિફાય કરો (Verify KYC)' },
                              { id: 'block_users', label: 'યુઝર બ્લોક/અનબ્લોક (Block Users)' },
                              { id: 'manage_content', label: 'બેનર્સ અને પ્રોમ્પ્ટ્સ (Content)' },
                              { id: 'process_refunds', label: 'રિફંડ અને બિલિંગ (Refunds)' },
                              { id: 'send_notifications', label: 'બ્રોડકાસ્ટ મોકલો (Broadcasts)' },
                            ].map((perm) => {
                              const isChecked =
                                newTeamMember.role === 'Super Admin' ||
                                newTeamMember.permissions?.includes(perm.id) ||
                                newTeamMember.permissions?.includes('all');
                              return (
                                <label
                                  key={perm.id}
                                  className="flex items-center space-x-2 text-[11px] text-white/80 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    disabled={newTeamMember.role === 'Super Admin'}
                                    onChange={(e) => {
                                      let perms = [...(newTeamMember.permissions || [])];
                                      if (e.target.checked) {
                                        perms.push(perm.id);
                                      } else {
                                        perms = perms.filter((p) => p !== perm.id);
                                      }
                                      setNewTeamMember({ ...newTeamMember, permissions: perms });
                                    }}
                                    className="rounded border-[#202958] text-purple-600 focus:ring-0"
                                  />
                                  <span>{perm.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-end space-x-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setIsTeamModalOpen(false)}
                            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-white font-semibold cursor-pointer"
                          >
                            રદ કરો (Cancel)
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-xs text-white cursor-pointer shadow-lg shadow-purple-600/30 flex items-center space-x-1.5"
                          >
                            <UserCheck className="w-4 h-4" />
                            <span>સભ્ય ઉમેરો અને રોલ સોંપો (Add & Assign)</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* =========================================================
                  MODAL 2: REMOVE MEMBER IN-APP CONFIRMATION MODAL (સભ્ય દૂર કરો)
              ========================================================== */}
              {memberToRemove && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#120f24] border border-rose-500/40 rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="flex items-center space-x-3 text-rose-400">
                      <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center shrink-0">
                        <UserMinus className="w-6 h-6 text-rose-400" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">સભ્ય દૂર કરો (Remove Member)</h3>
                        <p className="text-xs text-rose-300/80">એડમિન પરમિશન રદ કરવાની પ્રક્રિયા</p>
                      </div>
                    </div>

                    <p className="text-xs text-white/70 leading-relaxed">
                      શું તમે ખરેખર <strong className="text-white font-bold">{memberToRemove.name}</strong> ({memberToRemove.email}) ને એડમિન ટીમમાંથી દૂર કરવા માંગો છો?
                    </p>

                    <div className="p-3 rounded-2xl bg-black/40 border border-white/10 text-xs space-y-1">
                      <div className="flex justify-between text-white/60">
                        <span>વર્તમાન રોલ:</span>
                        <span className="font-bold text-purple-300">{memberToRemove.role}</span>
                      </div>
                      <div className="flex justify-between text-white/60">
                        <span>વિભાગ:</span>
                        <span className="text-white/80">{memberToRemove.department || 'Operations'}</span>
                      </div>
                      <div className="flex justify-between text-white/60">
                        <span>પરિણામ:</span>
                        <span className="text-rose-300">તમામ એડમિન એક્સેસ તરત જ રદ થશે</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-end space-x-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setMemberToRemove(null)}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                      >
                        ના, રદ કરો (Cancel)
                      </button>

                      <button
                        type="button"
                        onClick={handleConfirmRemoveMember}
                        className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer shadow-lg shadow-rose-600/30 flex items-center space-x-1.5 active:scale-95 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>હા, સભ્ય દૂર કરો (Confirm Remove)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================
                  MODAL 3: DELETE USER IN-APP CONFIRMATION MODAL (યુઝર ડિલીટ કરો)
              ========================================================== */}
              {userToDelete && (
                <div
                  role="dialog"
                  aria-modal="true"
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
                >
                  <div className="w-full max-w-md bg-[#120f24] border border-rose-500/40 rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="flex items-center space-x-3 text-rose-400">
                      <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center shrink-0">
                        <Trash2 className="w-6 h-6 text-rose-400" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">યુઝર એકાઉન્ટ ડિલીટ કરો (Delete User)</h3>
                        <p className="text-xs text-rose-300/80">આ ક્રિયા પાછી ફેરવી શકાશે નહીં</p>
                      </div>
                    </div>

                    <p className="text-xs text-white/75 leading-relaxed">
                      શું તમે ખરેખર <strong className="text-white font-bold break-all">{userToDelete}</strong> નું એકાઉન્ટ કાયમ માટે ડિલીટ કરવા માંગો છો?
                    </p>

                    <div className="flex items-center justify-end space-x-2 pt-2">
                      <button
                        type="button"
                        disabled={isDeletingUser}
                        onClick={() => setUserToDelete(null)}
                        className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                      >
                        ના, રદ કરો (Cancel)
                      </button>

                      <button
                        type="button"
                        disabled={isDeletingUser}
                        onClick={handleConfirmDeleteUser}
                        className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer shadow-lg shadow-rose-600/30 flex items-center space-x-1.5 active:scale-95 transition-all disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{isDeletingUser ? 'ડિલીટ થઈ રહ્યું છે...' : 'હા, ડિલીટ કરો (Delete)'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================
                  MODAL 3: EDIT MEMBER MODAL (સભ્યની પરમિશન ફેરફાર કરો)
              ========================================================== */}
              {isEditModalOpen && memberToEdit && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
                  <div className="w-full max-w-md bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          <Edit3 className="w-5 h-5 text-indigo-400" />
                          <span>સભ્યની વિગતો સંપાદિત કરો (Edit Member)</span>
                        </h3>
                        <p className="text-xs text-white/50">{memberToEdit.name} • {memberToEdit.email}</p>
                      </div>
                      <button onClick={() => setIsEditModalOpen(false)} className="text-white/50 hover:text-white">✕</button>
                    </div>

                    <form onSubmit={handleSaveEditMember} className="space-y-3.5">
                      <div>
                        <label className="text-[11px] font-semibold text-white/70 block mb-1">હોદ્દો / રોલ (Role)</label>
                        <select
                          value={memberToEdit.role}
                          onChange={(e) => setMemberToEdit({ ...memberToEdit, role: e.target.value })}
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                        >
                          <option value="Support Manager">Support Manager (વપરાશકર્તા & નોટિફિકેશન)</option>
                          <option value="Content Editor">Content Editor (લાઇવ બેનર્સ & પ્રોમ્પ્ટ્સ)</option>
                          <option value="Billing Admin">Billing Admin (પેમેન્ટ્સ & રિફંડ)</option>
                          <option value="Super Admin">Super Admin (સંપૂર્ણ અનિયંત્રિત એક્સેસ)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-white/70 block mb-1">વિભાગ (Department)</label>
                        <input
                          type="text"
                          value={memberToEdit.department || ''}
                          onChange={(e) => setMemberToEdit({ ...memberToEdit, department: e.target.value })}
                          placeholder="e.g. Support / Operations / Finance"
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-white/70 block mb-1">સ્થિતિ (Status)</label>
                        <select
                          value={memberToEdit.status || 'Active'}
                          onChange={(e) => setMemberToEdit({ ...memberToEdit, status: e.target.value })}
                          className="w-full p-2.5 rounded-xl bg-[#090c1e] border border-[#202958] text-xs text-white"
                        >
                          <option value="Active">સક્રિય (Active)</option>
                          <option value="Suspended">સ્થગિત (Suspended)</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-end space-x-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsEditModalOpen(false)}
                          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-white cursor-pointer"
                        >
                          રદ કરો
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-indigo-600/30"
                        >
                          ફેરફારો સેવ કરો (Save Changes)
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================
              MODAL 4: ADMIN PANEL THEME & WALLPAPER CUSTOMIZER
          ========================================================== */}
          {isThemeModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
              <div className="w-full max-w-lg bg-[#0f142e] border border-[#253160] rounded-3xl p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#202958]">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Palette className="w-5 h-5 text-cyan-400" />
                      <span>એડમિન પેનલ થીમ અને વૉલપેપર (Theme & Wallpaper)</span>
                    </h3>
                    <p className="text-xs text-white/50">તમારા પસંદગીના વિઝ્યુઅલ લુક અને બેકગ્રાઉન્ડ સેટ કરો</p>
                  </div>
                  <button onClick={() => setIsThemeModalOpen(false)} className="text-white/50 hover:text-white">✕</button>
                </div>

                {/* Theme Selector */}
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-2 font-mono uppercase tracking-wider">
                    ૧. થીમ કલર પેલેટ (Color Theme)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {Object.entries(THEME_CONFIGS).map(([key, item]) => (
                      <button
                        key={key}
                        onClick={() => handleSelectTheme(key)}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          adminTheme === key
                            ? 'border-purple-500 bg-purple-500/15 shadow-md shadow-purple-500/20'
                            : 'border-white/10 bg-[#090c1e] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <div
                            className={`w-4 h-4 rounded-full bg-gradient-to-tr ${item.accent} shadow`}
                          />
                          <span className="text-xs font-bold text-white">{item.name}</span>
                        </div>
                        {adminTheme === key && <Check className="w-4 h-4 text-purple-400" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Wallpaper Pattern Selector */}
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-2 font-mono uppercase tracking-wider">
                    ૨. વૉલપેપર પેટર્ન (Wallpaper Background Style)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { key: 'aurora-glass', label: 'ઓરોરા ગ્લાસ (Aurora Glass • Default)' },
                      { key: 'mesh', label: 'એમ્બિયન્ટ ગ્લો (Mesh Glow)' },
                      { key: 'grid', label: 'સાયબર ગ્રીડ (Cyber Grid)' },
                      { key: 'cosmic', label: 'કોસ્મિક સ્પેસ (Cosmic)' },
                      { key: 'minimal', label: 'સ્લીક ડાર્ક (Minimal)' },
                    ].map((wp) => (
                      <button
                        key={wp.key}
                        onClick={() => handleSelectWallpaper(wp.key)}
                        className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer text-xs font-semibold ${
                          adminWallpaper === wp.key
                            ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 font-bold shadow-md shadow-cyan-500/20'
                            : 'border-white/10 bg-[#090c1e] text-white/60 hover:text-white'
                        }`}
                      >
                        {wp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setIsThemeModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-purple-600/30"
                  >
                    લાગુ કરો અને પૂર્ણ કરો (Apply Theme)
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
