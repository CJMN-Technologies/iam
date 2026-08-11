import React, { useState, useEffect, useRef } from "react";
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
  ImagePlus
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast, Toaster } from "sonner";
import { supabase } from "../../../backend/supabase";
import lrtLogo from "../../imports/image-removebg-preview_(1).png";

// ─── Types ───────────────────────────────────────────────────────────────────
type Tab = "active-directory" | "provision" | "audit-logs" | "scraper-feed" | "calendar-monitor";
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
function ProvisionTab({ onAddUser, onSuccess, usersLength }: { readonly onAddUser: (u: DirectoryUser) => void, readonly onSuccess: () => void, readonly usersLength: number }) {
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
    return `${rolePrefix}${String(usersLength + 10).padStart(4, '0')}`;
  }, [rolePrefix, usersLength]);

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

    // 1. Validate Email Domain
    try {
      const validateRes = await fetch('/api/validate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email })
      });
      const validateData = await validateRes.json();
      
      if (!validateData.valid) {
        toast.error(`Cannot provision account: ${validateData.message}`);
        return;
      }
    } catch (err) {
      toast.error('Failed to validate email address. Please try again.');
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
      const emailRes = await fetch('/api/send-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: autoPassword,
          firstName: form.first_name,
          lastName: form.last_name,
          role: form.role,
          username: autoUsername,
        })
      });

      if (!emailRes.ok) {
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
function AuditLogsTab({ logs, onRefresh }: { logs: AuditEntry[]; onRefresh: () => Promise<void> }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(logs.length / ITEMS_PER_PAGE));
  const currentItems = logs.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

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

  return (
    <div
      className="bg-white overflow-hidden mt-6"
      style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB" }}
    >
      <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
        <div>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>System Audit Logs</h2>
          <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>
            Full chronological record of all IAM provisioning actions.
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
            {logs.length} entries
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              {["Timestamp", "Performed By", "Action", "Target", "Result"].map((h) => (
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
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400 text-sm">
                  No audit logs found in the database.
                </td>
              </tr>
            )}
            {currentItems.map((entry, idx) => {
              const cfg = resultConfig[entry.result];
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
                    {entry.actor_username}
                  </td>
                  <td style={{ padding: "13px 20px" }}>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontSize: "0.78rem",
                        color: "#4B0082",
                        background: "#EDE9FE",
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
          Showing {currentItems.length} of {logs.length} records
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

// ─── Scraper Feed Tab ────────────────────────────────────────────────────────
function ScraperFeedTab({ events, onSync, onRefresh }: { events: ScraperEvent[]; onSync: () => void; onRefresh: () => Promise<void> }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(events.length / ITEMS_PER_PAGE));
  const currentItems = events.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  return (
    <div className="bg-white overflow-hidden mt-6 flex flex-col" style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", minHeight: "500px" }}>
      <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
        <div>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>Scraping Quality Control</h2>
          <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>Monitor incoming social media and LGU feeds in real time.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4B0082] bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg hover:bg-[#DDD6FE] transition disabled:opacity-50"
            style={{ cursor: "pointer" }}
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh Feed
          </button>
          <button onClick={onSync} className="px-4 py-2 bg-[#4B0082] text-white text-xs font-semibold rounded-lg hover:bg-[#3d006a] transition shadow-sm" style={{ cursor: "pointer" }}>
            Trigger Re-sync
          </button>
        </div>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse">
          <thead>
            <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              {["Date", "Source", "Category", "Post Content"].map((h) => (
                <th key={h} style={{ padding: "11px 20px", textAlign: "left", fontSize: "0.72rem", fontWeight: 600, color: "#6B7280", textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-12 text-gray-400 text-sm">
                  No events found in the database.
                </td>
              </tr>
            )}
            {currentItems.map((ev, idx) => (
              <tr key={ev.id} style={{ borderBottom: idx < currentItems.length - 1 ? "1px solid #F3F4F6" : "none" }}>
                <td style={{ padding: "13px 20px", fontSize: "0.78rem", color: "#6B7280", whiteSpace: "nowrap" }}>{new Date(ev.post_date).toLocaleString()}</td>
                <td style={{ padding: "13px 20px", fontSize: "0.84rem", fontWeight: 600, color: "#1F2937" }}>{ev.source_name}</td>
                <td style={{ padding: "13px 20px", fontSize: "0.78rem", color: "#4B0082" }}>{ev.category}</td>
                <td style={{ padding: "13px 20px", fontSize: "0.84rem", color: "#4B5563" }}>{ev.post_text.substring(0, 100)}...</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Footer */}
      <div
        className="flex items-center justify-between px-6 py-3 mt-auto"
        style={{ borderTop: "1px solid #F3F4F6", background: "#FAFAFA" }}
      >
        <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>
          Showing {currentItems.length} of {events.length} records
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

// ─── Calendar Monitor Tab ─────────────────────────────────────────────────────
function CalendarMonitorTab({ tables, onRefresh }: { tables: CalendarMonitor[]; onRefresh: () => Promise<void> }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(tables.length / ITEMS_PER_PAGE));
  const currentItems = tables.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  return (
    <div className="bg-white overflow-hidden mt-6 flex flex-col" style={{ borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.05)", border: "1px solid #E5E7EB", minHeight: "500px" }}>
      <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "#F3F4F6" }}>
        <div>
          <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827" }}>Calendar Ingestion Monitor</h2>
          <p style={{ fontSize: "0.78rem", color: "#6B7280", marginTop: 2 }}>Monitor academic calendar scraping jobs.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#4B0082] bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg hover:bg-[#DDD6FE] transition disabled:opacity-50"
          style={{ cursor: "pointer" }}
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse">
          <thead>
            <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              {["Table Name", "Rows Processed", "Last Processed At"].map((h) => (
                <th key={h} style={{ padding: "11px 20px", textAlign: "left", fontSize: "0.72rem", fontWeight: 600, color: "#6B7280", textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tables.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center py-12 text-gray-400 text-sm">
                  No processed tables found in the database.
                </td>
              </tr>
            )}
            {currentItems.map((t, idx) => (
              <tr key={t.table_name} style={{ borderBottom: idx < currentItems.length - 1 ? "1px solid #F3F4F6" : "none" }}>
                <td style={{ padding: "13px 20px", fontSize: "0.84rem", fontWeight: 600, color: "#1F2937" }}>{t.table_name}</td>
                <td style={{ padding: "13px 20px", fontSize: "0.84rem", color: "#4B5563" }}>{t.rows_processed}</td>
                <td style={{ padding: "13px 20px", fontSize: "0.78rem", color: "#6B7280" }}>{new Date(t.last_processed_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Footer */}
      <div
        className="flex items-center justify-between px-6 py-3 mt-auto"
        style={{ borderTop: "1px solid #F3F4F6", background: "#FAFAFA" }}
      >
        <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>
          Showing {currentItems.length} of {tables.length} records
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
    { id: "scraper-feed",     label: "Scraping Quality Control",       icon: <ClipboardList size={16} /> },
    { id: "calendar-monitor", label: "Calendar Ingestion",             icon: <ClipboardList size={16} /> },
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
                {activeTab === "provision"        && <ProvisionTab onAddUser={handleAddUser} onSuccess={handleProvisionSuccess} usersLength={users.length} />}
                {activeTab === "audit-logs"       && <AuditLogsTab logs={auditLogs} onRefresh={handleRefreshAuditLogs} />}
                {activeTab === "scraper-feed"     && <ScraperFeedTab events={scraperEvents} onSync={handleSyncScraper} onRefresh={handleRefreshScraperEvents} />}
                {activeTab === "calendar-monitor" && <CalendarMonitorTab tables={calendarTables} onRefresh={handleRefreshCalendarTables} />}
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
                    } catch (e) {
                      console.error("Failed to clear session:", e);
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
