import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  ChevronDown,
  User,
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
  Loader2,
  Copy,
  Download,
  Table,
  Code2,
  Info,
  X,
  ExternalLink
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

interface ConsolidatedEvent {
  id: string;
  station?: string;
  event_date?: string;
  source_name: string;
  event_name?: string;
  event_category?: string;
  friction_weight_ref?: number;
  description?: string;
  source_url?: string;
  post_text?: string;
  category?: string;
  post_date?: string;
}

type ScraperEvent = ConsolidatedEvent;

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





const ROLES = ["All Roles", "Superadmin", "Command Center Officer", "Ground Control Staff"];

// ─── Toggle Switch ────────────────────────────────────────────────────────────
function ToggleSwitch({ active, onToggle, disabled }: { readonly active: boolean; readonly onToggle: () => void; readonly disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onToggle}
      disabled={disabled}
      title={disabled ? "Superadmin status cannot be toggled off" : undefined}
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
      (roleFilter === "Superadmin" && (u.role === "Superadmin" || u.role === "Super Administrator" || u.role === "SUPER ADMIN")) ||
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
                      const isSuper = user.role === "Superadmin" || user.role === "Super Administrator" || user.role === "SUPER ADMIN";
                      const isPoAdmin = user.role === "PO-ADMIN" || user.role === "Provision Officer";
                      const displayRole = (isSuper || isPoAdmin) ? "SUPER ADMIN" : user.role;
                      const roleBg = (isSuper || isPoAdmin) ? "#FEF3C7" : user.role === "Command Center Officer" ? "#EDE9FE" : "#E0F2FE";
                      const roleColor = (isSuper || isPoAdmin) ? "#B45309" : user.role === "Command Center Officer" ? "#4B0082" : "#0284C7";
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
                          {isSuper || isPoAdmin || user.role === "Command Center Officer" ? <Shield size={11} /> : <HardHat size={11} />}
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
                        disabled={user.role === "PO-ADMIN" || user.role === "Provision Officer" || user.role === "Superadmin" || user.role === "Super Administrator" || user.role === "SUPER ADMIN"}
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
                  <User size={32} className="transition-opacity duration-200 group-hover:opacity-20" />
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
      
      // Strict file validation: only image types (jpg, jpeg, png, webp)
      const validMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
      const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
      const validExtensions = ["jpg", "jpeg", "png", "webp"];

      // Check both MIME type and file extension to block docs, pptx, xlsx, etc.
      if (!validMimeTypes.includes(file.type) || !validExtensions.includes(fileExt)) {
        toast.error("Invalid file format. Please upload an image file (PNG, JPG, or WEBP).");
        e.target.value = "";
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image file exceeds the 5MB size limit. Please upload an image under 5MB.");
        e.target.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        handleChange("imagePreview", reader.result as string);
        toast.success("Personnel 2x2 image attached successfully!");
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
  } else if (form.role === "Superadmin" || form.role === "Super Administrator") {
    rolePrefix = "SA";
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
    if (form.role === "Provision Officer") prefix = "PO";
    if (form.role === "Command Center Officer") prefix = "CCO";
    if (form.role === "Ground Control Staff") prefix = "GCS";
    if (form.role === "Superadmin" || form.role === "Super Administrator") prefix = "SA";
    
    if (!form.first_name.trim() && !form.last_name.trim() && !form.email.trim()) {
      return `${prefix}-XXXXXX`;
    }
    
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}#${randomSuffix}aA1!`;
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
              <option value="Superadmin">Superadmin</option>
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

        {/* Row 5: 2x2 Personnel Photo Preview */}
        <div className="col-span-1">
          <div style={labelStyle}>Personnel 2x2 ID Photo (Optional)</div>
          
          <input 
            id="personnelPhotoInput"
            type="file" 
            accept="image/png, image/jpeg, image/jpg, image/webp" 
            className="hidden" 
            onChange={handleImageChange}
          />

          {form.imagePreview ? (
            <div
              className="w-full flex items-center justify-between px-3 rounded-lg border transition-all shadow-xs"
              style={{
                height: "56px",
                borderColor: "#C084FC",
                background: "#FAF5FF",
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* 2x2 Square Photo Thumbnail */}
                <div className="relative group shrink-0 w-11 h-11 rounded-md overflow-hidden border border-[#7C3AED] shadow-xs bg-white">
                  <img 
                    src={form.imagePreview} 
                    alt="2×2 Preview" 
                    className="w-full h-full object-cover object-top" 
                  />
                  <label
                    htmlFor="personnelPhotoInput"
                    className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer text-white"
                    title="Change photo"
                  >
                    <Camera size={13} />
                  </label>
                </div>

                {/* Info */}
                <div className="min-w-0 text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-gray-800 truncate">2×2 Photo Attached</span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                      <Check size={10} /> 1:1
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 font-medium truncate mt-0.5">
                    PNG, JPG, WEBP (Max 5MB)
                  </p>
                </div>
              </div>

              {/* Compact Actions */}
              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <label
                  htmlFor="personnelPhotoInput"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-semibold text-gray-700 cursor-pointer transition-colors shadow-xs"
                  title="Replace Photo"
                >
                  <Camera size={12} /> Replace
                </label>
                <button
                  type="button"
                  onClick={() => {
                    handleChange("imagePreview", null);
                    const fileInput = document.getElementById("personnelPhotoInput") as HTMLInputElement;
                    if (fileInput) fileInput.value = "";
                  }}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md border border-red-200 bg-white hover:bg-red-50 text-red-500 transition-colors shadow-xs"
                  title="Remove Photo"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="personnelPhotoInput"
              className="w-full flex items-center justify-between px-3.5 rounded-lg border border-dashed transition-all cursor-pointer group"
              style={{
                height: "46px",
                borderColor: "#D1D5DB",
                background: "#FAFAFA",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#4B0082"; e.currentTarget.style.background = "#FDFBFF"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#D1D5DB"; e.currentTarget.style.background = "#FAFAFA"; }}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-md bg-purple-50 border border-purple-200 flex items-center justify-center text-[#4B0082] group-hover:bg-purple-100 transition-colors">
                  <ImagePlus size={14} />
                </div>
                <span className="text-xs font-semibold text-gray-700 group-hover:text-[#4B0082] transition-colors">
                  Attach 2×2 Photo
                </span>
              </div>
              <span className="text-[11px] text-gray-400 font-medium">
                PNG, JPG, WEBP (Max 5MB)
              </span>
            </label>
          )}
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
                      {(entry.actor_username.includes("@") || entry.actor_username.includes("ADMIN")) && (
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
      label: "Consolidated Events",
      badge: `${events.length} Events`,
      desc: "Unified multi-source transit events mapped to stations & literature friction weights",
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
        {/* SUB-TAB 1: Consolidated Events */}
        {subTab === "scraped-events" && (
          <>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Consolidated Transit Events & Shocks</h3>
                <p className="text-xs text-gray-500">Unified consolidated event intelligence (scraped LGU advisories, university calendars, operational notices) mapped to corridor stations.</p>
              </div>
              <span className="text-xs text-purple-900 font-semibold bg-purple-50 border border-purple-200 px-2.5 py-1 rounded-md">
                external.events_consolidated
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    {["Date", "Station", "Source", "Event", "Category", "Weight", "Description"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-[0.7rem] font-semibold text-gray-600 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {events.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-gray-400 text-xs">
                        No events found in the database.
                      </td>
                    </tr>
                  ) : (
                    currentEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                          {ev.event_date ? new Date(ev.event_date).toLocaleDateString() : (ev.post_date ? new Date(ev.post_date).toLocaleDateString() : "—")}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[0.7rem] font-bold bg-blue-50 text-blue-900 border border-blue-200">
                            {ev.station || "All Stations"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-gray-900 whitespace-nowrap">
                          {ev.source_name}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-gray-800 max-w-xs truncate">
                          {ev.event_name || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[0.7rem] font-bold bg-purple-50 text-[#4B0082] border border-purple-200">
                            {ev.event_category || ev.category || "General"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-700 whitespace-nowrap">
                          {ev.friction_weight_ref !== undefined && ev.friction_weight_ref !== null ? ev.friction_weight_ref : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 max-w-md">
                          <p className="line-clamp-2">{ev.description || ev.post_text || "—"}</p>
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
  rowsCount?: number;
  status: "success" | "error" | "processing";
  timestamp: string;
  details?: string;
}

interface ColumnSpecification {
  name: string;
  type: string;
  required: boolean;
  formatExample: string;
  description: string;
  notes?: string;
}

interface IngestionTemplateDetail {
  category: IngestionCategory;
  title: string;
  subtitle: string;
  targetSchema: string;
  filePattern: string;
  filePatternExample: string;
  fileTypes: string;
  description: string;
  columns: ColumnSpecification[];
  previewHeaders: string[];
  previewRows: Record<string, string>[];
  rawCsv: string;
}

const INGESTION_TEMPLATES: Record<IngestionCategory, IngestionTemplateDetail> = {
  "academic-calendar": {
    category: "academic-calendar",
    title: "Academic Calendar Template Guide",
    subtitle: "Format specification for LRT-2 corridor university schedules",
    targetSchema: "external",
    filePattern: "<ABBR>_Academic_Calendar.csv",
    filePatternExample: "UST_Academic_Calendar.csv, UP_Academic_Calendar.csv, PUP_Academic_Calendar.csv, FEU_Academic_Calendar.csv, ADMU_Academic_Calendar.csv, UE_Academic_Calendar.csv, TIP_Academic_Calendar.csv",
    fileTypes: "CSV (.csv)",
    description: "Ingests university schedules into schema 'external'. Event dates and categories dynamically update station surge multipliers.",
    columns: [
      {
        name: "id",
        type: "TEXT",
        required: true,
        formatExample: "external_acad_cal_0001",
        description: "Unique event identifier (Primary Key for duplicate prevention).",
        notes: "Format: external_acad_cal_XXXX or <ABBR>-YYYY-XXXX"
      },
      {
        name: "station",
        type: "TEXT",
        required: true,
        formatExample: "Legarda",
        description: "Nearest LRT-2 station to the university campus.",
        notes: "Allowed: Recto, Legarda, Pureza, V. Mapa, J. Ruiz, Gilmore, Betty Go-Belmonte, Araneta Center-Cubao, Anonas, Katipunan, Santolan, Marikina-Pasig, Antipolo"
      },
      {
        name: "source_name",
        type: "TEXT",
        required: true,
        formatExample: "ThomasinoWeb",
        description: "Official university student publication or registrar source.",
        notes: "e.g., ThomasinoWeb, The Catalyst, The GUIDON, FEU Advocate, UE Dawn, TIP Voice"
      },
      {
        name: "source_url",
        type: "TEXT",
        required: true,
        formatExample: "https://facebook.com/TomasinoWeb/posts/sample01",
        description: "Official web link or social announcement post.",
        notes: "Must include protocol <https://>"
      },
      {
        name: "scraped_at",
        type: "TIMESTAMPTZ",
        required: true,
        formatExample: "2026-08-04 08:12:16+00",
        description: "Timestamp when record was gathered.",
        notes: "Format: <YYYY-MM-DD HH:MM:SS+00>"
      },
      {
        name: "post_date",
        type: "TIMESTAMPTZ",
        required: true,
        formatExample: "2026-07-29 08:12:16+00",
        description: "Timestamp when announcement was published.",
        notes: "Format: <YYYY-MM-DD HH:MM:SS+00>"
      },
      {
        name: "event_date",
        type: "TEXT",
        required: true,
        formatExample: "2026-08-03",
        description: "Scheduled calendar date or date range.",
        notes: "Format: <YYYY-MM-DD> or <YYYY-MM-DD to YYYY-MM-DD>"
      },
      {
        name: "event_name",
        type: "TEXT",
        required: true,
        formatExample: "UST Cloud Campus Orientation",
        description: "Descriptive title of the academic activity.",
        notes: "e.g., Freshman Orientation, Midterm Exams, University Week, Graduation"
      },
      {
        name: "category",
        type: "TEXT",
        required: true,
        formatExample: "academic_calendar",
        description: "Category classification tag.",
        notes: "Allowed: academic_calendar, university_event, holiday"
      }
    ],
    previewHeaders: [
      "id",
      "station",
      "source_name",
      "source_url",
      "scraped_at",
      "post_date",
      "event_date",
      "event_name",
      "category"
    ],
    previewRows: [
      {
        id: "external_acad_cal_0001",
        station: "Legarda",
        source_name: "ThomasinoWeb",
        source_url: "https://facebook.com/TomasinoWeb/posts/sample01",
        scraped_at: "2026-08-04 08:12:16+00",
        post_date: "2026-07-29 08:12:16+00",
        event_date: "2026-08-03",
        event_name: "UST Cloud Campus Orientation",
        category: "academic_calendar"
      },
      {
        id: "external_acad_cal_0002",
        station: "Pureza",
        source_name: "The Catalyst",
        source_url: "https://facebook.com/TheCatalyst/posts/sample02",
        scraped_at: "2026-08-05 09:30:00+00",
        post_date: "2026-08-01 10:00:00+00",
        event_date: "2026-08-10",
        event_name: "PUP First Semester Enrollment",
        category: "academic_calendar"
      },
      {
        id: "external_acad_cal_0003",
        station: "Katipunan",
        source_name: "The GUIDON",
        source_url: "https://facebook.com/TheGUIDON/posts/sample03",
        scraped_at: "2026-08-06 11:00:00+00",
        post_date: "2026-08-02 14:15:00+00",
        event_date: "2026-08-18",
        event_name: "ADMU Midterm Assessment Week",
        category: "academic_calendar"
      }
    ],
    rawCsv: `id,station,source_name,source_url,scraped_at,post_date,event_date,event_name,category
external_acad_cal_0001,Legarda,ThomasinoWeb,https://facebook.com/TomasinoWeb/posts/sample01,2026-08-04 08:12:16+00,2026-07-29 08:12:16+00,2026-08-03,UST Cloud Campus Orientation,academic_calendar
external_acad_cal_0002,Pureza,The Catalyst,https://facebook.com/TheCatalyst/posts/sample02,2026-08-05 09:30:00+00,2026-08-01 10:00:00+00,2026-08-10,PUP First Semester Enrollment,academic_calendar
external_acad_cal_0003,Katipunan,The GUIDON,https://facebook.com/TheGUIDON/posts/sample03,2026-08-06 11:00:00+00,2026-08-02 14:15:00+00,2026-08-18,ADMU Midterm Assessment Week,academic_calendar`
  },
  "afcs-ridership": {
    category: "afcs-ridership",
    title: "AFCS Monthly Turnstile Ridership Guide",
    subtitle: "Internal ETL monthly workbook format processed via Python Extractor",
    targetSchema: "AFCS",
    filePattern: "[1-12]. AFCS-[Month][YYYY].xlsx",
    filePatternExample: "1. AFCS-Jan2026.xlsx, 2. AFCS-Feb2026.xlsx ... 12. AFCS-Dec2026.xlsx",
    fileTypes: "Excel (.xlsx) / CSV",
    description: "Raw monthly turnstile workbooks are cleaned and structured by the Internal AFCS Extractor ('ingest_raw_internal.py') and loaded directly into 'AFCS.ridership_<YYYY>'.",
    columns: [
      {
        name: "id",
        type: "TEXT",
        required: true,
        formatExample: "YR26-0101-05",
        description: "Composite slot identifier (format: YR<YY>-<MMDD>-<HH>).",
        notes: "Example: YR26-0101-05 represents Jan 01, 2026 at 05:00 operating period"
      },
      {
        name: "date",
        type: "DATE",
        required: true,
        formatExample: "2026-01-01",
        description: "Operating calendar date.",
        notes: "Format: <YYYY-MM-DD>"
      },
      {
        name: "time_period",
        type: "TEXT",
        required: true,
        formatExample: "05:00",
        description: "24-hour hour window string (05:00 to 21:00) or peak label.",
        notes: "Format: <HH:00>"
      },
      {
        name: "recto_entry / recto_exit",
        type: "INTEGER",
        required: true,
        formatExample: "133 / 110",
        description: "Recto Station turnstile counts.",
        notes: "Non-negative integer (>= 0)"
      },
      {
        name: "legarda_entry / legarda_exit",
        type: "INTEGER",
        required: true,
        formatExample: "14 / 9",
        description: "Legarda Station turnstile counts.",
        notes: "Non-negative integer (>= 0)"
      },
      {
        name: "pureza_entry / pureza_exit",
        type: "INTEGER",
        required: true,
        formatExample: "25 / 17",
        description: "Pureza Station turnstile counts.",
        notes: "Non-negative integer (>= 0)"
      },
      {
        name: "araneta_center_cubao_entry / araneta_center_cubao_exit",
        type: "INTEGER",
        required: true,
        formatExample: "64 / 96",
        description: "Araneta Center-Cubao Station turnstile counts.",
        notes: "Non-negative integer (>= 0)"
      },
      {
        name: "katipunan_entry / katipunan_exit",
        type: "INTEGER",
        required: true,
        formatExample: "38 / 19",
        description: "Katipunan Station turnstile counts.",
        notes: "Non-negative integer (>= 0)"
      },
      {
        name: "antipolo_entry / antipolo_exit",
        type: "INTEGER",
        required: true,
        formatExample: "103 / 34",
        description: "Antipolo Station turnstile counts.",
        notes: "Non-negative integer (>= 0)"
      },
      {
        name: "total_entry / total_exit",
        type: "INTEGER",
        required: true,
        formatExample: "549 / 397",
        description: "Sum of all station entries and exits across the entire LRT-2 line.",
        notes: "Calculated sum of all station columns"
      }
    ],
    previewHeaders: [
      "id",
      "date",
      "time_period",
      "recto_entry",
      "recto_exit",
      "legarda_entry",
      "legarda_exit",
      "pureza_entry",
      "pureza_exit",
      "araneta_center_cubao_entry",
      "araneta_center_cubao_exit",
      "katipunan_entry",
      "katipunan_exit",
      "antipolo_entry",
      "antipolo_exit",
      "total_entry",
      "total_exit"
    ],
    previewRows: [
      {
        id: "YR26-0101-05",
        date: "2026-01-01",
        time_period: "05:00",
        recto_entry: "133",
        recto_exit: "110",
        legarda_entry: "14",
        legarda_exit: "9",
        pureza_entry: "25",
        pureza_exit: "17",
        araneta_center_cubao_entry: "64",
        araneta_center_cubao_exit: "96",
        katipunan_entry: "38",
        katipunan_exit: "19",
        antipolo_entry: "103",
        antipolo_exit: "34",
        total_entry: "549",
        total_exit: "397"
      },
      {
        id: "YR26-0101-06",
        date: "2026-01-01",
        time_period: "06:00",
        recto_entry: "318",
        recto_exit: "262",
        legarda_entry: "31",
        legarda_exit: "22",
        pureza_entry: "59",
        pureza_exit: "40",
        araneta_center_cubao_entry: "153",
        araneta_center_cubao_exit: "230",
        katipunan_entry: "91",
        katipunan_exit: "44",
        antipolo_entry: "247",
        antipolo_exit: "81",
        total_entry: "1311",
        total_exit: "948"
      },
      {
        id: "YR26-0101-07",
        date: "2026-01-01",
        time_period: "07:00",
        recto_entry: "580",
        recto_exit: "490",
        legarda_entry: "75",
        legarda_exit: "48",
        pureza_entry: "120",
        pureza_exit: "95",
        araneta_center_cubao_entry: "310",
        araneta_center_cubao_exit: "420",
        katipunan_entry: "185",
        katipunan_exit: "92",
        antipolo_entry: "480",
        antipolo_exit: "165",
        total_entry: "2604",
        total_exit: "1871"
      }
    ],
    rawCsv: `id,date,time_period,recto_entry,recto_exit,legarda_entry,legarda_exit,pureza_entry,pureza_exit,araneta_center_cubao_entry,araneta_center_cubao_exit,katipunan_entry,katipunan_exit,antipolo_entry,antipolo_exit,total_entry,total_exit
YR26-0101-05,2026-01-01,05:00,133,110,14,9,25,17,64,96,38,19,103,34,549,397
YR26-0101-06,2026-01-01,06:00,318,262,31,22,59,40,153,230,91,44,247,81,1311,948
YR26-0101-07,2026-01-01,07:00,580,490,75,48,120,95,310,420,185,92,480,165,2604,1871`
  }
};

function IngestionTemplateModal({
  category,
  onClose
}: {
  category: IngestionCategory;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"specs" | "preview" | "raw">("specs");
  const [hasCopied, setHasCopied] = useState(false);
  const template = INGESTION_TEMPLATES[category];

  const handleCopy = () => {
    navigator.clipboard.writeText(template.rawCsv);
    setHasCopied(true);
    toast.success("Sample Template Copied to Clipboard");
    setTimeout(() => setHasCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([template.rawCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const filename = category === "academic-calendar" ? "UST_Academic_Calendar_Template.csv" : "1. AFCS-Jan2026_Template.csv";
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${filename}`);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      style={{ background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(2px)" }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Simple Clean Header */}
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gray-100 text-[#4B0082] flex items-center justify-center font-bold">
              {category === "academic-calendar" ? <ClipboardList size={17} /> : <Database size={17} />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">{template.title}</h3>
              <p className="text-xs text-gray-500">{template.subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Minimalist Info Bar */}
        <div className="px-5 py-2.5 bg-gray-50 border-b border-gray-200 text-xs text-gray-600 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-gray-500">Target Schema: </span>
            <strong className="text-gray-800">{template.targetSchema}</strong>
          </div>
          <div>
            <span className="text-gray-500">File Pattern: </span>
            <code className="font-mono text-gray-800 bg-white px-1.5 py-0.5 rounded border border-gray-200 text-[0.72rem]">
              {template.filePattern}
            </code>
          </div>
          <div>
            <span className="text-gray-500">Accepted Formats: </span>
            <strong className="text-gray-800">{template.fileTypes}</strong>
          </div>
        </div>

        {/* Clean Tabs */}
        <div className="px-5 pt-2 border-b border-gray-200 bg-white flex items-center gap-1">
          <button
            onClick={() => setActiveTab("specs")}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "specs"
                ? "border-[#4B0082] text-[#4B0082]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Column Specifications ({template.columns.length})
          </button>
          <button
            onClick={() => setActiveTab("preview")}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "preview"
                ? "border-[#4B0082] text-[#4B0082]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Visual Table Preview (3 Rows)
          </button>
          <button
            onClick={() => setActiveTab("raw")}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "raw"
                ? "border-[#4B0082] text-[#4B0082]"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Raw Sample Text
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="p-5 overflow-y-auto max-h-[50vh] bg-white flex flex-col gap-3">
          {/* TAB 1: Column Specifications */}
          {activeTab === "specs" && (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                    <th className="py-2 px-3">Column Name</th>
                    <th className="py-2 px-2.5">Type</th>
                    <th className="py-2 px-3">Format / Example</th>
                    <th className="py-2 px-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {template.columns.map((col, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/70">
                      <td className="py-2 px-3 font-mono font-medium text-gray-900">
                        {col.name}
                        {col.required && <span className="text-red-500 ml-1 font-bold">*</span>}
                      </td>
                      <td className="py-2 px-2.5">
                        <span className="text-[0.68rem] font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                          {col.type}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono text-[0.72rem] text-gray-700">
                        {col.formatExample}
                      </td>
                      <td className="py-2 px-3 text-gray-600 text-[0.75rem]">
                        {col.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: Visual Table Preview (3 Rows) */}
          {activeTab === "preview" && (
            <div className="border border-gray-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold font-mono text-[0.7rem]">
                    {template.previewHeaders.map((hdr) => (
                      <th key={hdr} className="py-2 px-2.5 border-r border-gray-100 last:border-r-0">
                        {hdr}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono text-[0.72rem] text-gray-700">
                  {template.previewRows.slice(0, 3).map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-gray-50/70">
                      {template.previewHeaders.map((hdr) => (
                        <td key={hdr} className="py-1.5 px-2.5 border-r border-gray-100 last:border-r-0">
                          {row[hdr] ?? "-"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: Raw Sample */}
          {activeTab === "raw" && (
            <div className="border border-gray-200 rounded-lg bg-gray-900 text-gray-100 p-3.5 font-mono text-xs overflow-x-auto">
              <pre className="text-[0.72rem] leading-relaxed select-all">
                {template.rawCsv}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <span className="text-[0.72rem] text-gray-500">
            {category === "afcs-ridership" ? "Processed via internal Python Extractor" : "Schema verified for PostgreSQL"}
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              {hasCopied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
              <span>{hasCopied ? "Copied" : "Copy Sample"}</span>
            </button>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#4B0082] hover:bg-[#3B0066] transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Download Template</span>
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function parseCSV(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  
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

interface QueuedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  valid: boolean;
  error?: string;
  monthName?: string;
  year?: string;
  targetTable?: string;
  backupTable?: string;
  status: "pending" | "processing" | "success" | "error";
  progress?: number;
  message?: string;
}

const MONTH_ORDER_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const MONTH_NAMES_MAP: Record<string, string> = {
  jan: "January", january: "January",
  feb: "February", february: "February",
  mar: "March", march: "March",
  apr: "April", april: "April",
  may: "May",
  jun: "June", june: "June",
  jul: "July", july: "July",
  aug: "August", august: "August",
  sep: "September", sept: "September", september: "September",
  oct: "October", october: "October",
  nov: "November", november: "November",
  dec: "December", december: "December",
};

function validateQueuedFile(file: File, cat: IngestionCategory): QueuedFile {
  const lowerName = file.name.toLowerCase();
  const id = `${file.name}-${file.size}-${file.lastModified}`;

  if (cat === "academic-calendar") {
    if (!lowerName.endsWith(".csv")) {
      return {
        id,
        file,
        name: file.name,
        size: file.size,
        valid: false,
        error: "Must be a CSV (.csv) file.",
        status: "pending",
      };
    }
    const baseName = file.name.slice(0, -4);
    const academicRegex = /^([A-Z0-9]{2,10})_Academic_Calendar$/;
    if (!academicRegex.test(baseName)) {
      return {
        id,
        file,
        name: file.name,
        size: file.size,
        valid: false,
        error: "Format must be: UNIVERSITY_Academic_Calendar.csv (e.g. UST_Academic_Calendar.csv).",
        status: "pending",
      };
    }
    return {
      id,
      file,
      name: file.name,
      size: file.size,
      valid: true,
      targetTable: baseName,
      status: "pending",
    };
  } else {
    // AFCS Monthly Turnstile Ridership (supports .xlsx, .xls, .csv)
    if (!lowerName.endsWith(".xlsx") && !lowerName.endsWith(".xls") && !lowerName.endsWith(".csv")) {
      return {
        id,
        file,
        name: file.name,
        size: file.size,
        valid: false,
        error: "Must be an Excel (.xlsx, .xls) or CSV (.csv) file.",
        status: "pending",
      };
    }

    const afcsRegex = /afcs[-_ ]*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[^0-9]*(20\d{2})/i;
    const match = file.name.match(afcsRegex);
    if (!match) {
      return {
        id,
        file,
        name: file.name,
        size: file.size,
        valid: false,
        error: "Format must follow: [1-12]. AFCS-[Month][YYYY].xlsx (e.g. 1. AFCS-Jan2026.xlsx).",
        status: "pending",
      };
    }

    const rawMonth = match[1].toLowerCase();
    const year = match[2];
    const monthName = MONTH_NAMES_MAP[rawMonth] || rawMonth.toUpperCase();
    const targetTable = `ridership_${year}`;
    const backupTable = `ridership_${year}_backup`;

    return {
      id,
      file,
      name: file.name,
      size: file.size,
      valid: true,
      monthName: `${monthName} ${year}`,
      year,
      targetTable,
      backupTable,
      status: "pending",
    };
  }
}

function DataIngestionTab() {
  const [category, setCategory] = useState<IngestionCategory>("academic-calendar");
  const [templateModalCategory, setTemplateModalCategory] = useState<IngestionCategory | null>(null);
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [coverageYear, setCoverageYear] = useState<number>(2026);
  const [coverageData, setCoverageData] = useState<{
    tableExists: boolean;
    ingestedMonths: number[];
    monthCounts: Record<number, number>;
    totalRecords: number;
    coveragePercentage: number;
    loading: boolean;
  }>({
    tableExists: false,
    ingestedMonths: [],
    monthCounts: {},
    totalRecords: 0,
    coveragePercentage: 0,
    loading: false,
  });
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

  const fetchCoverage = useCallback(async (year: number) => {
    setCoverageData(prev => ({ ...prev, loading: true }));
    try {
      const tableName = `ridership_${year}`;
      const { data, error } = await supabase.schema('AFCS').from(tableName).select('date').limit(10000);
      
      if (error) {
        setCoverageData({ tableExists: false, ingestedMonths: [], monthCounts: {}, totalRecords: 0, coveragePercentage: 0, loading: false });
        return;
      }
      
      const monthCounts: Record<number, number> = {};
      if (data) {
        data.forEach((row: { date?: string }) => {
          if (row.date) {
            const m = new Date(row.date).getMonth() + 1;
            monthCounts[m] = (monthCounts[m] || 0) + 1;
          }
        });
      }
      
      const ingestedMonths = Object.keys(monthCounts).map(Number).sort((a, b) => a - b);
      setCoverageData({
        tableExists: true,
        ingestedMonths,
        monthCounts,
        totalRecords: data ? data.length : 0,
        coveragePercentage: Math.round((ingestedMonths.length / 12) * 100),
        loading: false,
      });
    } catch (err) {
      console.warn("Failed to fetch AFCS coverage:", err);
      setCoverageData(prev => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    if (category === "afcs-ridership") {
      fetchCoverage(coverageYear);
    }
  }, [category, coverageYear, fetchCoverage]);

  const saveHistory = (items: IngestionHistoryItem[]) => {
    setHistory(items);
    if (typeof window !== "undefined") {
      localStorage.setItem("iam_data_ingestion_history", JSON.stringify(items.slice(0, 30)));
    }
  };

  const handleFilesAdded = (filesList: FileList | File[]) => {
    const incoming = Array.from(filesList);
    if (incoming.length === 0) return;

    const validated = incoming.map(f => validateQueuedFile(f, category));

    setQueuedFiles(prev => {
      // Merge unique by filename
      const merged = [...prev];
      for (const item of validated) {
        const existingIdx = merged.findIndex(x => x.name === item.name);
        if (existingIdx >= 0) {
          merged[existingIdx] = item;
        } else {
          merged.push(item);
        }
      }

      // If AFCS, sort chronologically by month
      if (category === "afcs-ridership") {
        merged.sort((a, b) => {
          const matchA = a.name.match(/afcs[-_ ]*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[^0-9]*(20\d{2})/i);
          const matchB = b.name.match(/afcs[-_ ]*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[^0-9]*(20\d{2})/i);
          const yearA = matchA ? parseInt(matchA[2], 10) : 0;
          const yearB = matchB ? parseInt(matchB[2], 10) : 0;
          if (yearA !== yearB) return yearA - yearB;
          const monthA = matchA ? (MONTH_ORDER_MAP[matchA[1].toLowerCase()] || 0) : 0;
          const monthB = matchB ? (MONTH_ORDER_MAP[matchB[1].toLowerCase()] || 0) : 0;
          return monthA - monthB;
        });
      }

      return merged;
    });

    const validCount = validated.filter(x => x.valid).length;
    const invalidCount = validated.length - validCount;

    const firstValidWithYear = validated.find(x => x.valid && x.year);
    if (firstValidWithYear && firstValidWithYear.year) {
      setCoverageYear(parseInt(firstValidWithYear.year, 10));
    }

    if (validCount > 0 && invalidCount === 0) {
      toast.success(`Added ${validCount} valid file(s) to ingestion queue`);
    } else if (validCount > 0 && invalidCount > 0) {
      toast.warning(`Added ${validCount} valid file(s), ${invalidCount} file(s) had invalid naming format.`);
    } else {
      toast.error(`Invalid file format: None of the ${invalidCount} selected files matched the required pattern.`);
    }
  };

  const handleRemoveQueuedFile = (id: string) => {
    setQueuedFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleClearQueue = () => {
    setQueuedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCategorySwitch = (newCat: IngestionCategory) => {
    setCategory(newCat);
    setQueuedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleIngestQueue = async () => {
    const validFiles = queuedFiles.filter(f => f.valid);
    if (validFiles.length === 0) {
      toast.error("No valid files in queue to ingest");
      return;
    }

    setIsProcessing(true);
    setProgress(5);
    setStatusMessage(`Preparing batch ingestion for ${validFiles.length} file(s)...`);

    // Set status of valid files to processing
    setQueuedFiles(prev =>
      prev.map(f => (f.valid ? { ...f, status: "processing", progress: 10 } : f))
    );

    try {
      const { data: userData } = await supabase.auth.getUser();
      const actorName = userData.user?.email || "Super Administrator";

      if (category === "afcs-ridership") {
        // Group files by year
        const distinctYears = Array.from(new Set(validFiles.map(f => f.year).filter(Boolean)));
        const targetSchema = "AFCS";

        setProgress(25);
        setStatusMessage(`Sending ${validFiles.length} monthly AFCS workbook(s) to Internal Python Extractor...`);

        const formData = new FormData();
        validFiles.forEach(qf => {
          formData.append("files", qf.file);
        });
        formData.append("actor", actorName);

        const response = await fetch("/api/ingest-afcs", {
          method: "POST",
          body: formData,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Internal Python Extractor batch execution failed.");
        }

        setProgress(85);
        setStatusMessage("Updating database tables and recording audit logs...");

        // Record Audit Logs for each year table
        for (const yr of distinctYears) {
          try {
            await supabase.schema("iam").from("audit_logs").insert({
              actor_username: actorName,
              action: `AFCS Batch Ingestion (${validFiles.length} months)`,
              target: `"AFCS"."ridership_${yr}" & "AFCS"."ridership_${yr}_backup"`,
              result: "success",
            });
          } catch (logErr) {
            console.warn("Audit log notice:", logErr);
          }
        }

        setProgress(90);
        setStatusMessage("Refreshing analytics views to include newly ingested year(s)...");

        // Rebuild analytics views to include any new ridership year tables.
        // This calls the dynamic view builder functions so that vw_hourly_actuals
        // and vw_predictive_features auto-discover the newly ingested year(s).
        try {
          await supabase.schema("Analytics").rpc("rebuild_vw_hourly_actuals" as any);
          await supabase.schema("Analytics").rpc("rebuild_vw_predictive_features" as any);
        } catch (rebuildErr) {
          console.warn("Analytics view rebuild notice (non-fatal):", rebuildErr);
        }

        setProgress(100);
        setStatusMessage("AFCS batch ingestion successfully completed!");

        // Refresh coverage data for the active year
        fetchCoverage(coverageYear);

        // Update queued files status
        setQueuedFiles(prev =>
          prev.map(f => (f.valid ? { ...f, status: "success", progress: 100, message: "Ingested to main & backup tables" } : f))
        );

        // Add to history
        const newHistoryItems: IngestionHistoryItem[] = validFiles.map(qf => ({
          id: crypto.randomUUID(),
          filename: qf.name,
          category: "AFCS Ridership",
          targetSchema: "AFCS",
          targetTable: qf.targetTable || "ridership_unknown",
          backupTable: qf.backupTable || "ridership_unknown_backup",
          status: "success",
          timestamp: new Date().toISOString(),
          details: `Processed via Internal AFCS Extractor into ${targetSchema}.${qf.targetTable} & ${qf.backupTable}.`,
        }));

        saveHistory([...newHistoryItems, ...history]);

        toast.success("AFCS Ingestion Completed Successfully!", {
          description: `Processed ${validFiles.length} file(s) into AFCS tables (${distinctYears.map(y => `ridership_${y} & backup`).join(", ")}).`,
        });
      } else {
        // Academic Calendar: Sequential CSV ingestion
        const totalFiles = validFiles.length;
        const targetSchema = "external";
        const newHistoryItems: IngestionHistoryItem[] = [];

        for (let idx = 0; idx < totalFiles; idx++) {
          const qf = validFiles[idx];
          const targetTable = qf.targetTable!;

          setStatusMessage(`Processing ${qf.name} (${idx + 1} of ${totalFiles})...`);
          setQueuedFiles(prev =>
            prev.map(item => (item.id === qf.id ? { ...item, status: "processing", progress: 30 } : item))
          );

          // Parse CSV
          const text = await qf.file.text();
          const parsed = parseCSV(text);

          if (parsed.rows.length === 0) {
            setQueuedFiles(prev =>
              prev.map(item => (item.id === qf.id ? { ...item, status: "error", message: "CSV file is empty" } : item))
            );
            continue;
          }

          const batchSize = 100;
          const batches: Record<string, any>[][] = [];
          for (let i = 0; i < parsed.rows.length; i += batchSize) {
            batches.push(parsed.rows.slice(i, i + batchSize));
          }

          for (let b = 0; b < batches.length; b++) {
            const { error: insertError } = await supabase
              .schema(targetSchema)
              .from(targetTable)
              .upsert(batches[b], { onConflict: "id", ignoreDuplicates: false });

            if (insertError) {
              throw new Error(`Failed writing to ${targetSchema}.${targetTable}: ${insertError.message}`);
            }
          }

          // Update processed calendar tables monitor log
          try {
            await supabase.schema("external").from("processed_calendar_tables").upsert({
              table_name: targetTable,
              rows_processed: parsed.rows.length,
              last_processed_at: new Date().toISOString(),
            }, { onConflict: "table_name" });
          } catch (procErr) {
            console.warn("Monitor log notice:", procErr);
          }

          // Record Audit log
          try {
            await supabase.schema("iam").from("audit_logs").insert({
              actor_username: actorName,
              action: `CSV Ingestion: ${qf.name}`,
              target: `${targetSchema}.${targetTable}`,
              result: "success",
            });
          } catch (logErr) {
            console.warn("Audit log notice:", logErr);
          }

          setQueuedFiles(prev =>
            prev.map(item => (item.id === qf.id ? { ...item, status: "success", progress: 100, message: `${parsed.rows.length} rows inserted` } : item))
          );

          newHistoryItems.push({
            id: crypto.randomUUID(),
            filename: qf.name,
            category: "Academic Calendar",
            targetSchema: "external",
            targetTable,
            rowsCount: parsed.rows.length,
            status: "success",
            timestamp: new Date().toISOString(),
            details: `Successfully ingested ${parsed.rows.length} rows to ${targetSchema}.${targetTable}.`,
          });

          setProgress(Math.round(((idx + 1) / totalFiles) * 100));
        }

        saveHistory([...newHistoryItems, ...history]);

        toast.success("Academic Calendars Ingested!", {
          description: `Successfully processed ${newHistoryItems.length} calendar dataset(s).`,
        });
      }
    } catch (err: any) {
      console.error("Batch ingestion failed:", err);
      setProgress(100);
      setStatusMessage(`Error: ${err.message || "Unknown error during batch ingestion"}`);

      setQueuedFiles(prev =>
        prev.map(f => (f.status === "processing" ? { ...f, status: "error", message: err.message || "Failed" } : f))
      );

      toast.error("Batch Ingestion Failed", { description: err.message || "An unexpected error occurred." });
    } finally {
      setTimeout(() => {
        setIsProcessing(false);
        setProgress(0);
        setStatusMessage("");
      }, 1500);
    }
  };

  const validCount = queuedFiles.filter(f => f.valid).length;
  const invalidCount = queuedFiles.length - validCount;
  const MONTHS_LIST = [
    { num: 1, label: "Jan", full: "January" },
    { num: 2, label: "Feb", full: "February" },
    { num: 3, label: "Mar", full: "March" },
    { num: 4, label: "Apr", full: "April" },
    { num: 5, label: "May", full: "May" },
    { num: 6, label: "Jun", full: "June" },
    { num: 7, label: "Jul", full: "July" },
    { num: 8, label: "Aug", full: "August" },
    { num: 9, label: "Sep", full: "September" },
    { num: 10, label: "Oct", full: "October" },
    { num: 11, label: "Nov", full: "November" },
    { num: 12, label: "Dec", full: "December" },
  ];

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
              Upload external academic calendars and monthly AFCS turnstile ridership datasets directly to Supabase.
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md self-start sm:self-auto"
            style={{ background: "#F3F4F6", color: "#374151", fontSize: "0.72rem", fontWeight: 600, border: "1px solid #E5E7EB" }}
          >
            <Shield size={13} className="text-[#4B0082]" />
            Schema Verified & Multi-Month Queue Enabled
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
              {/* Academic Calendar Option Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => !isProcessing && handleCategorySwitch("academic-calendar")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!isProcessing) handleCategorySwitch("academic-calendar");
                  }
                }}
                className={`p-4 rounded-xl text-left transition-all flex flex-col justify-between border select-none ${
                  category === "academic-calendar"
                    ? "border-[#4B0082] bg-purple-50/40 ring-1 ring-[#4B0082]"
                    : "border-gray-200 bg-white hover:bg-gray-50/80"
                } ${isProcessing ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-lg ${category === "academic-calendar" ? "bg-[#4B0082] text-white" : "bg-gray-100 text-gray-600"}`}>
                        <ClipboardList size={16} />
                      </div>
                      <span className="text-sm font-bold text-gray-900">Academic Calendar</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTemplateModalCategory("academic-calendar");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-700 bg-white hover:bg-gray-100 border border-gray-300 rounded-md transition-colors cursor-pointer"
                        title="View CSV Schema & Template"
                      >
                        <FileText size={12} className="text-[#4B0082]" />
                        <span>View Template</span>
                      </button>
                      {category === "academic-calendar" && (
                        <span className="text-[0.68rem] font-bold text-[#4B0082] bg-white px-2 py-0.5 rounded border border-purple-200">
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">
                    Upload semester & event schedules for LRT-2 corridor universities (UST, UP, PUP, ADMU, FEU, UE, TIP).
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[0.72rem] text-gray-500 font-mono">
                  <span>&lt;ABBR&gt;_Academic_Calendar.csv</span>
                  <span className="font-sans font-medium text-gray-700">Schema: <strong>external</strong></span>
                </div>
              </div>

              {/* AFCS Ridership Option Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => !isProcessing && handleCategorySwitch("afcs-ridership")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!isProcessing) handleCategorySwitch("afcs-ridership");
                  }
                }}
                className={`p-4 rounded-xl text-left transition-all flex flex-col justify-between border select-none ${
                  category === "afcs-ridership"
                    ? "border-[#4B0082] bg-purple-50/40 ring-1 ring-[#4B0082]"
                    : "border-gray-200 bg-white hover:bg-gray-50/80"
                } ${isProcessing ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-lg ${category === "afcs-ridership" ? "bg-[#4B0082] text-white" : "bg-gray-100 text-gray-600"}`}>
                        <Database size={16} />
                      </div>
                      <span className="text-sm font-bold text-gray-900">AFCS Monthly Ridership (1-12 Months Batch)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTemplateModalCategory("afcs-ridership");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-700 bg-white hover:bg-gray-100 border border-gray-300 rounded-md transition-colors cursor-pointer"
                        title="View Excel/CSV Schema & Template"
                      >
                        <FileText size={12} className="text-[#4B0082]" />
                        <span>View Template</span>
                      </button>
                      {category === "afcs-ridership" && (
                        <span className="text-[0.68rem] font-bold text-[#4B0082] bg-white px-2 py-0.5 rounded border border-purple-200">
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">
                    Upload up to 12 monthly turnstile workbooks (.xlsx) at once. Auto-creates Main (<code>ridership_YYYY</code>) & Raw Backup (<code>ridership_YYYY_backup</code>) tables via Python Extractor.
                  </p>
                </div>
                <div className="pt-2 border-t border-gray-200/60 flex items-center justify-between text-[0.72rem] text-gray-500 font-mono">
                  <span>[1-12]. AFCS-[Month][YYYY].xlsx</span>
                  <span className="font-sans font-medium text-gray-700">Schema: <strong>AFCS</strong> (Main & Backup)</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── 12-Month Database Coverage Matrix (AFCS Only - Auto Detected Year) ── */}
          {category === "afcs-ridership" && (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                    Database Month Coverage ({coverageYear}):
                  </span>
                  <span className="font-mono text-[0.7rem] bg-purple-50 text-[#4B0082] px-2 py-0.5 rounded border border-purple-200 font-semibold">
                    AFCS.ridership_{coverageYear}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-gray-500">Coverage:</span>
                  <strong className="text-[#4B0082]">
                    {coverageData.ingestedMonths.length} / 12 Months ({coverageData.coveragePercentage}%)
                  </strong>
                  <span className="text-gray-400">({coverageData.totalRecords.toLocaleString()} rows in DB)</span>
                </div>
              </div>

              {/* 12 Month Badges Matrix (Jan to Dec) */}
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5">
                {MONTHS_LIST.map((m) => {
                  const isIngested = coverageData.ingestedMonths.includes(m.num);
                  const count = coverageData.monthCounts[m.num] || 0;
                  return (
                    <div
                      key={m.num}
                      className={`p-2 rounded-lg border text-center flex flex-col items-center justify-center transition-all ${
                        isIngested
                          ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                          : "bg-white border-gray-200 text-gray-400"
                      }`}
                      title={`${m.full} ${coverageYear}: ${isIngested ? `${count} rows in database` : "Not yet ingested"}`}
                    >
                      <span className="font-bold text-xs">{m.label}</span>
                      <span className="text-[0.62rem] font-mono mt-0.5">
                        {isIngested ? `✓ ${count}` : "Pending"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Template Modal Popup */}
          {templateModalCategory && (
            <IngestionTemplateModal
              category={templateModalCategory}
              onClose={() => setTemplateModalCategory(null)}
            />
          )}

          {/* Multi-File Upload Dropzone */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                {category === "academic-calendar" ? "Upload Academic Calendar Files" : "Upload Monthly AFCS Excel / CSV Workbooks"}
              </label>
              {queuedFiles.length > 0 && !isProcessing && (
                <button
                  type="button"
                  onClick={handleClearQueue}
                  className="text-xs text-red-600 hover:text-red-700 font-medium cursor-pointer"
                >
                  Clear Queue ({queuedFiles.length})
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
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  handleFilesAdded(e.dataTransfer.files);
                }
              }}
              className={`border border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors ${
                queuedFiles.length > 0
                  ? "border-purple-300 bg-purple-50/20"
                  : "border-gray-300 hover:border-gray-400 bg-gray-50/40 hover:bg-gray-50"
              } ${isProcessing ? "pointer-events-none opacity-60" : "cursor-pointer"}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={category === "academic-calendar" ? ".csv,text/csv" : ".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"}
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleFilesAdded(e.target.files);
                  }
                }}
                className="hidden"
              />

              <div className="w-10 h-10 rounded-full bg-white border border-gray-200 shadow-xs flex items-center justify-center mb-2 text-[#4B0082]">
                <Upload className="w-5 h-5" />
              </div>

              <p className="text-sm font-semibold text-gray-800">
                Click to browse or drag and drop multiple monthly files
              </p>

              <p className="text-xs text-gray-400 mt-1 font-mono">
                {category === "academic-calendar"
                  ? "Accepts multiple: <ABBR>_Academic_Calendar.csv"
                  : "Accepts 1 to 12 files: [1-12]. AFCS-[Month][YYYY].xlsx (e.g. 1. AFCS-Jan2026.xlsx to 12. AFCS-Dec2026.xlsx)"}
              </p>

              {queuedFiles.length > 0 && (
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="text-[0.72rem] font-semibold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-md border border-purple-200">
                    {queuedFiles.length} file(s) in queue ({validCount} valid{invalidCount > 0 ? `, ${invalidCount} invalid` : ""})
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Selected Files Queue Container */}
          {queuedFiles.length > 0 && (
            <div className="flex flex-col gap-3 p-4 bg-gray-50/80 border border-gray-200 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                    Selected Dataset Files Queue
                  </span>
                  <span className="text-[0.7rem] font-mono px-2 py-0.5 bg-white border border-gray-200 rounded-md font-semibold text-gray-700">
                    {validCount} ready / {queuedFiles.length} total
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => !isProcessing && fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="text-xs text-[#4B0082] hover:underline font-semibold cursor-pointer disabled:opacity-50"
                  >
                    + Add more files
                  </button>
                </div>
              </div>

              {/* File List Cards */}
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                {queuedFiles.map((qf) => {
                  const match = qf.name.match(/afcs[-_ ]*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[^0-9]*(20\d{2})/i);
                  const monthNum = match ? MONTH_ORDER_MAP[match[1].toLowerCase()] : null;
                  const isAlreadyInDB = category === "afcs-ridership" && monthNum && coverageData.ingestedMonths.includes(monthNum) && qf.year && parseInt(qf.year, 10) === coverageYear;

                  return (
                    <div
                      key={qf.id}
                      className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs transition-colors ${
                        !qf.valid
                          ? "bg-red-50/50 border-red-200 text-red-900"
                          : qf.status === "success"
                          ? "bg-emerald-50/50 border-emerald-200 text-emerald-900"
                          : qf.status === "error"
                          ? "bg-red-50/50 border-red-200 text-red-900"
                          : qf.status === "processing"
                          ? "bg-purple-50/60 border-purple-200 text-purple-900"
                          : "bg-white border-gray-200 text-gray-800"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-1.5 rounded-md shrink-0 ${
                          !qf.valid ? "bg-red-100 text-red-700" : qf.status === "success" ? "bg-emerald-100 text-emerald-700" : "bg-purple-100 text-[#4B0082]"
                        }`}>
                          <FileSpreadsheet size={16} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold truncate max-w-[260px]" title={qf.name}>
                              {qf.name}
                            </span>
                            <span className="text-[0.68rem] text-gray-500 font-mono">
                              ({(qf.size / 1024).toFixed(1)} KB)
                            </span>
                            {qf.monthName && (
                              <span className="text-[0.65rem] font-semibold bg-purple-100 text-[#4B0082] px-1.5 py-0.2 rounded border border-purple-200">
                                {qf.monthName}
                              </span>
                            )}
                            {isAlreadyInDB && (
                              <span className="text-[0.65rem] font-semibold bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded border border-blue-200">
                                ℹ️ Month Already In DB (Safe Update)
                              </span>
                            )}
                          </div>
                          {qf.valid ? (
                            <p className="text-[0.7rem] text-gray-500 mt-0.5 font-mono">
                              Target: {category === "afcs-ridership" ? `AFCS.${qf.targetTable} & AFCS.${qf.backupTable}` : `external.${qf.targetTable}`}
                            </p>
                          ) : (
                            <p className="text-[0.7rem] text-red-600 mt-0.5">
                              ⚠️ {qf.error}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                        {qf.status === "processing" ? (
                          <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-[#4B0082] bg-purple-100 px-2 py-0.5 rounded">
                            <Loader2 size={11} className="animate-spin" />
                            Processing...
                          </span>
                        ) : qf.status === "success" ? (
                          <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                            <Check size={12} />
                            Ingested
                          </span>
                        ) : qf.status === "error" ? (
                          <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-red-700 bg-red-100 px-2 py-0.5 rounded">
                            <AlertTriangle size={12} />
                            Failed
                          </span>
                        ) : qf.valid ? (
                          <span className="text-[0.68rem] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            ✓ Format Valid
                          </span>
                        ) : (
                          <span className="text-[0.68rem] font-semibold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                            Invalid
                          </span>
                        )}

                        {!isProcessing && (
                          <button
                            type="button"
                            onClick={() => handleRemoveQueuedFile(qf.id)}
                            className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Remove from queue"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ingestion Trigger Button Bar */}
              <div className="pt-2 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-gray-600">
                  {category === "afcs-ridership" ? (
                    <span>
                      Files will be cleaned & inserted into both <strong>Main Transformed</strong> and <strong>Raw Backup</strong> tables via Python Extractor.
                    </span>
                  ) : (
                    <span>
                      Academic calendar milestones will be batch upserted into schema <strong>external</strong>.
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleIngestQueue}
                    disabled={isProcessing || validCount === 0}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 bg-[#4B0082] text-white text-xs font-semibold rounded-lg hover:bg-[#3d006a] transition shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Ingesting Batch...</span>
                      </>
                    ) : (
                      <>
                        <Database size={13} />
                        <span>Ingest {validCount} Valid File{validCount === 1 ? "" : "s"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar Indicator */}
          {isProcessing && (
            <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#4B0082]">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {statusMessage || "Processing batch..."}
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
            <p style={{ fontSize: "0.75rem", color: "#6B7280", marginTop: 2 }}>Audit history of CSV and monthly AFCS uploads.</p>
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
                {["File Name", "Category", "Target Schema & Table(s)", "Rows", "Status", "Timestamp"].map((h) => (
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
                      {item.backupTable && (
                        <span className="block font-mono text-[0.7rem] text-gray-500">
                          + {item.targetSchema}.{item.backupTable}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 20px", fontSize: "0.78rem", color: "#374151", fontWeight: 500 }}>
                      {item.rowsCount != null ? item.rowsCount.toLocaleString() : "-"}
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
  const [userRole, setUserRole] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email || null);
      if (data.user) {
        const { data: profile } = await supabase
          .schema('iam')
          .from('users')
          .select('role')
          .eq('auth_user_id', data.user.id)
          .maybeSingle();
        setUserRole(profile?.role || null);
      }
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
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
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

      // Check role authorization first
      const { data: roleData } = await supabase.schema('iam').rpc('current_user_role');
      let effectiveRole = roleData;
      if (!effectiveRole && session.user) {
        const { data: profile } = await supabase
          .schema('iam')
          .from('users')
          .select('role')
          .eq('auth_user_id', session.user.id)
          .maybeSingle();
        effectiveRole = profile?.role;
      }

      const isSuperadmin = ['Superadmin', 'Super Administrator', 'SUPER ADMIN'].includes(effectiveRole);
      const isAuthorized = effectiveRole === 'Provision Officer' || isSuperadmin;

      if (!isAuthorized) {
        console.error("Role Error: Unauthorized role", effectiveRole);
        toast.error("Access Denied: Provision Officer or Superadmin role required.");
        await supabase.auth.signOut();
        navigate("/", { replace: true });
        return;
      }

      // Single Active Device Session Control Check (Exempt Superadmin from single-device concurrent lock)
      const localSessionToken = localStorage.getItem("active_session_token");
      const userEmail = session.user.email;

      if (userEmail && localSessionToken && !isSuperadmin) {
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

      const { data: uData, error: uError } = await supabase.schema('iam').from('users').select('*').order('created_at', { ascending: false });
      if (uError) console.error("Users Error:", uError);
      if (uData) setUsers(uData);

      const { data: aData, error: aError } = await supabase.schema('iam').from('audit_logs').select('*').order('created_at', { ascending: false });
      if (aError) console.error("Audit Logs Error:", aError);
      if (aData) setAuditLogs(aData);
      
      const todayStr = new Date().toLocaleDateString('en-CA');
      const { data: eData } = await supabase
        .schema('external')
        .from('events_consolidated')
        .select('*')
        .gte('event_date', todayStr)
        .order('event_date', { ascending: true })
        .order('station', { ascending: true })
        .limit(200);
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
      if (session?.user?.email) {
        const { data: userProfile } = await supabase.schema('iam').from('users').select('role').eq('auth_user_id', session.user.id).maybeSingle();
        const isSuperadmin = ['Superadmin', 'Super Administrator', 'SUPER ADMIN'].includes(userProfile?.role || '');
        if (localToken && !isSuperadmin) {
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
    const todayStr = new Date().toLocaleDateString('en-CA');
    const { data: eData, error: eError } = await supabase
      .schema('external')
      .from('events_consolidated')
      .select('*')
      .gte('event_date', todayStr)
      .order('event_date', { ascending: true })
      .order('station', { ascending: true })
      .limit(200);
    if (eError) {
      toast.error("Failed to refresh consolidated events");
    } else if (eData) {
      setScraperEvents(eData);
      toast.success("Consolidated events refreshed");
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
     toast.success("Triggered Re-sync of consolidated events.");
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
        className="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-3 shadow-[0_4px_16px_rgba(0,0,0,0.12)] relative z-10"
        style={{ background: "#4B0082" }}
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <img src={lrtLogo.src} alt="LRT-2 Logo" className="w-10 h-10 sm:w-14 sm:h-14 object-contain shrink-0" />
          <div className="min-w-0">
            <h1 className="text-white tracking-wide font-bold truncate leading-tight" style={{ fontSize: "1.25rem", letterSpacing: "0.02em" }}>Identity & Access Management</h1>
            <p className="text-[#D8BFD8] font-medium font-['Inter'] truncate" style={{ fontSize: "0.85rem", marginTop: "2px" }}>Central Administration & Data Operations</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Date: formatted same as Dashboard */}
          <div className="text-white font-medium font-['Inter'] whitespace-nowrap" style={{ fontSize: "0.95rem" }}>
            {new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}
          </div>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/25 border border-white/20 text-white transition-all shrink-0"
              title="Profile Menu"
            >
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2.5 w-64 rounded-xl bg-white shadow-[0_12px_36px_rgba(0,0,0,0.18)] border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="px-4 py-3.5 border-b border-gray-100 bg-slate-50/80">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                  Logged in as
                </p>
                <p className="text-sm font-bold text-gray-900 truncate mb-2" title={userEmail || 'User'}>
                  {userEmail || 'Loading...'}
                </p>
                {userRole && (() => {
                  const isSuper = userRole === 'Superadmin' || userRole === 'Super Administrator' || userRole === 'SUPER ADMIN';
                  const isPoAdmin = userRole === 'PO-ADMIN' || userRole === 'Provision Officer';
                  const isCco = userRole === 'Command Center Officer';
                  const displayRole = (isSuper || isPoAdmin) ? 'SUPER ADMIN' : userRole;
                  const roleBg = (isSuper || isPoAdmin) ? '#FEF3C7' : isCco ? '#EDE9FE' : '#E0F2FE';
                  const roleColor = (isSuper || isPoAdmin) ? '#B45309' : isCco ? '#4B0082' : '#0284C7';
                  const roleBorder = (isSuper || isPoAdmin) ? '#FDE68A' : isCco ? '#DDD6FE' : '#BAE6FD';

                  return (
                    <div className="flex items-center">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full whitespace-nowrap"
                        style={{
                          background: roleBg,
                          color: roleColor,
                          border: `1px solid ${roleBorder}`,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                        }}
                      >
                        {isSuper || isPoAdmin || isCco ? (
                          <Shield size={12} className="shrink-0" />
                        ) : (
                          <HardHat size={12} className="shrink-0" />
                        )}
                        {displayRole}
                      </span>
                    </div>
                  );
                })()}
              </div>
              
              <div className="p-1.5">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsPasswordModalOpen(true);
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-gray-700 font-medium rounded-lg hover:bg-purple-50 hover:text-[#4B0082] transition-colors"
                >
                  <Key className="w-4 h-4 text-gray-500" />
                  Change Password
                </button>
                
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setIsLogoutModalOpen(true);
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-red-600 font-medium rounded-lg hover:bg-red-50 transition-colors mt-0.5"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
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
                        target: "IAM Portal (Superadmin)",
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
                <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-[#4B0082] mt-0.5 shrink-0" />
                  <p className="text-xs text-purple-900 leading-relaxed font-medium">
                    Password must be at least 8 characters and include uppercase, lowercase, numbers, and symbols.
                  </p>
                </div>

                {passwordError && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <p className="text-red-700 text-sm">{passwordError}</p>
                  </div>
                )}
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">New Password</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full pl-4 pr-10 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-[#4B0082]/40 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Confirm New Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="w-full pl-4 pr-10 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-[#4B0082]/40 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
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
