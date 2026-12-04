"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { Eye, EyeOff, ShieldAlert, Lock, Mail } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setResetMsg("");
    setLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError) {
        setErrorMsg("Invalid email or password.");
        setLoading(false);
        return;
      }

      const userId = authData.user?.id;
      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("id, role, status")
        .or(`id.eq.${userId},email.eq.${email.trim()}`)
        .limit(1)
        .single();

      if (profileError || !profile) {
        setErrorMsg("User record not found in database.");
        setLoading(false);
        return;
      }

      const roleLower = String(profile.role || "").toLowerCase();
      if (roleLower !== "admin" && roleLower !== "super admin") {
        await supabase.auth.signOut();
        setErrorMsg("Access denied. Only for Admin.");
        setLoading(false);
        return;
      }

      router.push("/admin-dashboard");
    } catch {
      setErrorMsg("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg("");
    setResetMsg("");
    if (!email.trim()) {
      setErrorMsg("Enter your admin email first to reset password.");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin-login`,
    });

    if (error) {
      setErrorMsg(error.message);
    } else {
      setResetMsg("Password reset link sent to your email.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
        <div className="bg-red-950/70 border border-red-700/70 text-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 text-red-400" />
          <p className="text-sm font-semibold tracking-wide">
            Only for Admin, Not for Any Person
          </p>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white">ADONGO Admin Login</h1>
          <p className="text-xs text-slate-400">
            Authorized administrator access only
          </p>
        </div>

        {errorMsg && (
          <div className="bg-red-900/40 border border-red-600 text-red-200 text-sm rounded-lg px-3 py-2">
            {errorMsg}
          </div>
        )}

        {resetMsg && (
          <div className="bg-emerald-900/40 border border-emerald-600 text-emerald-200 text-sm rounded-lg px-3 py-2">
            {resetMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Admin Email / User ID
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="info@adongo.store"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle password visibility"
                className="text-slate-400 hover:text-white absolute right-3 top-1/2 -translate-y-1/2"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs text-amber-400 hover:text-amber-300 underline"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold py-2.5 rounded-lg text-sm transition"
          >
            {loading ? "Signing in..." : "Login as Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}