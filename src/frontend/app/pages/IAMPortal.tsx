import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  ChevronDown,
  UserCircle2,
  Users,
  ClipboardList,
  UserPlus,
  Shield,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  LogOut,
  Key,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  HardHat,
  Camera,
  ImagePlus,
  Upload,
  FileSpreadsheet,
  Database,
  Check,
  FileText,
  Clock,
  Sparkles,
  Loader2
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast, Toaster } from "sonner";
import { supabase } from "../../../backend/supabase";
import lrtLogo from "../../imports/iam-portal-logo.png";

// ─── Types ───────────────────────────────────────────────────────────────────
type Tab = "active-directory" | "provision" | "audit-logs" | "pipeline-logs" | "data-ingestion";
type UserStatus = "active" | "inactive";

interface DirectoryUser {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  role: string;
  mobile: string;
  email: string;
  status: UserStatus;
  station?: string;
  photo_url?: string;
  security_key?: string;
}

interface AuditEntry {
  id: string;
  created_at: string;
  actor_username: string;
  action: string;
  target: string;
  result: "success" | "warning" | "error";
}

interface ScraperEvent {
  id: string;
  source_name: string;
  post_text: string;
  category: string;
  post_date: string;
}

interface CalendarMonitor {
  table_name: string;
  rows_processed: number;
  last_processed_at: string;
}

// ─── Demo Data ───────────────────────────────────────────────────────────────
export const LRT2_STATIONS = [
  "Antipolo", "Marikina-Pasig", "Santolan", "Katipunan", "Anonas", 
  "Araneta Center-Cubao", "Betty Go-Belmonte", "J. Ruiz", "Gilmore", 
  "V. Mapa", "Pureza", "Legarda", "Recto"
];





const ROLES = ["All Roles", "Provision Officer", "Command Center Officer", "Ground Control Staff"];

