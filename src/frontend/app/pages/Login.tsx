import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  Eye,
  EyeOff,
  Shield,
  AlertCircle,
  Loader2,
} from "lucide-react";
import newLrtLogo from "../../imports/iam-portal-logo.png";
import { supabase } from "../../../backend/supabase";

const BG_IMAGE =
  "https://images.unsplash.com/photo-1665148522404-14fd426c2e50?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxMUlQlMjBMaW5lJTIwMiUyMHN0YXRpb24lMjBwbGF0Zm9ybSUyMGFuZCUyMHRyYWNrc3xlbnwxfHx8fDE3NzY2MTQ5OTV8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral";

// Shake keyframes via inline style animation
const shakeKeyframes = `
@keyframes shake {
  0%   { transform: translateX(0); }
  12%  { transform: translateX(-8px); }
  25%  { transform: translateX(8px); }
  37%  { transform: translateX(-8px); }
  50%  { transform: translateX(6px); }
  62%  { transform: translateX(-4px); }
  75%  { transform: translateX(4px); }
  87%  { transform: translateX(-2px); }
  100% { transform: translateX(0); }
}
.shake { animation: shake 0.45s ease-in-out; }
`;

function ParticleBackground() {
  const particles = Array.from({ length: 40 }).map((_, i) => ({
    id: i,
    size: Math.random() * 4 + 1,
    left: Math.random() * 100,
    top: Math.random() * 100,
    duration: Math.random() * 20 + 10,
    delay: Math.random() * 5,
  }));

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-white opacity-30"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            top: `${p.top}%`,
          }}
          animate={{
            y: [0, -1000],
            x: [0, Math.random() * 100 - 50],
            opacity: [0, 0.6, 0],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shaking, setShaking] = useState(false);

  // Forgot password states
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');
    setForgotLoading(true);

    try {
      const inputIdentifier = forgotEmail.trim();

      // Pre-validate application RBAC permissions via secure RPC
      const { data: permCheck } = await supabase
        .schema('iam')
        .rpc('validate_forgot_password_permission', {
          p_identifier: inputIdentifier,
          p_app: 'iam'
        });

      if (permCheck && !permCheck.allowed) {
        setForgotError(permCheck.error || 'Access Denied: Only System Administrators can reset their password on the IAM Portal.');
        setForgotLoading(false);
        return;
      }

      const emailToSend = permCheck?.email || inputIdentifier;

      const { data, error } = await supabase.functions.invoke('send-email', {
        body: { type: 'forgot-password', email: emailToSend, client: 'iam' }
      });

      if (error) {
        let errorMsg = 'Failed to reset password';
        try {
          if (error.context && typeof error.context.json === 'function') {
            const errJson = await error.context.json();
            if (errJson?.error) errorMsg = errJson.error;
          } else if (error.message) {
            errorMsg = error.message;
          }
        } catch (_) {
          if (error.message) errorMsg = error.message;
        }
        setForgotError(errorMsg);
      } else if (data && data.error) {
        setForgotError(data.error);
      } else {
        setForgotSuccess(`Temporary password sent to ${emailToSend}. Please check your inbox.`);
      }
    } catch (err: any) {
      setForgotError(err?.message || 'An unexpected error occurred.');
    } finally {
      setForgotLoading(false);
    }
  };

  useEffect(() => {
    // 1. Restore email if remembered
    const isRemembered = localStorage.getItem('rememberMe') === 'true';
    setRememberMe(isRemembered);
    if (isRemembered) {
      const savedEmail = localStorage.getItem('rememberedEmail');
      if (savedEmail) {
        setEmail(savedEmail);
      }
    }

    // 2. Check if already logged in via persistent session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        sessionStorage.setItem("isAuthenticated", "true");
        navigate("/iam-portal");
      }
    });
  }, [navigate]);

  const triggerShake = () => {
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
  };

  const handleSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (loading) return;
      setError("");
      setLoading(true);

      if (email.trim() && password.trim()) {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

        if (authError) {
          setLoading(false);
          setError(authError.message);
          triggerShake();
        } else {
          const userIdentifier = authData.user?.id || authData.user?.email || email.trim();

          // Single Active Device Check: Hard block if account is active on another device
          const { data: canLogin } = await supabase.schema('iam').rpc('can_account_login', {
            p_user_id: userIdentifier
          });

          if (canLogin && canLogin.allowed === false) {
            await supabase.auth.signOut();
            setLoading(false);
            setError(canLogin.message || 'Account is currently active on another device. Please log out from the active device before signing in here.');
            triggerShake();
            return;
          }

          if (rememberMe) {
            localStorage.setItem('rememberedEmail', email.trim());
          } else {
            localStorage.removeItem('rememberedEmail');
          }

          // Role Verification Guard
          const { data: profileData, error: profileError } = await supabase
            .schema('iam')
            .from('users')
            .select('role, status')
            .eq('auth_user_id', authData.user.id)
            .single();

          if (profileError || !profileData) {
            setLoading(false);
            setError("Failed to verify administrative permissions.");
            triggerShake();
            await supabase.auth.signOut();
            return;
          }

          if (profileData.status === 'suspended') {
            setLoading(false);
            setError("Account is suspended.");
            triggerShake();
            await supabase.auth.signOut();
            return;
          }

          const isSuper = ['Superadmin', 'Super Administrator', 'SUPER ADMIN', 'PO-ADMIN'].includes(profileData.role);
          const isAllowed = isSuper || profileData.role === 'Provision Officer';

          if (!isAllowed) {
            setLoading(false);
            setError(`Unauthorized role: ${profileData.role}. Only System Administrators may access the IAM Portal.`);
            triggerShake();
            await supabase.auth.signOut();
            return;
          }

          // Single Active Device Session Control
          const sessionToken = crypto.randomUUID();
          localStorage.setItem("active_session_token", sessionToken);
          localStorage.setItem("active_user_identity", userIdentifier);

          try {
            await supabase.schema('iam').rpc('register_login_session', {
              p_user_id: userIdentifier,
              p_session_token: sessionToken
            });

            // Record Admin Login in System Audit Logs
            await supabase.schema('iam').from('audit_logs').insert({
              actor_username: email.trim(),
              action: "System Login",
              target: isSuper ? "IAM Portal (Superadmin)" : "IAM Portal (Superadmin)",
              result: "success"
            });
          } catch (err) {
            console.error("Failed to register session / audit log:", err);
          }

          sessionStorage.setItem("isAuthenticated", "true");
          navigate("/iam-portal");
        }
      } else {
        setLoading(false);
        setError("Please enter both email and password.");
        triggerShake();
      }
    },
    [email, password, loading, navigate]
  );

  return (
    <>
      <style>{shakeKeyframes}</style>
      <div
        className="relative min-h-screen w-full flex flex-col items-center justify-center overflow-hidden"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        {/* ── Background Image ── */}
        <div
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('${BG_IMAGE}')` }}
        />

        {/* ── Gradient Overlay ── */}
        <div
          className="absolute inset-0 z-0"
          style={{
            background:
              "linear-gradient(135deg, rgba(26,0,58,0.92) 0%, rgba(75,0,130,0.85) 50%, rgba(45,0,87,0.92) 100%)",
          }}
        />

        {/* ── Content ── */}
        <div className="relative z-10 flex flex-col items-center w-full px-4 py-10 gap-8">

          {/* ── Top Branding ── */}
          <motion.div
            className="flex flex-col items-center gap-3 text-center"
            initial={{ opacity: 0, y: -32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          >
            {/* Logo + Title */}
            <div className="flex items-center w-full max-w-[28rem] mb-1 pl-1">
              {/* Literal logo only, no container */}
              <img
                src={newLrtLogo.src}
                alt="LRT-2 Logo"
                style={{
                  width: 96,
                  height: 96,
                  objectFit: "contain",
                  filter: "brightness(1.5) contrast(1.1) drop-shadow(0 4px 8px rgba(0,0,0,0.4))",
                  marginRight: "-0.75rem",
                }}
                className="flex-shrink-0"
              />

              {/* Title & subtitle */}
              <div className="flex flex-col text-left justify-center ml-5">
                <p
                  className="text-white tracking-wider m-0"
                  style={{ fontWeight: 800, fontSize: "1.5rem", letterSpacing: "0.05em", lineHeight: 1.2 }}
                >
                  I.A.M PORTAL
                </p>
                <p
                  className="tracking-wide m-0 mt-1"
                  style={{
                    color: "rgba(216,191,216,0.9)",
                    fontSize: "0.85rem",
                    fontWeight: 500,
                    letterSpacing: "0.03em"
                  }}
                >
                  Central Administration & Data Operations
                </p>
              </div>
            </div>


          </motion.div>

          {/* ── Login Card ── */}
          <motion.div
            className={`w-full max-w-md bg-white overflow-hidden ${shaking ? "shake" : ""}`}
            style={{
              borderRadius: "16px",
              boxShadow: "0 24px 64px rgba(0,0,0,0.35)",
            }}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut", delay: 0.15 }}
          >
            {/* Card Header */}
            <div
              className="px-8 py-6"
              style={{ background: "#4B0082" }}
            >
              <h2
                className="text-white"
                style={{ fontWeight: 700, fontSize: "1.05rem" }}
              >
                System Administrator Login
              </h2>
              <p style={{ color: "#D8BFD8", fontSize: "0.78rem", marginTop: 4 }}>
                Enter administrative credentials to provision and manage personnel access
              </p>
            </div>

            {/* Card Body */}
            <div className="px-8 py-7 flex flex-col gap-5">

              {/* Error Alert */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    className="flex items-start gap-3 px-4 py-3.5"
                    style={{
                      background: "#FEF2F2",
                      border: "1px solid #FCA5A5",
                      borderRadius: "12px",
                      boxShadow: "0 2px 6px rgba(220,38,38,0.08)"
                    }}
                    initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                    animate={{ opacity: 1, height: "auto", marginBottom: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <AlertCircle
                      size={18}
                      className="text-red-600 flex-shrink-0 mt-0.5"
                    />
                    <div className="flex flex-col text-left">
                      <p style={{ fontSize: "0.78rem", fontWeight: 700, color: "#991B1B", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                        Access Blocked
                      </p>
                      <p style={{ fontSize: "0.82rem", color: "#7F1D1D", fontWeight: 500, lineHeight: 1.45, marginTop: 2 }}>
                        {error}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5" autoComplete="on">
                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="email"
                    className="text-gray-700"
                    style={{ fontSize: "0.82rem", fontWeight: 600 }}
                  >
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Enter admin email"
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      background: "#FAFAFA",
                      border: "1px solid #D1D1D6",
                      borderRadius: "8px",
                      padding: "10px 14px",
                      fontSize: "0.85rem",
                      color: "#111",
                      outline: "none",
                      transition: "border-color 0.2s, box-shadow 0.2s",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#4B0082";
                      e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.15)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "#D1D1D6";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>

                {/* Password */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="password"
                    className="text-gray-700"
                    style={{ fontSize: "0.82rem", fontWeight: 600 }}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      style={{
                        fontFamily: "'Inter', sans-serif",
                        background: "#FAFAFA",
                        border: "1px solid #D1D1D6",
                        borderRadius: "8px",
                        padding: "10px 42px 10px 14px",
                        fontSize: "0.85rem",
                        color: "#111",
                        outline: "none",
                        width: "100%",
                        transition: "border-color 0.2s, box-shadow 0.2s",
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = "#4B0082";
                        e.target.style.boxShadow = "0 0 0 3px rgba(75,0,130,0.15)";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = "#D1D1D6";
                        e.target.style.boxShadow = "none";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#4B0082] transition-colors"
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Remember me + Forgot password */}
                <div className="flex items-center justify-between">
                  <label
                    className="flex items-center gap-2 cursor-pointer select-none"
                    style={{ fontSize: "0.8rem", color: "#374151" }}
                  >
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setRememberMe(checked);
                        if (checked) {
                          localStorage.setItem('rememberMe', 'true');
                        } else {
                          localStorage.removeItem('rememberMe');
                        }
                      }}
                      className="w-4 h-4 rounded accent-[#4B0082]"
                      style={{ accentColor: "#4B0082" }}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="hover:underline"
                    style={{
                      fontSize: "0.8rem",
                      color: "#4B0082",
                      fontWeight: 500,
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      setShowForgotPassword(true);
                      setForgotError('');
                      setForgotSuccess('');
                      setForgotEmail('');
                    }}
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 text-white transition-all"
                  style={{
                    background: loading ? "#7c3aed" : "#4B0082",
                    borderRadius: "8px",
                    padding: "12px 20px",
                    fontSize: "0.88rem",
                    fontWeight: 700,
                    fontFamily: "'Inter', sans-serif",
                    border: "none",
                    cursor: loading ? "not-allowed" : "pointer",
                    boxShadow: loading
                      ? "0 4px 20px rgba(75,0,130,0.25)"
                      : "0 4px 20px rgba(75,0,130,0.45)",
                    transition: "background 0.2s, box-shadow 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.background = "#3d006a";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.background = "#4B0082";
                    }
                  }}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Authenticating...
                    </>
                  ) : (
                    <>
                      <Shield size={16} />
                      Access I.A.M Portal
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>

          {/* Footer */}
          <motion.p
            className="text-center"
            style={{ color: "rgba(216,191,216,0.60)", fontSize: "0.7rem" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.5 }}
          >© 2026 CJMN Technologies</motion.p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowForgotPassword(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full z-10"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Reset Password</h2>
              <p className="text-gray-600 mb-6 text-sm">
                Enter your registered System Administrator email address. We'll send you a secure temporary password.
              </p>

              <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
                {forgotError && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <p className="text-red-700 text-sm">{forgotError}</p>
                  </div>
                )}
                {forgotSuccess && (
                  <div className="flex items-start gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <Shield className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                    <p className="text-green-700 text-sm">{forgotSuccess}</p>
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="forgotEmail" className="text-[#2F2F2F] text-sm font-semibold">Email Address</label>
                  <input
                    id="forgotEmail"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="w-full px-4 py-3 rounded-lg border border-[#D1D1D6] bg-[#FAFAFA] text-[#2F2F2F] outline-none focus:ring-2 focus:ring-[#4B0082]/40 focus:border-[#4B0082] transition-all text-sm"
                  />
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 bg-[#4B0082] text-white rounded-lg text-sm font-semibold shadow-md hover:bg-[#3a0066] active:bg-[#2d004f] disabled:opacity-70 flex items-center gap-2 cursor-pointer"
                  >
                    {forgotLoading ? (
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    ) : null}
                    {forgotLoading ? 'Processing...' : 'Send Temp Password'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
