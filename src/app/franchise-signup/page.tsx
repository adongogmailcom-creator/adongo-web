"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import {
  Store,
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  ArrowLeft,
  CheckCircle2,
  FileText,
  X,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const FRANCHISE_TERMS_TEXT = `
1. Prohibited / Obscene Content & Full Liability:
Uploading, publishing, or playing any obscene, objectionable, violent, defamatory, misleading, or illegal advertisement/video on ADONGO screens is strictly prohibited. The concerned Franchise Partner and Client shall be solely and fully responsible. ADONGO / Admin bears zero responsibility or liability, and legal/statutory action may be initiated in case of any violation.

2. Authorized Usage, Account Lock & Block:
All sign-up details and documents submitted must be true and accurate. ADONGO reserves the right to block or lock the Franchise panel or connected devices without prior notice if pending dues, policy breaches, or agreement violations occur.

3. Approved Devices, City Area & Kiosk Security:
Franchise Partners may operate only within the device count and city/kilometer area approved by Admin. Adding extra devices or expanding area requires prior request and Admin approval. Tampering with Kiosk lock mode, PIN, or security controls is strictly prohibited.

4. Geo-Fence, Package Validity & Slot Rules:
Ad campaigns run as per approved package duration (in multiples of 7 days) and automatically expire upon completion. Geo-fenced ads trigger at slot #6 in the playlist when a vehicle enters the selected radius.

5. Payments, Approval & Enforcement:
Franchise access becomes active only after Admin verification and approval. Applicable fees, dues, and legal remedies apply in accordance with ADONGO policies and Indian law.
`.trim();

export default function FranchiseSignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [requestedDevices, setRequestedDevices] = useState("5");
  const [requestedAreaKm, setRequestedAreaKm] = useState("10");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/franchise-login");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!acceptedTerms) {
      setErrorMsg("Please read and accept the Franchise Partner Terms & Conditions first.");
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });

      if (authError) {
        setErrorMsg(authError.message || "Unable to create account.");
        setLoading(false);
        return;
      }

      const authUserId = authData.user?.id;

      const { data: createdUser, error: userInsertError } = await supabase
        .from("users")
        .insert({
          ...(authUserId ? { id: authUserId } : {}),
          name: name.trim(),
          email: cleanEmail,
          phone: phone.trim(),
          role: "franchise",
          city: city.trim(),
          status: "pending",
          max_devices: 0,
          area_radius_km: 0,
          kyc_verified: false,
        })
        .select("id")
        .single();

      if (userInsertError) {
        setErrorMsg(userInsertError.message || "Failed to save franchise profile.");
        setLoading(false);
        return;
      }

      if (createdUser?.id) {
        await supabase.from("approval_requests").insert({
          user_id: createdUser.id,
          request_type: "signup_franchise",
          requested_value: `${requestedDevices} Devices, ${requestedAreaKm} km Area (${city.trim()})`,
          status: "pending",
        });
      }

      setSuccessMsg(
        "Your Franchise application has been submitted! Once Admin approves your request, you can log in."
      );
      setName("");
      setEmail("");
      setPhone("");
      setCity("");
      setPassword("");
      setAcceptedTerms(false);
    } catch {
      setErrorMsg("Something went wrong during sign up. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <span className="text-xs font-mono text-amber-400">ADONGO.STORE</span>
        </div>

        <div className="bg-amber-950/50 border border-amber-700/60 text-amber-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <Store className="w-5 h-5 shrink-0 text-amber-400" />
          <div>
            <h1 className="text-lg font-bold text-white">New Franchise Sign Up</h1>
            <p className="text-xs text-amber-200/80">
              Apply for city-level auto-rickshaw DOOH screen franchise
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-900/40 border border-red-600 text-red-200 text-sm rounded-lg px-3 py-2">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-950/70 border border-emerald-600 text-emerald-200 text-sm rounded-lg px-4 py-3 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400 mt-0.5" />
            <div className="space-y-2">
              <p>{successMsg}</p>
              <button
                type="button"
                onClick={() => router.push("/franchise-login")}
                className="text-xs underline text-emerald-300 font-semibold"
              >
                Go to Franchise Login Page
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Applicant Name"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                City
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Ujjain"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Email ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="partner@example.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Initial Devices
              </label>
              <input
                type="number"
                min={1}
                value={requestedDevices}
                onChange={(e) => setRequestedDevices(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Area Radius (km)
              </label>
              <input
                type="number"
                min={1}
                value={requestedAreaKm}
                onChange={(e) => setRequestedAreaKm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I have read and agree to the{" "}
                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="text-amber-400 hover:text-amber-300 font-semibold underline"
                >
                  Franchise Partner Terms & Conditions
                </button>
                .
              </span>
            </label>
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 underline"
            >
              <FileText className="w-3.5 h-3.5" /> Read Full Terms & Conditions Before Accepting
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold py-2.5 rounded-lg text-sm transition"
          >
            {loading ? "Submitting Application..." : "Submit Franchise Sign Up"}
          </button>
        </form>
      </div>

      {/* Full Terms & Conditions Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-xl w-full max-h-[85vh] flex flex-col justify-between space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-base font-bold text-amber-400 flex items-center gap-2">
                <FileText className="w-4 h-4" /> ADONGO Franchise Terms & Conditions
              </h2>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto pr-1 text-xs text-slate-200 whitespace-pre-line leading-relaxed space-y-2">
              {FRANCHISE_TERMS_TEXT}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setShowTermsModal(false);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
              >
                I Read & Accept Terms
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}