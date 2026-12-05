"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import {
  Video,
  Activity,
  Bell,
  LogOut,
  ArrowLeft,
  MapPin,
  CheckCircle2,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type ClientMenuKey = "add-video" | "monitoring";

interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  city: string | null;
  status: string | null;
  max_devices: number | null;
}

interface RickshawRow {
  id: string;
  device_id: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface VideoRow {
  id: string;
  video_code: string | null;
  client_id: string | null;
  shop_owner_name: string | null;
  shop_name: string | null;
  shop_category: string | null;
  email: string | null;
  phone_number: string | null;
  city: string | null;
  video_url: string | null;
  package_days: number | null;
  is_geo_reference: boolean | null;
  trigger_lat: number | null;
  trigger_lng: number | null;
  trigger_radius_m: number | null;
  status: string | null;
  expiry_date: string | null;
  created_at: string | null;
}

interface AdLogRow {
  id: string;
  rickshaw_id: string | null;
  video_id: string | null;
  played_at: string | null;
  latitude: number | null;
  longitude: number | null;
}

const PACKAGE_DAYS_OPTIONS = Array.from({ length: 52 }, (_, i) => (i + 1) * 7);
const RADIUS_OPTIONS = [200, 300, 500, 700, 1000, 2000];

async function fetchRoadName(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`
    );
    if (!res.ok) return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const data = await res.json();
    const addr = data?.address || {};
    return (
      addr.road ||
      addr.suburb ||
      addr.neighbourhood ||
      addr.city_district ||
      addr.city ||
      `${lat.toFixed(4)}, ${lng.toFixed(4)}`
    );
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

export default function ClientDashboardPage() {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState<ClientMenuKey>("add-video");
  const [clientUser, setClientUser] = useState<UserProfile | null>(null);
  const [currentTimestamp, setCurrentTimestamp] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const [myVideos, setMyVideos] = useState<VideoRow[]>([]);
  const [adLogs, setAdLogs] = useState<AdLogRow[]>([]);
  const [rickshaws, setRickshaws] = useState<RickshawRow[]>([]);

  // Add Video Form
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [generatedVideoCode, setGeneratedVideoCode] = useState("VID-001");
  const [generatedClientId, setGeneratedClientId] = useState("CLT-001");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const [videoForm, setVideoForm] = useState({
    city: "",
    shop_name: "",
    shop_owner_name: "",
    shop_category: "",
    email: "",
    phone_number: "",
    package_days: "7",
    is_geo_reference: true,
    trigger_lat: "23.1765",
    trigger_lng: "75.7885",
    trigger_radius_m: "500",
  });
  const [showMapPicker, setShowMapPicker] = useState(false);

  // Monitoring
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedVideoDetailId, setSelectedVideoDetailId] = useState<string | null>(null);
  const [roadNamesMap, setRoadNamesMap] = useState<Record<string, string>>({});

  const loadClientData = async (profile: UserProfile) => {
    setLoading(true);
    const emailFilter = (profile.email || "").trim();

    const [videoRes, logRes, rickRes] = await Promise.all([
      emailFilter
        ? supabase
            .from("videos")
            .select("*")
            .or(`client_id.eq.${profile.id},email.ilike.${emailFilter}`)
            .order("created_at", { ascending: false })
        : supabase
            .from("videos")
            .select("*")
            .eq("client_id", profile.id)
            .order("created_at", { ascending: false }),
      supabase.from("ad_logs").select("*"),
      supabase.from("rickshaws").select("id, device_id, latitude, longitude"),
    ]);

    if (videoRes.data) setMyVideos(videoRes.data as VideoRow[]);
    if (logRes.data) setAdLogs(logRes.data as AdLogRow[]);
    if (rickRes.data) setRickshaws(rickRes.data as RickshawRow[]);
    setLoading(false);
  };

  useEffect(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    setCurrentTimestamp(now.getTime());
    setStartDate(todayStr);
    setEndDate(todayStr);

    let activeProfileRef: UserProfile | null = null;

    const initSession = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;

      if (!authUser) {
        const { data: sampleClient } = await supabase
          .from("users")
          .select("*")
          .eq("role", "client")
          .limit(1)
          .single();

        if (sampleClient) {
          const p = sampleClient as UserProfile;
          activeProfileRef = p;
          setClientUser(p);
          setVideoForm((prev) => ({
            ...prev,
            city: p.city || "",
            shop_owner_name: p.name || "",
            email: p.email || "",
            phone_number: p.phone || "",
          }));
          await loadClientData(p);
        } else {
          setLoading(false);
        }
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("*")
        .or(`id.eq.${authUser.id},email.eq.${authUser.email}`)
        .limit(1)
        .single();

      if (profile) {
        const p = profile as UserProfile;
        activeProfileRef = p;
        setClientUser(p);
        setVideoForm((prev) => ({
          ...prev,
          city: p.city || "",
          shop_owner_name: p.name || "",
          email: p.email || "",
          phone_number: p.phone || "",
        }));
        await loadClientData(p);
      } else {
        setLoading(false);
      }
    };

    initSession();

    const autoRefresh = setInterval(() => {
      if (activeProfileRef) loadClientData(activeProfileRef);
    }, 120000);

    return () => clearInterval(autoRefresh);
  }, []);

  useEffect(() => {
    if (!selectedVideoDetailId) return;
    const logsForVid = adLogs.filter((l) => l.video_id === selectedVideoDetailId);
    logsForVid.slice(0, 15).forEach((lg) => {
      if (
        typeof lg.latitude === "number" &&
        typeof lg.longitude === "number" &&
        !roadNamesMap[lg.id]
      ) {
        fetchRoadName(lg.latitude, lg.longitude).then((road) => {
          setRoadNamesMap((prev) => ({ ...prev, [lg.id]: road }));
        });
      }
    });
  }, [selectedVideoDetailId, adLogs]);

  // Back & Sign Out Handlers
  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await supabase.auth.signOut();
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
      }
      router.push("/client-login");
    } catch (err) {
      console.error("Sign out error:", err);
      router.push("/client-login");
    } finally {
      setSigningOut(false);
    }
  };

  const handleVideoFileChange = (file: File | null) => {
    setVideoFile(file);
    const nextNum = String(myVideos.length + 1).padStart(4, "0");
    setGeneratedVideoCode(`VID-${nextNum}`);
    setGeneratedClientId(
      clientUser?.id ? `CLT-${clientUser.id.slice(0, 6).toUpperCase()}` : `CLT-${nextNum}`
    );
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitSuccess("");

    let uploadedUrl = videoFile ? `uploads/${videoFile.name}` : null;
    if (videoFile) {
      const filePath = `${Date.now()}-${videoFile.name.replace(/\s+/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("videos")
        .upload(filePath, videoFile);
      if (!uploadError) {
        const { data: pubData } = supabase.storage.from("videos").getPublicUrl(filePath);
        uploadedUrl = pubData.publicUrl;
      }
    }

    const pkgDays = Number(videoForm.package_days) || 7;
    const expiryDate = new Date(Date.now() + pkgDays * 86400000).toISOString();

    const { error } = await supabase.from("videos").insert({
      video_code: generatedVideoCode,
      client_id: generatedClientId,
      shop_owner_name: videoForm.shop_owner_name.trim(),
      shop_name: videoForm.shop_name.trim(),
      shop_category: videoForm.shop_category.trim(),
      email: (videoForm.email || clientUser?.email || "").trim(),
      phone_number: (videoForm.phone_number || clientUser?.phone || "").trim(),
      city: (videoForm.city || clientUser?.city || "").trim(),
      video_url: uploadedUrl,
      package_days: pkgDays,
      is_geo_reference: videoForm.is_geo_reference,
      trigger_lat: Number(videoForm.trigger_lat) || null,
      trigger_lng: Number(videoForm.trigger_lng) || null,
      trigger_radius_m: Number(videoForm.trigger_radius_m) || 500,
      status: "pending",
      expiry_date: expiryDate,
    });

    if (!error) {
      setVideoFile(null);
      setSubmitSuccess(
        "Your ad video and geo-fence settings have been submitted for Admin approval!"
      );
      if (clientUser) await loadClientData(clientUser);
    }
  };

  const myVideoIds = useMemo(() => new Set(myVideos.map((v) => v.id)), [myVideos]);

  const filteredLogs = useMemo(() => {
    return adLogs.filter((log) => {
      if (!log.video_id || !myVideoIds.has(log.video_id)) return false;
      if (!log.played_at || !startDate || !endDate) return true;
      const dateStr = new Date(log.played_at).toISOString().slice(0, 10);
      return dateStr >= startDate && dateStr <= endDate;
    });
  }, [adLogs, myVideoIds, startDate, endDate]);

  const expiringSoonVideos = useMemo(() => {
    if (!currentTimestamp) return [];
    const twoDaysMs = 2 * 86400000;
    return myVideos.filter((v) => {
      if (!v.expiry_date) return false;
      const exp = new Date(v.expiry_date).getTime();
      return exp >= currentTimestamp && exp - currentTimestamp <= twoDaysMs;
    });
  }, [myVideos, currentTimestamp]);

  const setOneDayTodayRange = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setStartDate(todayStr);
    setEndDate(todayStr);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Left Sidebar (2 Menus + Back & Sign Out) */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="px-2 py-2 border-b border-slate-800">
            <h2 className="text-lg font-bold text-amber-400">ADONGO CLIENT</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {clientUser?.name || "Advertiser Account"}
            </p>
            <p className="text-xs text-sky-400">
              City: {clientUser?.city || "Assigned City"}
            </p>
          </div>

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveMenu("add-video")}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                activeMenu === "add-video"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Video className="w-4 h-4" />
              <span>1. Add Video / Geo-Fence</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenu("monitoring")}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                activeMenu === "monitoring"
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>2. Monitoring</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Bottom Controls: Back & Sign Out */}
        <div className="mt-6 pt-3 border-t border-slate-800 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 rounded-lg text-xs font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white py-2 rounded-lg text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 space-y-6 overflow-y-auto">
        {/* Top Action Bar with Back & Sign Out */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <span className="text-sm font-semibold text-amber-400">
              {activeMenu === "add-video" ? "1. Add Video / Geo-Fence" : "2. Monitoring"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        </div>

        {loading && (
          <div className="text-sm text-amber-300">Loading Client Portal...</div>
        )}

        {/* MENU 1: ADD VIDEO & GEO-FENCE */}
        {activeMenu === "add-video" && (
          <section className="space-y-5">
            <form
              onSubmit={handleSaveVideo}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-amber-400">
                  Upload Video Ad & Configure Geo-Fence
                </h3>
                <div className="text-xs font-mono bg-slate-950 border border-slate-700 px-3 py-1 rounded-lg">
                  Video ID: <span className="text-amber-300">{generatedVideoCode}</span> |
                  Client ID: <span className="text-emerald-300">{generatedClientId}</span>
                </div>
              </div>

              {submitSuccess && (
                <div className="bg-emerald-950/70 border border-emerald-600 text-emerald-200 text-xs rounded-lg p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{submitSuccess}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => handleVideoFileChange(e.target.files?.[0] || null)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={videoForm.city}
                  onChange={(e) => setVideoForm({ ...videoForm, city: e.target.value })}
                  placeholder="City"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={videoForm.shop_name}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, shop_name: e.target.value })
                  }
                  placeholder="Shop / Brand Name"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={videoForm.shop_owner_name}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, shop_owner_name: e.target.value })
                  }
                  placeholder="Shop Owner Name"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={videoForm.shop_category}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, shop_category: e.target.value })
                  }
                  placeholder="Business Category"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={videoForm.phone_number}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, phone_number: e.target.value })
                  }
                  placeholder="Contact Number"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={videoForm.package_days}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, package_days: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  {PACKAGE_DAYS_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      Package Duration: {d} Days
                    </option>
                  ))}
                </select>
              </div>

              {/* Geo-Fence Settings */}
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={videoForm.is_geo_reference}
                      onChange={(e) =>
                        setVideoForm({
                          ...videoForm,
                          is_geo_reference: e.target.checked,
                        })
                      }
                    />
                    Enable Geo-Fence Trigger (Plays in AddonGo Player inside selected radius)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowMapPicker((prev) => !prev)}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 px-3 py-1.5 rounded-lg flex items-center gap-1"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    {showMapPicker ? "Hide Map Link" : "Verify Shop Pin on Map"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={videoForm.trigger_lat}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, trigger_lat: e.target.value })
                    }
                    placeholder="Latitude"
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    value={videoForm.trigger_lng}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, trigger_lng: e.target.value })
                    }
                    placeholder="Longitude"
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <select
                    value={videoForm.trigger_radius_m}
                    onChange={(e) =>
                      setVideoForm({ ...videoForm, trigger_radius_m: e.target.value })
                    }
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm"
                  >
                    {RADIUS_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        Trigger Radius: {m >= 1000 ? `${m / 1000} km` : `${m} m`}
                      </option>
                    ))}
                  </select>
                </div>

                {showMapPicker && (
                  <div className="text-xs text-slate-300 bg-slate-900 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                    <span>
                      Selected Coordinates: {videoForm.trigger_lat}, {videoForm.trigger_lng}
                    </span>
                    <a
                      href={`https://www.google.com/maps?q=${videoForm.trigger_lat},${videoForm.trigger_lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-400 underline"
                    >
                      Open in Google Maps
                    </a>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Upload & Submit Video
              </button>
            </form>

            {/* My Uploaded Videos List */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <h3 className="font-semibold text-amber-400">My Submitted Videos</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                    <tr>
                      <th className="p-3">Video ID</th>
                      <th className="p-3">Shop Name</th>
                      <th className="p-3">Package</th>
                      <th className="p-3">Geo-Fence</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Expiry Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {myVideos.map((v) => (
                      <tr key={v.id}>
                        <td className="p-3 font-mono text-amber-300">{v.video_code || "-"}</td>
                        <td className="p-3">{v.shop_name || "-"}</td>
                        <td className="p-3">{v.package_days ?? 7} Days</td>
                        <td className="p-3 text-xs">
                          {v.is_geo_reference
                            ? `${v.trigger_radius_m ?? 500}m (${v.trigger_lat}, ${v.trigger_lng})`
                            : "Standard Rotation"}
                        </td>
                        <td className="p-3 capitalize text-xs">{v.status || "pending"}</td>
                        <td className="p-3 text-xs">
                          {v.expiry_date
                            ? new Date(v.expiry_date).toLocaleDateString()
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* MENU 2: MONITORING (Only Client's Own Ads, Road List & Screen Map) */}
        {activeMenu === "monitoring" && (
          <section className="space-y-4">
            {expiringSoonVideos.length > 0 && (
              <div className="bg-amber-950/60 border border-amber-600/70 text-amber-200 rounded-xl p-3 flex items-center gap-2 text-xs">
                <Bell className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Package Expiry Reminder (Within 2 Days):{" "}
                  {expiringSoonVideos
                    .map((v) => `${v.video_code || v.id.slice(0, 6)} (${v.shop_name || "Ad"})`)
                    .join(", ")}
                </span>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-amber-400">
                  My Ad Playback, Road List & Screen Map
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={setOneDayTodayRange}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg"
                  >
                    1 Day (Today)
                  </button>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                    <tr>
                      <th className="p-3">Video ID</th>
                      <th className="p-3">Shop Name</th>
                      <th className="p-3">Active Screens</th>
                      <th className="p-3">Plays in Selected Dates</th>
                      <th className="p-3">Total Plays</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {myVideos.map((v) => {
                      const rangeLogs = filteredLogs.filter((l) => l.video_id === v.id);
                      const totalLogs = adLogs.filter((l) => l.video_id === v.id);
                      const uniqueScreens = new Set(
                        rangeLogs.map((l) => l.rickshaw_id).filter(Boolean)
                      ).size;

                      return (
                        <tr
                          key={v.id}
                          onClick={() => setSelectedVideoDetailId(v.id)}
                          className="hover:bg-slate-800/50 cursor-pointer"
                        >
                          <td className="p-3 font-mono text-amber-300 underline">
                            {v.video_code || "-"}
                          </td>
                          <td className="p-3">{v.shop_name || "-"}</td>
                          <td className="p-3">{uniqueScreens}</td>
                          <td className="p-3 font-semibold">{rangeLogs.length}</td>
                          <td className="p-3 text-slate-300">{totalLogs.length}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {selectedVideoDetailId && (() => {
                const vid = myVideos.find((x) => x.id === selectedVideoDetailId);
                const logsForVid = filteredLogs.filter(
                  (l) => l.video_id === selectedVideoDetailId
                );
                const activeScreenIds = new Set(
                  logsForVid.map((l) => l.rickshaw_id).filter(Boolean)
                );
                const activeDevicesList = rickshaws.filter((r) => activeScreenIds.has(r.id));

                const locationCounts: Record<string, { count: number; lat: number; lng: number }> = {};
                logsForVid.forEach((lg) => {
                  const key =
                    roadNamesMap[lg.id] ||
                    (typeof lg.latitude === "number" && typeof lg.longitude === "number"
                      ? `${lg.latitude.toFixed(4)}, ${lg.longitude.toFixed(4)}`
                      : "Unknown Area");
                  if (!locationCounts[key]) {
                    locationCounts[key] = {
                      count: 0,
                      lat: lg.latitude ?? 23.1765,
                      lng: lg.longitude ?? 75.7885,
                    };
                  }
                  locationCounts[key].count += 1;
                });

                const sampleLog = logsForVid[0];
                const mapLat = sampleLog?.latitude ?? vid?.trigger_lat ?? 23.1765;
                const mapLng = sampleLog?.longitude ?? vid?.trigger_lng ?? 75.7885;
                const bbox = `${mapLng - 0.02}%2C${mapLat - 0.02}%2C${mapLng + 0.02}%2C${mapLat + 0.02}`;

                return (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-amber-400 text-sm">
                          My Screen & Location Proof-of-Play ({vid?.video_code || "-"})
                        </h4>
                        <p className="text-slate-400">
                          Active Screens: {activeScreenIds.size} • Plays ({startDate} to {endDate}):{" "}
                          {logsForVid.length}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedVideoDetailId(null)}
                        className="text-slate-400 hover:text-white"
                      >
                        Close
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 max-h-60 overflow-y-auto">
                        <div className="font-semibold text-slate-200">
                          Roads & Locations Where Your Ad Played:
                        </div>
                        {Object.keys(locationCounts).length === 0 ? (
                          <p className="text-slate-400">
                            No play logs in selected date range.
                          </p>
                        ) : (
                          Object.entries(locationCounts).map(([locName, info]) => (
                            <div
                              key={locName}
                              className="flex items-center justify-between py-1.5 border-b border-slate-800"
                            >
                              <span>
                                <MapPin className="w-3.5 h-3.5 inline text-amber-400 mr-1" />
                                {locName}
                              </span>
                              <span className="font-mono text-emerald-300 font-semibold">
                                {info.count} Plays
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="h-52 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                          <iframe
                            title="My Ad Screens Map"
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${mapLat}%2C${mapLng}`}
                            className="w-full h-full border-0"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeDevicesList.map((dev) => (
                            <a
                              key={dev.id}
                              href={`https://www.google.com/maps?q=${dev.latitude ?? mapLat},${dev.longitude ?? mapLng}`}
                              target="_blank"
                              rel="noreferrer"
                              className="bg-slate-900 border border-slate-700 px-2.5 py-1 rounded text-amber-300 hover:bg-slate-800"
                            >
                              Screen {dev.device_id || dev.id.slice(0, 6)} on Map ↗
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}