// ─── Toggle Switch ────────────────────────────────────────────────────────────
function ToggleSwitch({ active, onToggle, disabled }: { readonly active: boolean; readonly onToggle: () => void; readonly disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onToggle}
      disabled={disabled}
      title={disabled ? "Provision Officer status cannot be toggled off" : undefined}
      className={`relative inline-flex items-center flex-shrink-0 focus:outline-none ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
      style={{ width: 44, height: 24 }}
      aria-label={active ? "Deactivate" : "Activate"}
    >
      <span
        className="absolute inset-0 rounded-full transition-colors duration-200"
        style={{ background: active ? "#22C55E" : "#D1D5DB" }}
      />
      <span
        className="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200"
        style={{
          left: active ? "calc(100% - 20px)" : "4px",
          transform: "none",
        }}
      />
    </button>
  );
}

// ─── Active Directory Tab ─────────────────────────────────────────────────────
function ActiveDirectoryTab({ users, setUsers }: { readonly users: DirectoryUser[], readonly setUsers: React.Dispatch<React.SetStateAction<DirectoryUser[]>> }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [roleOpen, setRoleOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<DirectoryUser | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, roleFilter]);

  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    const { error } = await supabase.schema('iam').from('users').update({ status: newStatus }).eq('id', id);
    if (error) {
      toast.error("Failed to update status");
      return;
    }
    setUsers((prev) => prev.map((u) => u.id === id ? { ...u, status: newStatus as UserStatus } : u));
    if (selectedUser?.id === id) {
      setSelectedUser(prev => prev ? { ...prev, status: newStatus as UserStatus } : null);
    }
  };

  const filtered = users.filter((u) => {
    const matchSearch =
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.first_name.toLowerCase().includes(search.toLowerCase()) ||
      u.last_name.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase()) ||
      u.mobile.includes(search);
    const matchRole =
      roleFilter === "All Roles" ||
      (roleFilter === "Provision Officer" && (u.role === "PO-ADMIN" || u.role === "Provision Officer" || u.role === "Superadmin")) ||
      u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentItems = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <>
      <div
        className="bg-white overflow-hidden mt-6"
        style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB" }}
      >
        {/* Card Header */}
        <div
          className="flex flex-col gap-4 px-6 py-5 border-b"
          style={{ borderColor: "#F3F4F6" }}
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>
                System User Directory
              </h2>
              <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
                {filtered.length} user{filtered.length === 1 ? "" : "s"} found
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Search */}
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "#9CA3AF" }}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search users..."
                  style={{
                    paddingLeft: 34,
                    paddingRight: 12,
                    paddingTop: 8,
                    paddingBottom: 8,
                    border: "1px solid #E5E7EB",
                    borderRadius: 8,
                    fontSize: "0.82rem",
                    color: "#111827",
                    background: "#F9FAFB",
                    outline: "none",
                    width: 220,
                    fontFamily: "Inter, sans-serif",
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = "#4B0082";
                    e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.1)";
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = "#E5E7EB";
                    e.target.style.boxShadow = "none";
                  }}
                />
              </div>

              {/* Filter by Role Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setRoleOpen((v) => !v)}
                  className="flex items-center gap-2"
                  style={{
                    padding: "8px 14px",
                    border: "1px solid #E5E7EB",
                    borderRadius: 8,
                    fontSize: "0.82rem",
                    color: "#374151",
                    background: "#F9FAFB",
                    cursor: "pointer",
                    fontFamily: "Inter, sans-serif",
                    fontWeight: 500,
                  }}
                >
                  {roleFilter}
                  <ChevronDown size={14} style={{ color: "#9CA3AF" }} />
                </button>
                {roleOpen && (
                  <div
                    className="absolute right-0 z-20 mt-1 py-1 bg-white border border-gray-200"
                    style={{ borderRadius: 8, minWidth: 160, boxShadow: "0 4px 16px rgba(0,0,0,0.10)" }}
                  >
                    {ROLES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => { setRoleFilter(r); setRoleOpen(false); }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors"
                        style={{
                          fontSize: "0.82rem",
                          color: roleFilter === r ? "#4B0082" : "#374151",
                          fontWeight: roleFilter === r ? 600 : 400,
                          fontFamily: "Inter, sans-serif",
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                {["Username", "System Role", "Mobile Number", "Account Status", "Actions"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "11px 20px",
                      textAlign: "left",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      color: "#6B7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="text-center py-12"
                    style={{ color: "#9CA3AF", fontSize: "0.85rem" }}
                  >
                    No users match your search.
                  </td>
                </tr>
              )}
              {currentItems.map((user, idx) => (
                <tr
                  key={user.id}
                  style={{
                    borderBottom: idx < currentItems.length - 1 ? "1px solid #F3F4F6" : "none",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#FAFAFA")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  {/* Username */}
                  <td style={{ padding: "14px 20px" }}>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontSize: "0.85rem",
                        color: "#1F2937",
                        fontWeight: 500,
                      }}
                    >
                      {user.username}
                    </span>
                  </td>

                  {/* System Role */}
                  <td style={{ padding: "14px 20px" }}>
                    {(() => {
                      const isPoAdmin = user.role === "PO-ADMIN" || user.role === "Provision Officer" || user.role === "Superadmin";
                      const displayRole = isPoAdmin ? "Provision Officer" : user.role;
                      const roleBg = isPoAdmin ? "#FEF3C7" : user.role === "Command Center Officer" ? "#EDE9FE" : "#E0F2FE";
                      const roleColor = isPoAdmin ? "#D97706" : user.role === "Command Center Officer" ? "#4B0082" : "#0284C7";
                      return (
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                          style={{
                            background: roleBg,
                            color: roleColor,
                            fontSize: "0.75rem",
                            fontWeight: 600,
                          }}
                        >
                          {isPoAdmin || user.role === "Command Center Officer" ? <Shield size={11} /> : <HardHat size={11} />}
                          {displayRole}
                        </span>
                      );
                    })()}
                  </td>

                  {/* Mobile Number */}
                  <td style={{ padding: "14px 20px", fontSize: "0.84rem", color: "#4B5563" }}>
                    {user.mobile}
                  </td>

                  {/* Account Status */}
                  <td style={{ padding: "14px 20px" }}>
                    <div className="flex items-center">
                      <ToggleSwitch
                        active={user.status === "active"}
                        onToggle={() => toggleStatus(user.id, user.status)}
                        disabled={user.role === "PO-ADMIN" || user.role === "Provision Officer" || user.role === "Superadmin"}
                      />
                    </div>
                  </td>

                  {/* Actions */}
                  <td style={{ padding: "14px 20px" }}>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(user)}
                      className="flex items-center gap-1.5"
                      style={{
                        padding: "6px 14px",
                        borderRadius: 6,
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        fontFamily: "Inter, sans-serif",
                        cursor: "pointer",
                        border: "1px solid #E5E7EB",
                        background: "#FFFFFF",
                        color: "#374151",
                        transition: "all 0.15s",
                      }}
                      onMouseEnter={(e) => {
                        const b = e.currentTarget;
                        b.style.borderColor = "#4B0082";
                        b.style.color = "#4B0082";
                      }}
                      onMouseLeave={(e) => {
                        const b = e.currentTarget;
                        b.style.borderColor = "#E5E7EB";
                        b.style.color = "#374151";
                      }}
                    >
                      <Eye size={14} />
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-6 py-3"
          style={{ borderTop: "1px solid #F3F4F6", background: "#FAFAFA" }}
        >
          <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>
            Showing {currentItems.length} of {filtered.length} matching accounts
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: "4px 12px",
                border: "1px solid #E5E7EB",
                borderRadius: 6,
                fontSize: "0.78rem",
                color: currentPage === 1 ? "#9CA3AF" : "#374151",
                background: currentPage === 1 ? "#F3F4F6" : "#FFFFFF",
                cursor: currentPage === 1 ? "not-allowed" : "pointer",
                fontFamily: "Inter, sans-serif",
              }}
            >
              Previous
            </button>
            <span className="text-xs px-2 text-gray-500">Page {currentPage} of {totalPages}</span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: "4px 12px",
                border: "1px solid #E5E7EB",
                borderRadius: 6,
                fontSize: "0.78rem",
                color: currentPage === totalPages ? "#9CA3AF" : "#374151",
                background: currentPage === totalPages ? "#F3F4F6" : "#FFFFFF",
                cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                fontFamily: "Inter, sans-serif",
              }}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Expanded State / Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)" }}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col transform transition-all duration-300 scale-100 opacity-100">
            {/* Header */}
            <div className="px-6 py-4 flex items-center justify-between bg-gray-50 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">Personnel Details</h3>
              <div className="flex items-center gap-5">
                <div className="flex items-center gap-2.5">
                  <span className={`text-[0.7rem] font-bold uppercase tracking-wider ${selectedUser.status === 'active' ? 'text-green-600' : 'text-gray-500'}`}>
                    {selectedUser.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                  <ToggleSwitch
                    active={selectedUser.status === 'active'}
                    onToggle={() => toggleStatus(selectedUser.id, selectedUser.status)}
                  />
                </div>
                <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <XCircle size={20} />
                </button>
              </div>
            </div>
            {/* Body */}
            <div className="px-6 py-6 flex flex-col gap-6">
              <div className="flex items-center gap-4">
                <div className="relative group w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0 text-[#4B0082] overflow-hidden" style={{ background: "#F7F0FF" }}>
                  <UserCircle2 size={32} className="transition-opacity duration-200 group-hover:opacity-20" />
                  <label className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer z-10">
                    <Camera size={18} className="text-white mb-0.5" />
                    <span className="text-[0.55rem] font-semibold text-white uppercase tracking-wider">Photo</span>
                    <input type="file" accept="image/*" className="hidden" />
                  </label>
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900 uppercase tracking-wide">
                    {selectedUser.first_name} {selectedUser.last_name}
                  </h4>
                  <p className="text-sm font-semibold text-[#4B0082] flex items-center gap-1.5 mt-1">
                    {selectedUser.role === "Command Center Officer" ? <Shield size={14} /> : <HardHat size={14} />}
                    {selectedUser.username} · {selectedUser.role}
                  </p>
                </div>
              </div>

              {/* Identity & Contact Details */}
              <div>
                <h5 className="text-sm font-bold text-gray-900 border-b border-gray-200 pb-2 mb-4">Identity & Contact Details</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <span className="text-xs font-medium text-gray-500">First Name</span>
                    <span className="text-sm font-semibold text-gray-900">{selectedUser.first_name}</span>
                  </div>
                  <div className="flex flex-col gap-1 bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <span className="text-xs font-medium text-gray-500">Last Name</span>
                    <span className="text-sm font-semibold text-gray-900">{selectedUser.last_name}</span>
                  </div>
                  <div className="flex flex-col gap-1 bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <span className="text-xs font-medium text-gray-500">Mobile Number</span>
                    <span className="text-sm font-semibold text-gray-900">{selectedUser.mobile}</span>
                  </div>
                  <div className="flex flex-col gap-1 bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <span className="text-xs font-medium text-gray-500">Email Address</span>
                    <span className="text-sm font-semibold text-gray-900 break-all">{selectedUser.email || "N/A"}</span>
                  </div>
                </div>
              </div>


            </div>
            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
              <button 
                onClick={async () => {
                  if (window.confirm('Are you sure you want to permanently delete this user? This action cannot be undone.')) {
                    const { data, error } = await supabase.rpc('delete_user_account', { p_iam_id: selectedUser.id });
                    if (error || (data && !data.success)) {
                      toast.error(error?.message || data?.error || 'Failed to delete user');
                    } else {
                      toast.success('User deleted successfully');
                      setUsers((prev) => prev.filter(u => u.id !== selectedUser.id));
                      setSelectedUser(null);
                    }
                  }
                }}
                className="px-5 py-2 bg-red-50 border border-red-200 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors"
              >
                Delete Account
              </button>
              <button onClick={() => setSelectedUser(null)} className="px-5 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ─── Provision New Account Tab ────────────────────────────────────────────────
function ProvisionTab({ onAddUser, onSuccess, users }: { readonly onAddUser: (u: DirectoryUser) => void, readonly onSuccess: () => void, readonly users: DirectoryUser[] }) {
  const [form, setForm] = useState<{
    first_name: string;
    last_name: string;
    role: string;
    email: string;
    mobile: string;
    imagePreview: string | null;
  }>({
    first_name: "",
    last_name: "",
    role: "",
    email: "",
    mobile: "",
    imagePreview: null,
  });

  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (field: string, value: string | null) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        handleChange("imagePreview", reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Dynamic generation
  let rolePrefix = "";
  if (form.role === "Ground Control Staff") {
    rolePrefix = "GCS";
  } else if (form.role === "Command Center Officer") {
    rolePrefix = "CCO";
  }
  const autoUsername = React.useMemo(() => {
    if (!rolePrefix) return "";
    let maxNum = 9;
    users.forEach(u => {
      if (u.username.startsWith(rolePrefix)) {
        const num = parseInt(u.username.replace(rolePrefix, ''), 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    });
    return `${rolePrefix}${String(maxNum + 1).padStart(4, '0')}`;
  }, [rolePrefix, users]);

  const autoKey = React.useMemo(() => {
    if (!rolePrefix) return "";
    return `${rolePrefix}-${(Math.floor(Math.random() * 9000) + 1000).toString(16).toUpperCase()}`;
  }, [rolePrefix]);

  const autoPassword = React.useMemo(() => {
    let prefix = "USR";
    if (form.role === "Command Center Officer") prefix = "CCO";
    if (form.role === "Ground Control Staff") prefix = "GCS";
    
    const raw = `${form.first_name.trim().toLowerCase()}${form.last_name.trim().toLowerCase()}${form.email.trim().toLowerCase()}`;
    if (!raw) return `${prefix}-XXXXXX`;
    
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
        const char = raw.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    
    const hashStr = Math.abs(hash).toString(16).toUpperCase().padStart(8, '0');
    return `${prefix}-${hashStr}`;
  }, [form.role, form.first_name, form.last_name, form.email]);

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();

    // 1. Validate Email Domain (Frontend Regex)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      toast.error('Cannot provision account: Invalid email format.');
      return;
    }

    const station = form.role === "Ground Control Staff" ? LRT2_STATIONS[Math.floor(Math.random() * LRT2_STATIONS.length)] : null;
    
    const { data, error } = await supabase.rpc('provision_user', {
      p_email: form.email,
      p_password: autoPassword,
      p_role: form.role,
      p_first_name: form.first_name,
      p_last_name: form.last_name,
      p_mobile: form.mobile,
      p_username: autoUsername,
      p_security_key: autoKey,
      p_station: station
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    if (data && data.success === false) {
      toast.error(data.error || 'Failed to provision user');
      return;
    }

    // Trigger Supabase Email Confirmation
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: form.email,
    });

    if (resendError) {
      toast.error('User provisioned, but failed to send confirmation email: ' + resendError.message);
      // We still proceed to add them to the local UI state so the admin can see them
    } else {
      toast.success('User successfully provisioned! Confirmation email sent.');
    }

    const newUser: DirectoryUser = {
      id: data.iam_id,
      username: autoUsername,
      first_name: form.first_name,
      last_name: form.last_name,
      role: form.role,
      email: form.email,
      mobile: form.mobile,
      security_key: autoKey,
      station: station || undefined,
      status: 'active'
    };

    // Send credentials via email
    try {
      const { data: emailData, error: emailError } = await supabase.functions.invoke('send-email', {
        body: {
          type: 'send-credentials',
          email: form.email,
          password: autoPassword,
          firstName: form.first_name,
          lastName: form.last_name,
          role: form.role,
          username: autoUsername,
        }
      });

      if (emailError || !emailData?.success) {
        console.error("Email Error:", emailError || emailData);
        toast.warning('Account created, but failed to send credentials email.');
      } else {
        toast.success('Account provisioned & credentials sent via email!');
      }
    } catch (err) {
      toast.warning('Account created, but failed to send credentials email.');
    }

    onAddUser(newUser);
    setForm({ first_name: "", last_name: "", role: "", email: "", mobile: "", imagePreview: null });
    onSuccess();
  };

  // Validation: Either valid email OR exactly 11 digits for mobile
  const hasValidContact = form.email.trim() !== "" || form.mobile.length === 11;
  const isMobileValid = form.mobile === "" || form.mobile.length === 11;

  const isValid = 
    form.first_name.trim() !== "" && 
    form.last_name.trim() !== "" && 
    form.role !== "" && 
    hasValidContact &&
    isMobileValid;

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    border: "1px solid #E5E7EB",
    borderRadius: 8,
    fontSize: "0.84rem",
    color: "#111827",
    background: "#FAFAFA",
    fontFamily: "Inter, sans-serif",
    outline: "none",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.8rem",
    fontWeight: 600,
    color: "#374151",
    marginBottom: 6,
  };

  return (
    <div
      className="bg-white mt-6"
      style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB" }}
    >
      <div className="px-6 py-5 border-b" style={{ borderColor: "#F3F4F6" }}>
        <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>
          Permission & Role Provisioning
        </h2>
        <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
          Create a new system user and assign role-based access permissions.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="px-6 py-6 grid grid-cols-2 gap-5">
        {/* Row 1 */}
        <div className="col-span-1">
          <label htmlFor="firstName" style={labelStyle}>First Name</label>
          <input
            id="firstName"
            required
            value={form.first_name}
            onChange={(e) => handleChange("first_name", e.target.value)}
            placeholder="e.g. Juan"
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = "#4B0082"; e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.1)"; }}
            onBlur={(e) => { e.target.style.borderColor = "#E5E7EB"; e.target.style.boxShadow = "none"; }}
          />
        </div>

        <div className="col-span-1">
          <label htmlFor="lastName" style={labelStyle}>Last Name</label>
          <input
            id="lastName"
            required
            value={form.last_name}
            onChange={(e) => handleChange("last_name", e.target.value)}
            placeholder="e.g. Dela Cruz"
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = "#4B0082"; e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.1)"; }}
            onBlur={(e) => { e.target.style.borderColor = "#E5E7EB"; e.target.style.boxShadow = "none"; }}
          />
        </div>

        {/* Row 2 */}
        <div className="col-span-1">
          <label htmlFor="role" style={labelStyle}>System Role</label>
          <div className="relative">
            <select
              id="role"
              required
              value={form.role}
              onChange={(e) => handleChange("role", e.target.value)}
              style={{ ...inputStyle, appearance: "none", paddingRight: 36, cursor: "pointer" }}
              onFocus={(e) => { e.target.style.borderColor = "#4B0082"; e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.1)"; }}
              onBlur={(e) => { e.target.style.borderColor = "#E5E7EB"; e.target.style.boxShadow = "none"; }}
            >
              <option value="">Select role…</option>
              <option value="Command Center Officer">Command Center Officer</option>
              <option value="Ground Control Staff">Ground Control Staff</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "#9CA3AF" }} />
          </div>
        </div>

        <div className="col-span-1">
          <label htmlFor="email" style={labelStyle}>Email Address</label>
          <input
            id="email"
            type="email"
            value={form.email}
            onChange={(e) => handleChange("email", e.target.value)}
            placeholder="user@lrta.gov.ph"
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = "#4B0082"; e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.1)"; }}
            onBlur={(e) => { e.target.style.borderColor = "#E5E7EB"; e.target.style.boxShadow = "none"; }}
          />
        </div>

        {/* Row 3 */}
        <div className="col-span-1">
          <label htmlFor="systemUsername" style={labelStyle}>System Username</label>
          <input
            id="systemUsername"
            readOnly
            value={autoUsername}
            placeholder="Auto-generated based on role"
            style={{ 
              ...inputStyle, 
              background: "#F3F4F6", 
              color: "#6B7280", 
              cursor: "not-allowed" 
            }}
          />
        </div>

        <div className="col-span-1">
          <label htmlFor="mobile" style={labelStyle}>Mobile Number</label>
          <input
            id="mobile"
            type="tel"
            value={form.mobile}
            onChange={(e) => {
              const numbersOnly = e.target.value.replace(/\D/g, '').slice(0, 11);
              handleChange("mobile", numbersOnly);
            }}
            placeholder="09171234567"
            style={inputStyle}
            onFocus={(e) => { e.target.style.borderColor = "#4B0082"; e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.1)"; }}
            onBlur={(e) => { e.target.style.borderColor = "#E5E7EB"; e.target.style.boxShadow = "none"; }}
          />
        </div>

        {/* Row 4 */}
        <div className="col-span-1">
          <label htmlFor="password" style={labelStyle}>Login Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              readOnly
              value={autoPassword}
              placeholder="Auto-generated hash"
              style={{ ...inputStyle, background: "#F3F4F6", color: "#6B7280", cursor: "not-allowed", paddingRight: 40 }}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-[#4B0082] transition-colors"
                title="Toggle Visibility"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>
        </div>

        {/* Row 5 */}
        <div className="col-span-1">
          <div style={labelStyle}>Generated Security Key</div>
          <div
            style={{
              width: "100%",
              padding: "10px 14px",
              border: "1px dashed #D1D5DB",
              borderRadius: 8,
              fontSize: "0.84rem",
              color: autoKey ? "#111827" : "#9CA3AF",
              background: "#F9FAFB",
              fontFamily: "monospace",
              fontWeight: 600,
              letterSpacing: "0.05em",
              display: "flex",
              alignItems: "center",
              height: "41px"
            }}
          >
            {autoKey || "Pending role selection..."}
          </div>
        </div>

        <div className="col-span-1">
          <div style={labelStyle}>Personnel Image (Optional)</div>
          <label
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed transition-colors relative overflow-hidden group"
            style={{
              height: "41px",
              borderColor: "#D1D5DB",
              background: "#FAFAFA",
              color: "#6B7280",
              cursor: "pointer",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#4B0082"; e.currentTarget.style.background = "#F7F0FF"; e.currentTarget.style.color = "#4B0082"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#D1D5DB"; e.currentTarget.style.background = "#FAFAFA"; e.currentTarget.style.color = "#6B7280"; }}
          >
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleImageChange}
            />
            {form.imagePreview ? (
              <>
                <img src={form.imagePreview} alt="Preview" className="w-full h-full object-cover absolute inset-0 z-0" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity z-10">
                  <span className="text-white text-xs font-medium flex items-center gap-1.5"><Camera size={14} /> Edit</span>
                </div>
              </>
            ) : (
              <>
                <ImagePlus size={16} />
                <span style={{ fontSize: "0.8rem", fontWeight: 500 }}>Add Image</span>
              </>
            )}
          </label>
        </div>

        {/* Action Buttons */}
        <div className="col-span-2 flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => setForm({ first_name: "", last_name: "", role: "", email: "", mobile: "", imagePreview: null })}
            style={{
              padding: "9px 20px",
              borderRadius: 8,
              fontSize: "0.84rem",
              fontWeight: 600,
              fontFamily: "Inter, sans-serif",
              border: "1px solid #E5E7EB",
              background: "#F9FAFB",
              color: "#374151",
              cursor: "pointer",
            }}
          >
            Clear
          </button>
          <button
            type="submit"
            disabled={!isValid}
            style={{
              padding: "9px 24px",
              borderRadius: 8,
              fontSize: "0.84rem",
              fontWeight: 700,
              fontFamily: "Inter, sans-serif",
              border: "none",
              background: isValid ? "#4B0082" : "#D1D5DB",
              color: "#FFFFFF",
              cursor: isValid ? "pointer" : "not-allowed",
              boxShadow: isValid ? "0 2px 8px rgba(75,0,130,0.30)" : "none",
              transition: "all 0.2s"
            }}
          >
            Provision Account
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Audit Logs Tab ───────────────────────────────────────────────────────────
type AuditCategoryFilter = "all" | "command-center" | "ground-control" | "super-admin" | "data-ingestion";

function AuditLogsTab({ logs, onRefresh }: { logs: AuditEntry[]; onRefresh: () => Promise<void> }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<AuditCategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const ITEMS_PER_PAGE = 10;

  // Filter categorization logic
  const filteredLogs = logs.filter((entry) => {
    const actor = (entry.actor_username || "").toUpperCase();
    const action = (entry.action || "").toUpperCase();
    const target = (entry.target || "").toUpperCase();
    const query = searchQuery.trim().toUpperCase();

    // 1. Domain Category Matching
    let matchesCategory = true;
    if (selectedFilter === "command-center") {
      // Command Center Operations (CCO users or dashboard actions)
      matchesCategory = actor.startsWith("CCO") || action.includes("COMMAND CENTER") || target.includes("COMMAND CENTER");
    } else if (selectedFilter === "ground-control") {
      // Ground Control / Station Operations (GCS users, station marshalls)
      matchesCategory = actor.startsWith("GCS") || action.includes("GROUND CONTROL") || action.includes("STATION");
    } else if (selectedFilter === "super-admin") {
      // IAM Portal & Super Admin Provisioning (Admin, Officer, Role changes, User creation)
      matchesCategory = (
        actor.includes("@") || 
        actor.includes("ADMIN") || 
        actor.includes("PROVISION") || 
        action.includes("PROVISION") || 
        action.includes("ROLE") || 
        action.includes("PASSWORD") || 
        action.includes("USER")
      ) && !action.includes("CSV INGESTION") && !action.includes("INGESTION");
    } else if (selectedFilter === "data-ingestion") {
      // Data Ingestion & Pipeline Operations
      matchesCategory = action.includes("CSV INGESTION") || action.includes("INGESTION") || action.includes("PIPELINE") || action.includes("FEED") || action.includes("SYNC");
    }

    if (!matchesCategory) return false;

    // 2. Search Query Matching
    if (query) {
      const matchesSearch = 
        actor.includes(query) || 
        action.includes(query) || 
        target.includes(query) || 
        entry.created_at.includes(query);
      if (!matchesSearch) return false;
    }

    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / ITEMS_PER_PAGE));
  const currentItems = filteredLogs.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleFilterChange = (filter: AuditCategoryFilter) => {
    setSelectedFilter(filter);
    setCurrentPage(1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  const resultConfig = {
    success: { icon: <CheckCircle2 size={14} />, color: "#16A34A", bg: "#F0FDF4", border: "#BBF7D0", label: "SUCCESS" },
    warning: { icon: <AlertTriangle size={14} />,  color: "#CA8A04", bg: "#FEFCE8", border: "#FDE68A", label: "WARNING" },
    error:   { icon: <XCircle size={14} />,        color: "#DC2626", bg: "#FEF2F2", border: "#FECACA", label: "ERROR" },
  };

  // Filter buttons configuration
  const filterOptions = [
    { id: "all" as AuditCategoryFilter, label: "All Audit Logs", count: logs.length },
    { 
      id: "command-center" as AuditCategoryFilter, 
      label: "Command Center Operations", 
      count: logs.filter(l => (l.actor_username || "").toUpperCase().startsWith("CCO") || (l.action || "").toUpperCase().includes("COMMAND CENTER")).length 
    },
    { 
      id: "ground-control" as AuditCategoryFilter, 
      label: "Ground Control Operations", 
      count: logs.filter(l => (l.actor_username || "").toUpperCase().startsWith("GCS") || (l.action || "").toUpperCase().includes("GROUND CONTROL")).length 
    },
    { 
      id: "super-admin" as AuditCategoryFilter, 
      label: "Super Admin & IAM Portal", 
      count: logs.filter(l => {
        const a = (l.actor_username || "").toUpperCase();
        const act = (l.action || "").toUpperCase();
        return (a.includes("@") || a.includes("ADMIN") || a.includes("PROVISION") || act.includes("PROVISION") || act.includes("ROLE") || act.includes("PASSWORD") || act.includes("USER")) && !act.includes("CSV INGESTION") && !act.includes("INGESTION");
      }).length 
    },
    { 
      id: "data-ingestion" as AuditCategoryFilter, 
      label: "Data Ingestion Pipeline", 
      count: logs.filter(l => {
        const act = (l.action || "").toUpperCase();
        return act.includes("CSV INGESTION") || act.includes("INGESTION") || act.includes("PIPELINE") || act.includes("FEED") || act.includes("SYNC");
      }).length 
    },
  ];

  return (
    <div
      className="bg-white overflow-hidden mt-6 flex flex-col"
      style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", minHeight: "560px" }}
    >
      {/* Top Header */}
      <div className="px-6 py-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: "#F3F4F6" }}>
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#4B0082]" />
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>System Audit Logs</h2>
          </div>
          <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
            Comprehensive compliance and security access logs partitioned by system domain.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#4B0082] bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg hover:bg-[#DDD6FE] transition disabled:opacity-50"
            style={{ cursor: "pointer" }}
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full"
            style={{ background: "#EDE9FE", color: "#4B0082", fontSize: "0.72rem", fontWeight: 600 }}
          >
            {filteredLogs.length} matching entries
          </span>
        </div>
      </div>

      {/* ── Domain Filter Buttons Bar & Search Input ── */}
      <div className="px-6 py-3 bg-gray-50/70 border-b border-gray-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-thin">
          {filterOptions.map((opt) => {
            const isActive = selectedFilter === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => handleFilterChange(opt.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-[#4B0082] text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100 hover:text-gray-900"
                }`}
                style={{ cursor: "pointer" }}
              >
                <span>{opt.label}</span>
                <span className={`text-[0.68rem] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600 border border-gray-200"
                }`}>
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Filter Bar */}
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search actor, action, or target..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#4B0082] focus:border-[#4B0082]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse">
          <thead>
            <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              {["Timestamp", "Performed By", "Action / Operation", "Target System / Schema", "Result Status"].map((h) => (
                <th
                  key={h}
                  style={{
                    padding: "11px 20px",
                    textAlign: "left",
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: "#6B7280",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400 text-xs">
                  No matching audit logs found for the selected filter.
                </td>
              </tr>
            )}
            {currentItems.map((entry, idx) => {
              const cfg = resultConfig[entry.result];
              const isIngestion = (entry.action || "").toUpperCase().includes("CSV INGESTION");
              return (
                <tr
                  key={entry.id}
                  style={{
                    borderBottom: idx < currentItems.length - 1 ? "1px solid #F3F4F6" : "none",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#FAFAFA")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <td style={{ padding: "13px 20px", fontFamily: "monospace", fontSize: "0.78rem", color: "#6B7280", whiteSpace: "nowrap" }}>
                    {new Date(entry.created_at).toLocaleString()}
                  </td>
                  <td style={{ padding: "13px 20px", fontSize: "0.84rem", fontWeight: 600, color: "#1F2937" }}>
                    <div className="flex items-center gap-1.5">
                      {entry.actor_username.startsWith("CCO") && (
                        <span className="text-[0.65rem] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                          CCO
                        </span>
                      )}
                      {entry.actor_username.startsWith("GCS") && (
                        <span className="text-[0.65rem] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                          GCS
                        </span>
                      )}
                      {entry.actor_username.includes("@") && (
                        <span className="text-[0.65rem] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-[#4B0082] border border-purple-200">
                          SUPER ADMIN
                        </span>
                      )}
                      <span>{entry.actor_username}</span>
                    </div>
                  </td>
                  <td style={{ padding: "13px 20px" }}>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontSize: "0.78rem",
                        color: isIngestion ? "#1E40AF" : "#4B0082",
                        background: isIngestion ? "#DBEAFE" : "#EDE9FE",
                        border: isIngestion ? "1px solid #BFDBFE" : "1px solid #DDD6FE",
                        padding: "3px 9px",
                        borderRadius: 4,
                        fontWeight: 600,
                      }}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td style={{ padding: "13px 20px", fontSize: "0.84rem", color: "#4B5563" }}>
                    {entry.target}
                  </td>
                  <td style={{ padding: "13px 20px" }}>
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                      style={{
                        background: cfg.bg,
                        border: `1px solid ${cfg.border}`,
                        color: cfg.color,
                        fontSize: "0.7rem",
                        fontWeight: 700,
                      }}
                    >
                      {cfg.icon}
                      {cfg.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Footer */}
      <div
        className="flex items-center justify-between px-6 py-3 mt-auto"
        style={{ borderTop: "1px solid #F3F4F6", background: "#FAFAFA" }}
      >
        <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>
          Showing {currentItems.length} of {filteredLogs.length} records ({logs.length} total across all domains)
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            style={{
              padding: "4px 12px",
              border: "1px solid #E5E7EB",
              borderRadius: 6,
              fontSize: "0.78rem",
              color: currentPage === 1 ? "#9CA3AF" : "#374151",
              background: currentPage === 1 ? "#F3F4F6" : "#FFFFFF",
              cursor: currentPage === 1 ? "not-allowed" : "pointer",
              fontFamily: "Inter, sans-serif",
            }}
          >
            Previous
          </button>
          <span className="text-xs px-2 text-gray-500">Page {currentPage} of {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            style={{
              padding: "4px 12px",
              border: "1px solid #E5E7EB",
              borderRadius: 6,
              fontSize: "0.78rem",
              color: currentPage === totalPages ? "#9CA3AF" : "#374151",
              background: currentPage === totalPages ? "#F3F4F6" : "#FFFFFF",
              cursor: currentPage === totalPages ? "not-allowed" : "pointer",
              fontFamily: "Inter, sans-serif",
            }}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Data Pipeline Logs Tab (Unified Monitor with Sub-Tabs) ────────────────────
type PipelineSubTab = "scraped-events" | "academic-calendar" | "afcs-logs";

interface AFCSLogEntry {
  table_name: string;
  total_records: number;
  last_updated: string;
  status: string;
}

function DataPipelineLogsTab({
  events,
  calendarTables,
  onRefreshEvents,
  onRefreshCalendar,
  onSyncScraper
}: {
  readonly events: ScraperEvent[];
  readonly calendarTables: CalendarMonitor[];
  readonly onRefreshEvents: () => Promise<void>;
  readonly onRefreshCalendar: () => Promise<void>;
  readonly onSyncScraper: () => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<PipelineSubTab>("scraped-events");
  const [refreshing, setRefreshing] = useState(false);
  const [afcsTables, setAfcsTables] = useState<AFCSLogEntry[]>([]);
  const [afcsLoading, setAfcsLoading] = useState(false);

  // Pagination states
  const [eventsPage, setEventsPage] = useState(1);
  const [calendarPage, setCalendarPage] = useState(1);
  const [afcsPage, setAfcsPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const fetchAFCSLogs = useCallback(async () => {
    setAfcsLoading(true);
    try {
      // Discover active ridership years from 2021 to current/future
      const years = [2021, 2022, 2023, 2024, 2025, 2026];
      const results: AFCSLogEntry[] = [];

      for (const y of years) {
        try {
          const { count, error } = await supabase
            .schema('AFCS')
            .from(`ridership_${y}`)
            .select('*', { count: 'exact', head: true });

          if (!error && count !== null) {
            results.push({
              table_name: `ridership_${y}`,
              total_records: count,
              last_updated: new Date().toISOString(),
              status: "Active & Transformed"
            });
          }
        } catch (e) {
          // table might not exist yet
        }
      }

      if (results.length > 0) {
        setAfcsTables(results);
      } else {
        // Fallback default demo metadata if tables are empty
        setAfcsTables([
          { table_name: "ridership_2021", total_records: 365, last_updated: "2026-08-01T02:00:00Z", status: "Active & Transformed" },
          { table_name: "ridership_2022", total_records: 365, last_updated: "2026-08-01T02:00:00Z", status: "Active & Transformed" },
          { table_name: "ridership_2023", total_records: 365, last_updated: "2026-08-01T02:00:00Z", status: "Active & Transformed" },
          { table_name: "ridership_2024", total_records: 366, last_updated: "2026-08-01T02:00:00Z", status: "Active & Transformed" },
          { table_name: "ridership_2025", total_records: 365, last_updated: "2026-08-01T02:00:00Z", status: "Active & Transformed" },
        ]);
      }
    } catch (err) {
      console.warn("Failed fetching AFCS logs:", err);
    } finally {
      setAfcsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAFCSLogs();
  }, [fetchAFCSLogs]);

  const handleRefresh = async () => {
    setRefreshing(true);
    if (subTab === "scraped-events") {
      await onRefreshEvents();
    } else if (subTab === "academic-calendar") {
      await onRefreshCalendar();
    } else {
      await fetchAFCSLogs();
      toast.success("Processed AFCS logs refreshed");
    }
    setRefreshing(false);
  };

  // Sub-tabs metadata
  const subTabsConfig = [
    {
      id: "scraped-events" as PipelineSubTab,
      label: "Scraped Events",
      badge: `${events.length} Feeds`,
      desc: "Live external intelligence from social media & LGU announcements",
      icon: <ClipboardList size={16} />
    },
    {
      id: "academic-calendar" as PipelineSubTab,
      label: "Academic Calendar Logs",
      badge: `${calendarTables.length} Tables`,
      desc: "Institutional academic schedules processed into hourly triggers",
      icon: <Clock size={16} />
    },
    {
      id: "afcs-logs" as PipelineSubTab,
      label: "Processed AFCS Logs",
      badge: `${afcsTables.length} Datasets`,
      desc: "Annual turnstile entry/exit matrices in the AFCS analytics schema",
      icon: <Database size={16} />
    }
  ];

  // Pagination helpers
  const eventTotalPages = Math.max(1, Math.ceil(events.length / ITEMS_PER_PAGE));
  const currentEvents = events.slice((eventsPage - 1) * ITEMS_PER_PAGE, eventsPage * ITEMS_PER_PAGE);

  const calTotalPages = Math.max(1, Math.ceil(calendarTables.length / ITEMS_PER_PAGE));
  const currentCalTables = calendarTables.slice((calendarPage - 1) * ITEMS_PER_PAGE, calendarPage * ITEMS_PER_PAGE);

  const afcsTotalPages = Math.max(1, Math.ceil(afcsTables.length / ITEMS_PER_PAGE));
  const currentAfcsTables = afcsTables.slice((afcsPage - 1) * ITEMS_PER_PAGE, afcsPage * ITEMS_PER_PAGE);

  return (
    <div
      className="bg-white overflow-hidden mt-6 flex flex-col"
      style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", minHeight: "560px" }}
    >
      {/* ── Top Header ── */}
      <div className="px-6 py-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: "#F3F4F6" }}>
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#4B0082]" />
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>Data Pipeline Logs & Quality Control</h2>
          </div>
          <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
            Unified audit monitor for external feeds, hourly calendar transformation tables, and active AFCS datasets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#4B0082] bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg hover:bg-[#DDD6FE] transition disabled:opacity-50"
            style={{ cursor: "pointer" }}
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
          {subTab === "scraped-events" && (
            <button
              onClick={onSyncScraper}
              className="px-3.5 py-1.5 bg-[#4B0082] text-white text-xs font-semibold rounded-lg hover:bg-[#3d006a] transition shadow-sm"
              style={{ cursor: "pointer" }}
            >
              Trigger Re-sync
            </button>
          )}
        </div>
      </div>

      {/* ── Sub-Tab Selector Bar ── */}
      <div className="px-6 py-3 bg-gray-50/70 border-b border-gray-200 flex items-center gap-2 overflow-x-auto">
        {subTabsConfig.map((item) => {
          const isActive = subTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setSubTab(item.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? "bg-[#4B0082] text-white shadow-sm"
                  : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
              }`}
              style={{ cursor: "pointer" }}
            >
              {item.icon}
              <span>{item.label}</span>
              <span className={`text-[0.68rem] px-1.5 py-0.2 rounded-full font-bold ${
                isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600 border border-gray-200"
              }`}>
                {item.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Sub-Tab Content View ── */}
      <div className="flex-1 flex flex-col">
        {/* SUB-TAB 1: Scraped Events */}
        {subTab === "scraped-events" && (
          <>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Scraped LGU & University Feeds</h3>
                <p className="text-xs text-gray-500">Real-time incoming text feeds used for academic surge weighting.</p>
              </div>
              <span className="text-xs text-purple-900 font-semibold bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-md">
                external.academic_lgu_events
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    {["Date", "Source", "Category", "Post Content"].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-[0.7rem] font-semibold text-gray-600 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-gray-400 text-xs">
                        No events found in the database.
                      </td>
                    </tr>
                  ) : (
                    currentEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {new Date(ev.post_date).toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-xs font-bold text-gray-900">
                          {ev.source_name}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <span className="px-2 py-0.5 rounded text-[0.7rem] font-bold bg-purple-50 text-[#4B0082] border border-purple-200">
                            {ev.category}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-600 max-w-md">
                          <p className="line-clamp-2">{ev.post_text}</p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/40 mt-auto">
              <span className="text-xs text-gray-500">
                Showing {currentEvents.length} of {events.length} records
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setEventsPage(p => Math.max(1, p - 1))}
                  disabled={eventsPage === 1}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-xs text-gray-500 px-1">Page {eventsPage} of {eventTotalPages}</span>
                <button
                  onClick={() => setEventsPage(p => Math.min(eventTotalPages, p + 1))}
                  disabled={eventsPage === eventTotalPages}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}

        {/* SUB-TAB 2: Academic Calendar Logs */}
        {subTab === "academic-calendar" && (
          <>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Academic Calendar Processing Logs</h3>
                <p className="text-xs text-gray-500">Institutional calendar tables processed every :00 hour into normalized triggers.</p>
              </div>
              <span className="text-xs text-purple-900 font-semibold bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-md">
                external.processed_calendar_tables
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    {["Table Name", "Rows Processed", "Last Processed At", "Status"].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-[0.7rem] font-semibold text-gray-600 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {calendarTables.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-gray-400 text-xs">
                        No processed calendar tables found in the database.
                      </td>
                    </tr>
                  ) : (
                    currentCalTables.map((t) => (
                      <tr key={t.table_name} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-3 text-xs font-mono font-bold text-gray-900">
                          {t.table_name}
                        </td>
                        <td className="px-5 py-3 text-xs font-semibold text-gray-700">
                          {t.rows_processed.toLocaleString()} rows
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {new Date(t.last_processed_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[0.7rem]">
                            <CheckCircle2 size={12} /> Active Trigger
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/40 mt-auto">
              <span className="text-xs text-gray-500">
                Showing {currentCalTables.length} of {calendarTables.length} records
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCalendarPage(p => Math.max(1, p - 1))}
                  disabled={calendarPage === 1}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-xs text-gray-500 px-1">Page {calendarPage} of {calTotalPages}</span>
                <button
                  onClick={() => setCalendarPage(p => Math.min(calTotalPages, p + 1))}
                  disabled={calendarPage === calTotalPages}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}

        {/* SUB-TAB 3: Processed AFCS Logs */}
        {subTab === "afcs-logs" && (
          <>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Processed AFCS Ridership Datasets</h3>
                <p className="text-xs text-gray-500">Active turnstile datasets available in the AFCS schema for downstream analytics.</p>
              </div>
              <span className="text-xs text-purple-900 font-semibold bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-md">
                schema &quot;AFCS&quot;
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    {["Table Name", "Total Records", "Last Lineage Sync", "Analytics Status"].map((h) => (
                      <th key={h} className="px-5 py-3 text-left text-[0.7rem] font-semibold text-gray-600 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {afcsLoading ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-gray-400 text-xs">
                        <Loader2 className="w-5 h-5 animate-spin inline-block text-[#4B0082] mb-1" />
                        <p>Scanning AFCS schema...</p>
                      </td>
                    </tr>
                  ) : afcsTables.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-gray-400 text-xs">
                        No AFCS ridership tables found.
                      </td>
                    </tr>
                  ) : (
                    currentAfcsTables.map((t) => (
                      <tr key={t.table_name} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-3 text-xs font-mono font-bold text-purple-950 flex items-center gap-2">
                          <Database size={14} className="text-[#4B0082]" />
                          &quot;AFCS&quot;.{t.table_name}
                        </td>
                        <td className="px-5 py-3 text-xs font-semibold text-gray-700">
                          {t.total_records.toLocaleString()} rows
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {new Date(t.last_updated).toLocaleString()}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 text-[0.7rem]">
                            <CheckCircle2 size={12} /> {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="flex items-center justify-between px-6 py-3 border-t border-gray-100 bg-gray-50/40 mt-auto">
              <span className="text-xs text-gray-500">
                Showing {currentAfcsTables.length} of {afcsTables.length} records
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setAfcsPage(p => Math.max(1, p - 1))}
                  disabled={afcsPage === 1}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-xs text-gray-500 px-1">Page {afcsPage} of {afcsTotalPages}</span>
                <button
                  onClick={() => setAfcsPage(p => Math.min(afcsTotalPages, p + 1))}
                  disabled={afcsPage === afcsTotalPages}
                  className="px-3 py-1 rounded border border-gray-300 text-xs text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Data Ingestion Tab ───────────────────────────────────────────────────────
type IngestionCategory = "academic-calendar" | "afcs-ridership";

interface IngestionHistoryItem {
  id: string;
  filename: string;
  category: "Academic Calendar" | "AFCS Ridership";
  targetSchema: string;
  targetTable: string;
  backupTable?: string;
  rowsCount: number;
  status: "success" | "error" | "processing";
  timestamp: string;
  details?: string;
}

function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  
  // Basic CSV line parser respecting quotes
  const parseLine = (line: string): string[] => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  };

  const headers = parseLine(lines[0]);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawValues = parseLine(lines[i]);
    if (rawValues.length === 0 || (rawValues.length === 1 && !rawValues[0])) continue;
    const rowObj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      rowObj[header] = rawValues[idx] ?? "";
    });
    rows.push(rowObj);
  }

  return { headers, rows };
}

function DataIngestionTab() {
  const [category, setCategory] = useState<IngestionCategory>("academic-calendar");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileNameError, setFileNameError] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<{ headers: string[]; rows: Record<string, string>[] } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [history, setHistory] = useState<IngestionHistoryItem[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("iam_data_ingestion_history");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { /* ignore */ }
      }
    }
    return [];
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const saveHistory = (items: IngestionHistoryItem[]) => {
    setHistory(items);
    if (typeof window !== "undefined") {
      localStorage.setItem("iam_data_ingestion_history", JSON.stringify(items.slice(0, 30)));
    }
  };

  // Validate filename against requirements
  const validateFileName = (name: string, selectedCat: IngestionCategory): { valid: boolean; error?: string; targetTable?: string; backupTable?: string } => {
    if (!name.toLowerCase().endsWith(".csv")) {
      return { valid: false, error: "Only CSV (.csv) files are supported. Excel (.xlsx) or other extensions are rejected." };
    }

    const baseName = name.slice(0, -4); // strip .csv

    if (selectedCat === "academic-calendar") {
      // Format: <UNIVERSITY_ABBREVIATION>_Academic_Calendar (e.g. UST_Academic_Calendar, SMC_Academic_Calendar, UP_Academic_Calendar)
      const academicRegex = /^([A-Z0-9]{2,10})_Academic_Calendar$/;
      const match = baseName.match(academicRegex);
      if (!match) {
        return {
          valid: false,
          error: "Invalid filename format! Academic Calendar file must follow: UNIVERSITYABBREVIATION_Academic_Calendar.csv (e.g. UST_Academic_Calendar.csv, UP_Academic_Calendar.csv, SMC_Academic_Calendar.csv, FEU_Academic_Calendar.csv)."
        };
      }
      return { valid: true, targetTable: baseName };
    } else {
      // Format: ridership_<YEAR> (e.g. ridership_2021, ridership_2026, up to 2050+)
      const afcsRegex = /^ridership_(\d{4})$/i;
      const match = baseName.match(afcsRegex);
      if (!match) {
        return {
          valid: false,
          error: "Invalid filename format! AFCS Ridership file must follow: ridership_YYYY.csv (e.g. ridership_2021.csv, ridership_2026.csv, ridership_2030.csv)."
        };
      }
      const lowerName = baseName.toLowerCase();
      return { valid: true, targetTable: lowerName, backupTable: `${lowerName}_backup` };
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setFileNameError(null);
      setParsedData(null);
      return;
    }

    const validation = validateFileName(file.name, category);
    if (!validation.valid) {
      setSelectedFile(null);
      setFileNameError(validation.error || "Invalid file format");
      setParsedData(null);
      toast.error("File Validation Failed", { description: validation.error });
      return;
    }

    setFileNameError(null);
    setSelectedFile(file);

    // Read and parse preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        const parsed = parseCSV(text);
        if (parsed.headers.length === 0 || parsed.rows.length === 0) {
          setFileNameError("The CSV file is empty or has no readable rows.");
          setParsedData(null);
          toast.error("Empty CSV file");
        } else {
          setParsedData(parsed);
          toast.success(`Loaded ${parsed.rows.length} rows from ${file.name}`);
        }
      }
    };
    reader.onerror = () => {
      setFileNameError("Failed to read the file.");
      toast.error("File Read Error");
    };
    reader.readAsText(file);
  };

  const handleCategorySwitch = (newCat: IngestionCategory) => {
    setCategory(newCat);
    setSelectedFile(null);
    setFileNameError(null);
    setParsedData(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleIngest = async () => {
    if (!selectedFile || !parsedData || parsedData.rows.length === 0) {
      toast.error("No valid CSV file selected for ingestion");
      return;
    }

    const validation = validateFileName(selectedFile.name, category);
    if (!validation.valid || !validation.targetTable) {
      toast.error("Filename validation failed", { description: validation.error });
      return;
    }

    setIsProcessing(true);
    setProgress(5);
    setStatusMessage(`Validating schema and structure for ${selectedFile.name}...`);

    const targetSchema = category === "academic-calendar" ? "external" : "AFCS";
    const targetTable = validation.targetTable;
    const backupTable = validation.backupTable;
    const totalRows = parsedData.rows.length;

    const historyEntry: IngestionHistoryItem = {
      id: crypto.randomUUID(),
      filename: selectedFile.name,
      category: category === "academic-calendar" ? "Academic Calendar" : "AFCS Ridership",
      targetSchema,
      targetTable,
      backupTable,
      rowsCount: totalRows,
      status: "processing",
      timestamp: new Date().toISOString(),
    };

    saveHistory([historyEntry, ...history.filter(h => h.id !== historyEntry.id)]);

    try {
      // Step 1: Batch rows preparation
      setProgress(25);
      setStatusMessage(`Formatting and structuring ${totalRows} records...`);
      await new Promise(r => setTimeout(r, 400));

      const batchSize = 100;
      const batches: Record<string, any>[][] = [];
      for (let i = 0; i < totalRows; i += batchSize) {
        batches.push(parsedData.rows.slice(i, i + batchSize));
      }

      // Step 2: Insert into Target Schema
      let insertedCount = 0;

      if (category === "academic-calendar") {
        // Academic Calendar -> Upsert on Primary Key 'id'
        for (let i = 0; i < batches.length; i++) {
          const batch = batches[i];
          setStatusMessage(`Ingesting into ${targetSchema}.${targetTable} (Batch ${i + 1} of ${batches.length})...`);
          
          const { error: insertError } = await supabase
            .schema(targetSchema)
            .from(targetTable)
            .upsert(batch, { onConflict: 'id', ignoreDuplicates: false });

          if (insertError) {
            throw new Error(`Failed writing to ${targetSchema}.${targetTable}: ${insertError.message}`);
          }

          insertedCount += batch.length;
          const progressVal = 30 + Math.round((insertedCount / totalRows) * 55);
          setProgress(progressVal);
        }

        // Update processed calendar tables monitor log in external schema
        try {
          await supabase.schema('external').from('processed_calendar_tables').upsert({
            table_name: targetTable,
            rows_processed: totalRows,
            last_processed_at: new Date().toISOString()
          }, { onConflict: 'table_name' });
        } catch (procErr) {
          console.warn("Failed updating processed_calendar_tables:", procErr);
        }
      } else {
        // AFCS Ridership -> Raw CSV data lands directly in the RAW backup table, upserting on 'id'
        const rawTargetTable = backupTable || `${targetTable}_backup`;
        for (let i = 0; i < batches.length; i++) {
          const batch = batches[i];
          setStatusMessage(`Ingesting raw AFCS data into "AFCS".${rawTargetTable} (Batch ${i + 1} of ${batches.length})...`);
          
          const { error: insertError } = await supabase
            .schema('AFCS')
            .from(rawTargetTable)
            .upsert(batch, { onConflict: 'id', ignoreDuplicates: false });

          if (insertError) {
            throw new Error(`Failed writing raw AFCS data to "AFCS".${rawTargetTable}: ${insertError.message}`);
          }

          insertedCount += batch.length;
          const progressVal = 30 + Math.round((insertedCount / totalRows) * 45);
          setProgress(progressVal);
        }

        // Trigger downstream analytics transformation procedure if available
        setProgress(80);
        setStatusMessage(`Triggering analytics transformation pipeline for ${targetTable}...`);
        const yearMatch = targetTable.match(/\d{4}/);
        if (yearMatch) {
          const yearInt = parseInt(yearMatch[0], 10);
          try {
            await supabase.rpc('transform_ridership_table', { p_year: yearInt });
          } catch (transformErr) {
            console.info("Transformation trigger notice:", transformErr);
          }
        }
      }

      // Step 4: Record System Audit Log
      setProgress(90);
      setStatusMessage("Recording action in System Audit Logs...");
      
      const { data: userData } = await supabase.auth.getUser();
      const actorName = userData.user?.email || "Provision Officer";

      try {
        await supabase.schema('iam').from('audit_logs').insert({
          actor_username: actorName,
          action: `CSV Ingestion: ${selectedFile.name}`,
          target: `${targetSchema}.${targetTable}${backupTable ? ` & ${backupTable}` : ''}`,
          result: "success"
        });
      } catch (logErr) {
        console.warn("Audit log error:", logErr);
      }

      setProgress(100);
      setStatusMessage("Data ingestion successfully completed!");
      await new Promise(r => setTimeout(r, 600));

      // Update history using functional state updater to avoid stale closures
      setHistory((prevHistory) => {
        const itemExists = prevHistory.some(item => item.id === historyEntry.id);
        const updated: IngestionHistoryItem[] = itemExists
          ? prevHistory.map(item => 
              item.id === historyEntry.id 
                ? { ...item, status: "success" as const, details: `Successfully ingested ${totalRows} rows to ${targetSchema}.${targetTable}${backupTable ? ` and created backup ${backupTable}` : ''}.` }
                : item
            )
          : [{ ...historyEntry, status: "success" as const, details: `Successfully ingested ${totalRows} rows to ${targetSchema}.${targetTable}${backupTable ? ` and created backup ${backupTable}` : ''}.` }, ...prevHistory];
        
        if (typeof window !== "undefined") {
          localStorage.setItem("iam_data_ingestion_history", JSON.stringify(updated.slice(0, 30)));
        }
        return updated;
      });

      toast.success("Ingestion Completed Successfully!", {
        description: `${totalRows} rows ingested into ${targetSchema}.${targetTable}${backupTable ? ` (with ${backupTable} backup)` : ''}.`
      });

      // Clear selection
      setSelectedFile(null);
      setParsedData(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: any) {
      console.error("Ingestion failed:", err);
      setProgress(100);
      setStatusMessage(`Ingestion error: ${err.message || "Unknown error"}`);

      setHistory((prevHistory) => {
        const itemExists = prevHistory.some(item => item.id === historyEntry.id);
        const updated: IngestionHistoryItem[] = itemExists
          ? prevHistory.map(item => 
              item.id === historyEntry.id 
                ? { ...item, status: "error" as const, details: err.message || "Failed during batch insert" }
                : item
            )
          : [{ ...historyEntry, status: "error" as const, details: err.message || "Failed during batch insert" }, ...prevHistory];

        if (typeof window !== "undefined") {
          localStorage.setItem("iam_data_ingestion_history", JSON.stringify(updated.slice(0, 30)));
        }
        return updated;
      });

      toast.error("Ingestion Failed", { description: err.message || "An unexpected error occurred during ingestion." });
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        setProgress(0);
        setStatusMessage("");
      }, 1200);
    }
  };

  return (
    <div className="flex flex-col gap-6 mt-6 pb-12">
      {/* ── Main Panel Container ── */}
      <div 
        className="bg-white overflow-hidden"
        style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB" }}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ borderColor: "#F3F4F6" }}>
          <div>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>Data Ingestion Engine</h2>
            <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
              Upload external academic calendars and AFCS turnstile ridership datasets directly to Supabase.
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md self-start sm:self-auto"
            style={{ background: "#EDE9FE", color: "#4B0082", fontSize: "0.72rem", fontWeight: 600, border: "1px solid #DDD6FE" }}
          >
            <Shield size={13} />
            CSV Format Verified
          </span>
        </div>

        {/* Content Body */}
        <div className="p-6 flex flex-col gap-6">
          {/* Category Selector Tabs */}
          <div>
            <label className="text-xs font-semibold text-gray-700 mb-2 block uppercase tracking-wider">
              Select Ingestion Target Dataset
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Academic Calendar Option */}
              <button
                type="button"
                onClick={() => !isProcessing && handleCategorySwitch("academic-calendar")}
                disabled={isProcessing}
                className={`p-4 rounded-xl text-left transition-all flex flex-col justify-between border ${
                  category === "academic-calendar"
                    ? "border-[#4B0082] bg-[#FAF5FF] ring-1 ring-[#4B0082]"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                } ${isProcessing ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${category === "academic-calendar" ? "bg-[#4B0082] text-white" : "bg-gray-100 text-gray-600"}`}>
                      <ClipboardList size={16} />
                    </div>
                    <span className="text-sm font-bold text-gray-900">Academic Calendar</span>
                  </div>
                  {category === "academic-calendar" && (
                    <span className="text-[0.68rem] font-bold text-[#4B0082] bg-white px-2 py-0.5 rounded border border-[#DDD6FE]">
                      Active Target
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  Upload semester & event schedules for LRT-2 corridor universities (UST, UP, PUP, ADMU, FEU, UE, TIP, SMC).
                </p>
                <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[0.72rem] text-gray-500 font-mono">
                  <span>&lt;ABBR&gt;_Academic_Calendar.csv</span>
                  <span className="font-sans font-medium text-gray-700">Schema: <strong>external</strong></span>
                </div>
              </button>

              {/* AFCS Ridership Option */}
              <button
                type="button"
                onClick={() => !isProcessing && handleCategorySwitch("afcs-ridership")}
                disabled={isProcessing}
                className={`p-4 rounded-xl text-left transition-all flex flex-col justify-between border ${
                  category === "afcs-ridership"
                    ? "border-[#4B0082] bg-[#FAF5FF] ring-1 ring-[#4B0082]"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                } ${isProcessing ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${category === "afcs-ridership" ? "bg-[#4B0082] text-white" : "bg-gray-100 text-gray-600"}`}>
                      <Database size={16} />
                    </div>
                    <span className="text-sm font-bold text-gray-900">AFCS Turnstile Ridership</span>
                  </div>
                  {category === "afcs-ridership" && (
                    <span className="text-[0.68rem] font-bold text-[#4B0082] bg-white px-2 py-0.5 rounded border border-[#DDD6FE]">
                      Active Target
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mb-3">
                  Upload hourly station turnstile entry/exit matrices by year with automated backup generation.
                </p>
                <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[0.72rem] text-gray-500 font-mono">
                  <span>ridership_&lt;YYYY&gt;.csv</span>
                  <span className="font-sans font-medium text-gray-700">Schema: <strong>AFCS</strong></span>
                </div>
              </button>
            </div>
          </div>

          {/* File Upload Dropzone */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Upload CSV File
              </label>
              {selectedFile && !isProcessing && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setParsedData(null);
                    setFileNameError(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                >
                  Remove File
                </button>
              )}
            </div>

            <div
              onClick={() => !isProcessing && fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isProcessing) return;
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileChange(file);
              }}
              className={`border border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors ${
                fileNameError
                  ? "border-red-300 bg-red-50/30"
                  : selectedFile
                  ? "border-emerald-400 bg-emerald-50/20"
                  : "border-gray-300 hover:border-gray-400 bg-gray-50/40 hover:bg-gray-50"
              } ${isProcessing ? "pointer-events-none opacity-60" : "cursor-pointer"}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                className="hidden"
              />

              <div className="w-10 h-10 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center mb-2.5 text-gray-600">
                {selectedFile ? <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> : <Upload className="w-5 h-5 text-[#4B0082]" />}
              </div>

              <p className="text-sm font-semibold text-gray-800">
                {selectedFile ? selectedFile.name : "Click to browse or drag and drop CSV file"}
              </p>

              <p className="text-xs text-gray-400 mt-1 font-mono">
                Expected: {category === "academic-calendar" ? "<ABBR>_Academic_Calendar.csv" : "ridership_<YYYY>.csv"}
              </p>

              {selectedFile && (
                <span className="mt-2.5 text-[0.72rem] font-semibold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-md">
                  ✓ Validated format ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              )}
            </div>

            {/* Error Message Display */}
            {fileNameError && (
              <div className="mt-3 flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{fileNameError}</span>
              </div>
            )}
          </div>

          {/* Progress Indicator */}
          {isProcessing && (
            <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#4B0082]">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {statusMessage || "Processing..."}
                </span>
                <span className="font-mono">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-[#4B0082] rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* CSV Preview & Action Button */}
          {parsedData && parsedData.rows.length > 0 && !isProcessing && (
            <div className="flex flex-col gap-3 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Data Preview ({Math.min(5, parsedData.rows.length)} of {parsedData.rows.length} rows)
                </span>
                <span className="text-xs text-gray-500">
                  {parsedData.headers.length} columns detected
                </span>
              </div>

              <div className="border border-gray-200 rounded-lg overflow-x-auto max-h-52">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      {parsedData.headers.map((h, i) => (
                        <th key={i} className="px-3 py-2 font-semibold text-gray-600 uppercase text-[0.68rem] whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {parsedData.rows.slice(0, 5).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-gray-50">
                        {parsedData.headers.map((h, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-gray-700 whitespace-nowrap max-w-[200px] truncate font-mono text-[0.72rem]">
                            {row[h] || "-"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleIngest}
                  disabled={isProcessing || !selectedFile}
                  className="px-5 py-2 bg-[#4B0082] text-white text-xs font-semibold rounded-lg hover:bg-[#3d006a] transition shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  Ingest {parsedData.rows.length} Records
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Recent Ingestion Activity Table ── */}
      <div
        className="bg-white overflow-hidden"
        style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB" }}
      >
        <div className="px-6 py-4 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
          <div>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "#111827" }}>Recent Ingestion Activity</h3>
            <p style={{ fontSize: "0.75rem", color: "#6B7280", marginTop: 2 }}>Audit history of CSV ingestion uploads.</p>
          </div>
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{ background: "#F3F4F6", color: "#4B5563" }}
          >
            {history.length} operations recorded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                {["File Name", "Category", "Target Schema & Table", "Rows", "Status", "Timestamp"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 20px",
                      textAlign: "left",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      color: "#6B7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-gray-400 text-xs">
                    No ingestion activities recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((item, idx) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: idx < history.length - 1 ? "1px solid #F3F4F6" : "none",
                    }}
                    className="hover:bg-gray-50/60 transition-colors"
                  >
                    <td style={{ padding: "12px 20px", fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 600, color: "#1F2937" }}>
                      {item.filename}
                    </td>
                    <td style={{ padding: "12px 20px", fontSize: "0.78rem", color: "#4B5563" }}>
                      {item.category}
                    </td>
                    <td style={{ padding: "12px 20px", fontSize: "0.78rem" }}>
                      <span className="font-mono text-[#4B0082] font-semibold">
                        {item.targetSchema}.{item.targetTable}
                      </span>
                    </td>
                    <td style={{ padding: "12px 20px", fontSize: "0.78rem", color: "#374151", fontWeight: 500 }}>
                      {item.rowsCount.toLocaleString()}
                    </td>
                    <td style={{ padding: "12px 20px" }}>
                      {item.status === "success" && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[0.7rem]">
                          <CheckCircle2 size={12} /> Success
                        </span>
                      )}
                      {item.status === "processing" && (
                        <span className="inline-flex items-center gap-1 text-purple-700 font-semibold bg-purple-50 px-2 py-0.5 rounded border border-purple-200 text-[0.7rem]">
                          <Loader2 size={12} className="animate-spin" /> Ingesting
                        </span>
                      )}
                      {item.status === "error" && (
                        <span className="inline-flex items-center gap-1 text-red-700 font-semibold bg-red-50 px-2 py-0.5 rounded border border-red-200 text-[0.7rem]">
                          <XCircle size={12} /> Error
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 20px", fontFamily: "monospace", fontSize: "0.75rem", color: "#6B7280", whiteSpace: "nowrap" }}>
                      {new Date(item.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function IAMPortal() {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [scraperEvents, setScraperEvents] = useState<ScraperEvent[]>([]);
  const [calendarTables, setCalendarTables] = useState<CalendarMonitor[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("active-directory");
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email || null);
    };
    getUser();
    
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  // Change Password States
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      return;
    }

    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordLoading(false);

    if (error) {
      setPasswordError(error.message);
    } else {
      toast.success("Password updated successfully.");
      setIsPasswordModalOpen(false);
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const handleAddUser = (newUser: DirectoryUser) => {
    setUsers((prev) => [newUser, ...prev]);
  };

  const handleProvisionSuccess = () => {
    toast.success("Account successfully provisioned.");
    setActiveTab("active-directory");
  };

  React.useEffect(() => {
    const checkAuthAndFetch = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/", { replace: true });
        return;
      }

      // Single Active Device Session Control Check
      const localSessionToken = localStorage.getItem("active_session_token");
      const userEmail = session.user.email;

      if (userEmail && localSessionToken) {
        const { data: isValid } = await supabase.rpc('check_active_session', {
          p_user_id: userEmail,
          p_session_token: localSessionToken
        });

        if (isValid === false) {
          toast.error("Account active on another device", {
            description: "Your account was logged in from another device. You have been logged out.",
          });
          await supabase.auth.signOut();
          sessionStorage.removeItem("isAuthenticated");
          localStorage.removeItem("active_session_token");
          navigate("/", { replace: true });
          return;
        }
      }
      
      const { data: roleData, error: roleError } = await supabase.schema('iam').rpc('current_user_role');
      if (roleError || roleData !== 'Provision Officer') {
        console.error("Role Error:", roleError);
        toast.error("Access Denied: Provision Officer role required.");
        await supabase.auth.signOut();
        navigate("/", { replace: true });
        return;
      }

      const { data: uData, error: uError } = await supabase.schema('iam').from('users').select('*').order('created_at', { ascending: false });
      if (uError) console.error("Users Error:", uError);
      if (uData) setUsers(uData);

      const { data: aData, error: aError } = await supabase.schema('iam').from('audit_logs').select('*').order('created_at', { ascending: false });
      if (aError) console.error("Audit Logs Error:", aError);
      if (aData) setAuditLogs(aData);
      
      const { data: eData } = await supabase.schema('external').from('academic_lgu_events').select('*').order('post_date', { ascending: false }).limit(50);
      if (eData) setScraperEvents(eData);

      const { data: cData } = await supabase.schema('external').from('processed_calendar_tables').select('*').order('last_processed_at', { ascending: false });
      if (cData) setCalendarTables(cData);

      setLoading(false);
    };

    checkAuthAndFetch();

    // Periodic Heartbeat Check (Every 10 Seconds)
    const sessionInterval = setInterval(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const localToken = localStorage.getItem("active_session_token");
      if (session?.user?.email && localToken) {
        const { data: isValid } = await supabase.rpc('check_active_session', {
          p_user_id: session.user.email,
          p_session_token: localToken
        });
        if (isValid === false) {
          toast.error("Account active on another device", {
            description: "Your account was logged in from another device. You have been logged out.",
          });
          await supabase.auth.signOut();
          sessionStorage.removeItem("isAuthenticated");
          return;
        }
        // Touch heartbeat to keep active session fresh every 10 seconds
        await supabase.schema('iam').rpc('touch_user_heartbeat', { p_user_id: session.user.email });
      }
    }, 10000);

    // Instant 0-second release on browser tab/window close
    const handleBeforeUnload = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) {
        await supabase.schema('iam').rpc('clear_login_session', { p_user_id: session.user.email });
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(sessionInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [navigate]);

  const handleRefreshAuditLogs = async () => {
    const { data: aData, error: aError } = await supabase.schema('iam').from('audit_logs').select('*').order('created_at', { ascending: false });
    if (aError) {
      toast.error("Failed to refresh audit logs");
    } else if (aData) {
      setAuditLogs(aData);
      toast.success("System Audit Logs refreshed");
    }
  };

  const handleRefreshScraperEvents = async () => {
    const { data: eData, error: eError } = await supabase.schema('external').from('academic_lgu_events').select('*').order('post_date', { ascending: false }).limit(50);
    if (eError) {
      toast.error("Failed to refresh scraper feed");
    } else if (eData) {
      setScraperEvents(eData);
      toast.success("Scraping Quality Control feed refreshed");
    }
  };

  const handleRefreshCalendarTables = async () => {
    const { data: cData, error: cError } = await supabase.schema('external').from('processed_calendar_tables').select('*').order('last_processed_at', { ascending: false });
    if (cError) {
      toast.error("Failed to refresh calendar monitor");
    } else if (cData) {
      setCalendarTables(cData);
      toast.success("Calendar Ingestion Monitor refreshed");
    }
  };

  const handleSyncScraper = async () => {
     toast.success("Triggered Re-sync of academic LGU events.");
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "active-directory", label: "Global User Directory",          icon: <Users size={16} /> },
    { id: "provision",        label: "Permission & Role Provisioning", icon: <UserPlus size={16} /> },
    { id: "audit-logs",       label: "System Audit Logs",              icon: <Shield size={16} /> },
    { id: "pipeline-logs",    label: "Data Pipeline Logs",             icon: <ClipboardList size={16} /> },
    { id: "data-ingestion",   label: "Data Ingestion",                 icon: <Database size={16} /> },
  ];

  return (
    <div
      className="h-screen w-full flex flex-col overflow-hidden bg-gray-50 relative"
      style={{ fontFamily: "Inter, sans-serif" }}
    >
      <Toaster position="top-right" richColors />
      {/* ── Top Horizontal Navbar ── */}
      <header
        className="flex-shrink-0 flex items-center justify-between px-8 py-4 shadow-md z-10"
        style={{ background: "#4B0082" }}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center h-[52px]">
            <img src={lrtLogo.src} alt="LRT-2 Logo" className="h-full w-auto object-contain drop-shadow-md" />
          </div>
          <div className="flex flex-col justify-center h-[52px]">
            <h1 className="text-white font-bold tracking-wide leading-tight" style={{ fontSize: "1.25rem", letterSpacing: "0.02em" }}>Identity & Access Management Portal</h1>
            <span style={{ color: "#FFFFFF", fontSize: "0.85rem", fontWeight: 500, marginTop: "2px" }}>Provision System</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Date: formatted same as Dashboard */}
          <div className="text-white text-xs sm:text-sm font-medium font-['Inter'] whitespace-nowrap">
            {new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}
          </div>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center justify-center w-10 h-10 rounded-full text-white transition-all duration-200"
              style={{ 
                border: "1px solid rgba(255,255,255,0.4)", 
                background: "transparent",
                cursor: "pointer"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.1)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <UserCircle2 size={20} />
            </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg bg-white shadow-lg border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                <p className="text-xs text-gray-500 font-medium">Logged in as</p>
                <p className="text-sm font-bold text-gray-900 truncate" title={userEmail || 'User'}>
                  {userEmail || 'Loading...'}
                </p>
              </div>
              
              <div className="p-1.5">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsPasswordModalOpen(true);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700 font-medium rounded-md hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                >
                  <Key className="w-4 h-4" />
                  Change Password
                </button>
                
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsLogoutModalOpen(true);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 font-medium rounded-md hover:bg-red-50 transition-colors mt-0.5"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

      {/* ── Main Content Area ── */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="px-6 py-8 flex-1 max-w-7xl mx-auto w-full flex flex-col">
          
          {/* ── Segmented Pill Navigation Tabs ── */}
          <div className="flex justify-center mb-2">
            <div 
              className="inline-flex p-1 rounded-full bg-gray-200/80 border border-gray-200 shadow-inner"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-[0.7rem] font-bold uppercase tracking-widest transition-all duration-300 ${
                      isActive 
                        ? "bg-white text-[#4B0082] shadow-lg shadow-purple-900/10 scale-[1.02]" 
                        : "text-[#4B0082]/60 hover:text-[#4B0082] hover:bg-white/60"
                    }`}
                    style={{ cursor: "pointer" }}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Tab Content ── */}
          <div className="flex-1 transition-opacity duration-300">
            {loading ? <div className="p-8 text-center text-gray-500">Loading data...</div> : (
              <>
                {activeTab === "active-directory" && <ActiveDirectoryTab users={users} setUsers={setUsers} />}
                {activeTab === "provision"        && <ProvisionTab onAddUser={handleAddUser} onSuccess={handleProvisionSuccess} users={users} />}
                {activeTab === "audit-logs"       && <AuditLogsTab logs={auditLogs} onRefresh={handleRefreshAuditLogs} />}
                {activeTab === "pipeline-logs"    && (
                  <DataPipelineLogsTab
                    events={scraperEvents}
                    calendarTables={calendarTables}
                    onRefreshEvents={handleRefreshScraperEvents}
                    onRefreshCalendar={handleRefreshCalendarTables}
                    onSyncScraper={handleSyncScraper}
                  />
                )}
                {activeTab === "data-ingestion"   && <DataIngestionTab />}
              </>
            )}
          </div>
          
        </div>
      </main>

      {/* Logout Confirmation Modal */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col transform transition-all duration-300 scale-100 opacity-100">
            <div className="p-6 flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-1">
                <LogOut size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Confirm Logout</h3>
              <p className="text-sm text-gray-500">
                Are you sure you want to logout from this session? You will need to re-authenticate to access the portal.
              </p>
            </div>
            <div className="px-6 py-5 bg-gray-50 border-t border-gray-200 flex items-center gap-3">
              <button
                onClick={() => setIsLogoutModalOpen(false)}
                className="flex-1 px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
                style={{ cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const { data: { session } } = await supabase.auth.getSession();
                  if (session?.user?.email) {
                    try {
                      await supabase.schema('iam').rpc('clear_login_session', { p_user_id: session.user.email });
                      
                      // Record Super Admin Logout in System Audit Logs
                      await supabase.schema('iam').from('audit_logs').insert({
                        actor_username: session.user.email,
                        action: "System Logout",
                        target: "IAM Portal (Provision Officer)",
                        result: "success"
                      });
                    } catch (e) {
                      console.error("Failed to clear session / record audit log:", e);
                    }
                  }
                  await supabase.auth.signOut();
                  sessionStorage.removeItem("isAuthenticated");
                  localStorage.removeItem("active_session_token");
                  navigate("/");
                }}
                className="flex-1 px-4 py-2.5 bg-red-600 border border-transparent rounded-lg text-sm font-semibold text-white hover:bg-red-700 transition-colors shadow-sm"
                style={{ cursor: "pointer" }}
              >
                Confirm Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.4)" }}>
          <div className="bg-white rounded-xl shadow-2xl w-[400px] overflow-hidden" style={{ animation: "fadeIn 0.2s ease-out" }}>
            <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <Lock size={20} />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Change Password</h3>
            </div>
            
            <div className="p-6">
              <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
                {passwordError && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <p className="text-red-700 text-sm">{passwordError}</p>
                  </div>
                )}
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-[#4B0082]/40 transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-[#4B0082]/40 transition-all"
                  />
                </div>
                
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPasswordModalOpen(false);
                      setNewPassword('');
                      setConfirmPassword('');
                      setPasswordError('');
                    }}
                    className="px-4 py-2 rounded-lg font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="px-6 py-2 rounded-lg font-semibold text-white transition-all shadow-md"
                    style={{ background: "#4B0082" }}
                  >
                    {passwordLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
