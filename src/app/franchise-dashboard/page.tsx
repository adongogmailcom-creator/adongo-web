"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import {
  Cpu,
  Layers,
  Video,
  Megaphone,
  Activity,
  LogOut,
  ArrowLeft,
  PlusCircle,
  MapPin,
  RefreshCw,
  X,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type FranchiseMenuKey =
  | "device-configure"
  | "groups"
  | "add-video"
  | "campaigns"
  | "monitoring";

interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  city: string | null;
  status: string | null;
  max_devices: number | null;
  area_radius_km: number | null;
}

interface RickshawRow {
  id: string;
  device_id: string | null;
  vehicle_number: string | null;
  city: string | null;
  driver_name: string | null;
  driver_phone_number: string | null;
  franchise_id: string | null;
  is_online: boolean | null;
  battery_percentage: number | null;
  wifi_on: boolean | null;
  battery_on: boolean | null;
  kiosk_pin: string | null;
  latitude: number | null;
  longitude: number | null;
  last_active: string | null;
}

interface GroupRow {
  id: string;
  name: string;
  city: string | null;
  franchise_id: string | null;
}

interface GroupDeviceRow {
  group_id: string;
  rickshaw_id: string;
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

export default function FranchiseDashboardPage() {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState<FranchiseMenuKey>("device-configure");
  const [franchiseUser, setFranchiseUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingDevice, setRefreshingDevice] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [rickshaws, setRickshaws] = useState<RickshawRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [groupDevices, setGroupDevices] = useState<GroupDeviceRow[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [adLogs, setAdLogs] = useState<AdLogRow[]>([]);

  // Device Configure
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [selectedDeviceRoadName, setSelectedDeviceRoadName] = useState<string>("");
  const [pinInput, setPinInput] = useState("");
  const [requestMsg, setRequestMsg] = useState("");

  // Groups
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedDeviceIdsForGroup, setSelectedDeviceIdsForGroup] = useState<string[]>([]);

  // Add Video
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [generatedVideoCode, setGeneratedVideoCode] = useState("VID-001");
  const [generatedClientId, setGeneratedClientId] = useState("CLT-001");
  const [videoForm, setVideoForm] = useState({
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

  // Campaigns
  const [selectedVideoIdsForCampaign, setSelectedVideoIdsForCampaign] = useState<string[]>([]);
  const [campaignTargetType, setCampaignTargetType] = useState<"city" | "group" | "device">(
    "city"
  );
  const [campaignTargetId, setCampaignTargetId] = useState("");
  const [campaignMsg, setCampaignMsg] = useState("");

  // Monitoring
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedClientDetailId, setSelectedClientDetailId] = useState<string | null>(null);
  const [roadNamesMap, setRoadNamesMap] = useState<Record<string, string>>({});

  const selectedDevice = useMemo(
    () => rickshaws.find((r) => r.id === selectedDeviceId) || null,
    [rickshaws, selectedDeviceId]
  );

  const loadFranchiseData = async (profile?: UserProfile | null) => {
    setLoading(true);
    const activeProfile = profile ?? franchiseUser;
    const cityFilter = (activeProfile?.city || "").trim();

    const [rickRes, grpRes, grpDevRes, vidRes, logRes] = await Promise.all([
      cityFilter
        ? supabase.from("rickshaws").select("*").ilike("city", cityFilter)
        : supabase.from("rickshaws").select("*"),
      cityFilter
        ? supabase.from("groups").select("*").ilike("city", cityFilter)
        : supabase.from("groups").select("*"),
      supabase.from("group_devices").select("*"),
      cityFilter
        ? supabase.from("videos").select("*").ilike("city", cityFilter)
        : supabase.from("videos").select("*"),
      supabase.from("ad_logs").select("*"),
    ]);

    if (rickRes.data) setRickshaws(rickRes.data as RickshawRow[]);
    if (grpRes.data) setGroups(grpRes.data as GroupRow[]);
    if (grpDevRes.data) setGroupDevices(grpDevRes.data as GroupDeviceRow[]);
    if (vidRes.data) setVideos(vidRes.data as VideoRow[]);
    if (logRes.data) setAdLogs(logRes.data as AdLogRow[]);
    setLoading(false);
  };

  useEffect(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    setStartDate(todayStr);
    setEndDate(todayStr);

    let activeProfileRef: UserProfile | null = null;

    const initSession = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;

      if (!authUser) {
        const { data: sampleFranchise } = await supabase
          .from("users")
          .select("*")
          .eq("role", "franchise")
          .limit(1)
          .single();

        if (sampleFranchise) {
          activeProfileRef = sampleFranchise as UserProfile;
          setFranchiseUser(activeProfileRef);
          await loadFranchiseData(activeProfileRef);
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
        activeProfileRef = profile as UserProfile;
        setFranchiseUser(activeProfileRef);
        await loadFranchiseData(activeProfileRef);
      } else {
        setLoading(false);
      }
    };

    initSession();

    // Auto-refresh every 2 minutes so moving GPS points stay live
    const autoSyncTimer = setInterval(() => {
      loadFranchiseData(activeProfileRef);
    }, 120000);

    return () => clearInterval(autoSyncTimer);
  }, []);

  useEffect(() => {
    if (!selectedDevice) return;
    const lat = selectedDevice.latitude ?? 23.1765;
    const lng = selectedDevice.longitude ?? 75.7885;
    fetchRoadName(lat, lng).then((name) => setSelectedDeviceRoadName(name));
  }, [selectedDevice?.id, selectedDevice?.latitude, selectedDevice?.longitude]);

  useEffect(() => {
    if (!selectedClientDetailId) return;
    const logsForVid = adLogs.filter((l) => l.video_id === selectedClientDetailId);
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
  }, [selectedClientDetailId, adLogs]);

  const handleRefreshSelectedDevice = async () => {
    if (!selectedDeviceId) return;
    setRefreshingDevice(true);
    const { data } = await supabase
      .from("rickshaws")
      .select("*")
      .eq("id", selectedDeviceId)
      .single();

    if (data) {
      const updated = data as RickshawRow;
      setRickshaws((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      const lat = updated.latitude ?? 23.1765;
      const lng = updated.longitude ?? 75.7885;
      const road = await fetchRoadName(lat, lng);
      setSelectedDeviceRoadName(road);
    }
    setRefreshingDevice(false);
  };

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
      router.push("/franchise-login");
    } catch (err) {
      console.error("Sign out error:", err);
      router.push("/franchise-login");
    } finally {
      setSigningOut(false);
    }
  };

  const handleRequestLimit = async (type: "device" | "area") => {
    if (!franchiseUser?.id) return;
    const value =
      type === "device"
        ? prompt("How many additional devices do you want to request? (e.g. 5)")
        : prompt("How many additional area km do you want to request? (e.g. 5)");

    if (!value || !value.trim()) return;

    await supabase.from("approval_requests").insert({
      user_id: franchiseUser.id,
      request_type: type === "device" ? "extra_device" : "extra_area",
      requested_value: value.trim(),
      status: "pending",
    });

    setRequestMsg(
      type === "device"
        ? `Request for +${value.trim()} devices sent to Admin Approvals.`
        : `Request for +${value.trim()} km area sent to Admin Approvals.`
    );
  };

  const handleSavePin = async () => {
    if (!selectedDevice || !pinInput.trim()) return;
    await supabase
      .from("rickshaws")
      .update({ kiosk_pin: pinInput.trim() })
      .eq("id", selectedDevice.id);
    setPinInput("");
    await loadFranchiseData();
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || selectedDeviceIdsForGroup.length === 0) return;

    const { data: grp, error } = await supabase
      .from("groups")
      .insert({
        name: newGroupName.trim(),
        city: franchiseUser?.city || null,
        franchise_id: franchiseUser?.id || null,
      })
      .select()
      .single();

    if (!error && grp) {
      await supabase.from("group_devices").insert(
        selectedDeviceIdsForGroup.map((rid) => ({
          group_id: grp.id,
          rickshaw_id: rid,
        }))
      );
      setNewGroupName("");
      setSelectedDeviceIdsForGroup([]);
      await loadFranchiseData();
    }
  };

  const handleVideoFileChange = (file: File | null) => {
    setVideoFile(file);
    const nextNum = String(videos.length + 1).padStart(4, "0");
    setGeneratedVideoCode(`VID-${nextNum}`);
    setGeneratedClientId(`CLT-${nextNum}`);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    let uploadedUrl = videoFile ? `uploads/${videoFile.name}` : null;

    if (videoFile) {
      const filePath = `${Date.now()}-${videoFile.name.replace(/\s+/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("videos")
        .upload(filePath, videoFile);
      if (!uploadError) {
        const { data: pub } = supabase.storage.from("videos").getPublicUrl(filePath);
        uploadedUrl = pub.publicUrl;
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
      email: videoForm.email.trim(),
      phone_number: videoForm.phone_number.trim(),
      city: franchiseUser?.city || "",
      video_url: uploadedUrl,
      package_days: pkgDays,
      is_geo_reference: videoForm.is_geo_reference,
      trigger_lat: Number(videoForm.trigger_lat) || null,
      trigger_lng: Number(videoForm.trigger_lng) || null,
      trigger_radius_m: Number(videoForm.trigger_radius_m) || 500,
      status: "active",
      expiry_date: expiryDate,
    });

    if (!error) {
      setVideoFile(null);
      setVideoForm({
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
      await loadFranchiseData();
    }
  };

  const handleCampaignAction = async (publish: boolean) => {
    if (selectedVideoIdsForCampaign.length === 0) return;

    const rows = selectedVideoIdsForCampaign.map((vidId) => ({
      video_id: vidId,
      target_type: campaignTargetType,
      target_id:
        campaignTargetType === "city"
          ? franchiseUser?.city || null
          : campaignTargetId || null,
      is_published: publish,
    }));

    await supabase.from("campaigns").insert(rows);
    setCampaignMsg(
      publish
        ? "Campaign published to your approved city devices/groups."
        : "Campaign unpublished."
    );
  };

  const filteredLogs = useMemo(() => {
    return adLogs.filter((log) => {
      if (!log.played_at || !startDate || !endDate) return true;
      const dateStr = new Date(log.played_at).toISOString().slice(0, 10);
      return dateStr >= startDate && dateStr <= endDate;
    });
  }, [adLogs, startDate, endDate]);

  const setOneDayTodayRange = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setStartDate(todayStr);
    setEndDate(todayStr);
  };

  const menuItems: { key: FranchiseMenuKey; label: string; icon: React.ReactNode }[] = [
    { key: "device-configure", label: "1. Device Configure", icon: <Cpu className="w-4 h-4" /> },
    { key: "groups", label: "2. Groups", icon: <Layers className="w-4 h-4" /> },
    { key: "add-video", label: "3. Add Video", icon: <Video className="w-4 h-4" /> },
    { key: "campaigns", label: "4. Campaigns", icon: <Megaphone className="w-4 h-4" /> },
    { key: "monitoring", label: "5. Monitoring", icon: <Activity className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Left Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="px-2 py-2 border-b border-slate-800">
            <h2 className="text-lg font-bold text-amber-400">ADONGO FRANCHISE</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {franchiseUser?.name || "Franchise Partner"}
            </p>
            <p className="text-xs text-emerald-400">
              City: {franchiseUser?.city || "Assigned City"}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Approved Devices: {franchiseUser?.max_devices ?? rickshaws.length} | Area:{" "}
              {franchiseUser?.area_radius_km ?? 10} km
            </p>
          </div>

          <nav className="space-y-1">
            {menuItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveMenu(item.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  activeMenu === item.key
                    ? "bg-amber-500 text-slate-950 font-semibold"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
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
              {menuItems.find((m) => m.key === activeMenu)?.label}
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
          <div className="text-sm text-amber-300">Loading Franchise Data...</div>
        )}

        {/* MENU 1: DEVICE CONFIGURE */}
        {activeMenu === "device-configure" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div>
                <h3 className="font-semibold text-amber-400">
                  City Devices — {franchiseUser?.city || "All"}
                </h3>
                <p className="text-xs text-slate-400">
                  Click any device to inspect live GPS, road name, and moving map
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleRequestLimit("device")}
                  className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3.5 py-2 rounded-lg text-xs"
                >
                  <PlusCircle className="w-4 h-4" /> Request Extra Devices
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestLimit("area")}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold px-3.5 py-2 rounded-lg text-xs"
                >
                  <PlusCircle className="w-4 h-4" /> Request Extra Area (km)
                </button>
              </div>
            </div>

            {requestMsg && (
              <div className="bg-emerald-950/60 border border-emerald-700 text-emerald-200 text-xs p-3 rounded-xl">
                {requestMsg}
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="p-3">Device ID</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Lat / Lng</th>
                    <th className="p-3">Driver Name</th>
                    <th className="p-3">Contact Number</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {rickshaws.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => {
                        setSelectedDeviceId(r.id);
                        setPinInput(r.kiosk_pin || "");
                      }}
                      className="hover:bg-slate-800/50 cursor-pointer"
                    >
                      <td className="p-3 font-mono text-amber-300">
                        {r.device_id || r.id.slice(0, 8)}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            r.is_online
                              ? "bg-emerald-950 text-emerald-300 border border-emerald-700"
                              : "bg-rose-950 text-rose-300 border border-rose-700"
                          }`}
                        >
                          {r.is_online ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-slate-300">
                        {r.latitude ?? "-"}, {r.longitude ?? "-"}
                      </td>
                      <td className="p-3">{r.driver_name || "-"}</td>
                      <td className="p-3">{r.driver_phone_number || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedDevice && (() => {
              const lat = selectedDevice.latitude ?? 23.1765;
              const lng = selectedDevice.longitude ?? 75.7885;
              const bbox = `${lng - 0.012}%2C${lat - 0.012}%2C${lng + 0.012}%2C${lat + 0.012}`;

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-amber-400">
                        Device Health & Security ({selectedDevice.device_id})
                      </h3>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleRefreshSelectedDevice}
                          disabled={refreshingDevice}
                          className="inline-flex items-center gap-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold px-3 py-1 rounded-lg text-xs"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${refreshingDevice ? "animate-spin" : ""}`}
                          />
                          {refreshingDevice ? "Refreshing..." : "Refresh Location"}
                        </button>
                        <button
                          onClick={() => setSelectedDeviceId(null)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <div>Battery: {selectedDevice.battery_percentage ?? 0}%</div>
                      <div>Charging: {selectedDevice.battery_on ? "Yes" : "No"}</div>
                      <div>Wi-Fi: {selectedDevice.wifi_on ? "ON" : "OFF"}</div>
                      <div>Vehicle: {selectedDevice.vehicle_number || "-"}</div>
                      <div className="col-span-2 text-emerald-300">
                        Road / Area:{" "}
                        {selectedDeviceRoadName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                      </div>
                      <div className="col-span-2">
                        Last Active (2-min Auto Sync):{" "}
                        {selectedDevice.last_active
                          ? new Date(selectedDevice.last_active).toLocaleString()
                          : "-"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        placeholder="Set Player PIN"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm flex-1"
                      />
                      <button
                        type="button"
                        onClick={handleSavePin}
                        className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-4 py-2 rounded-lg text-sm"
                      >
                        Save Player PIN
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-amber-400 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" /> Live Moving GPS Map (Auto-Updates every 2 min)
                      </h3>
                      <a
                        href={`https://www.google.com/maps?q=${lat},${lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-amber-300 underline"
                      >
                        Google Maps ↗
                      </a>
                    </div>
                    <div className="h-56 bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                      <iframe
                        key={`${lat}-${lng}`}
                        title="Franchise Live Device Location Map"
                        src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`}
                        className="w-full h-full border-0"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Coordinates: {lat.toFixed(5)}, {lng.toFixed(5)}
                    </p>
                  </div>
                </div>
              );
            })()}
          </section>
        )}

        {/* MENU 2: GROUPS */}
        {activeMenu === "groups" && (
          <section className="space-y-5">
            <form
              onSubmit={handleCreateGroup}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4"
            >
              <h3 className="font-semibold text-amber-400">
                Create City Device Group ({franchiseUser?.city || "City"})
              </h3>
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Group Name (e.g. Ring Road Route)"
                className="w-full md:w-80 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 bg-slate-950 p-3 rounded-lg border border-slate-800 max-h-40 overflow-y-auto">
                {rickshaws.map((r) => {
                  const checked = selectedDeviceIdsForGroup.includes(r.id);
                  return (
                    <label
                      key={r.id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedDeviceIdsForGroup((prev) => [...prev, r.id]);
                          } else {
                            setSelectedDeviceIdsForGroup((prev) =>
                              prev.filter((id) => id !== r.id)
                            );
                          }
                        }}
                      />
                      <span>
                        {r.device_id || r.id.slice(0, 6)} — {r.driver_name || "Driver"}
                      </span>
                    </label>
                  );
                })}
              </div>

              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-lg text-sm"
              >
                Save Group
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {groups.map((g) => {
                const count = groupDevices.filter((gd) => gd.group_id === g.id).length;
                return (
                  <div
                    key={g.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4"
                  >
                    <div className="font-semibold text-white">{g.name}</div>
                    <div className="text-xs text-slate-400">
                      City: {g.city || "-"} • Devices: {count}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* MENU 3: ADD VIDEO */}
        {activeMenu === "add-video" && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-amber-400">
                Add Local Client Video & Geo-Fence
              </h3>
              <div className="text-xs font-mono bg-slate-950 border border-slate-700 px-3 py-1 rounded-lg">
                Video ID: <span className="text-amber-300">{generatedVideoCode}</span> |
                Client ID: <span className="text-emerald-300">{generatedClientId}</span>
              </div>
            </div>

            <form onSubmit={handleSaveVideo} className="space-y-4">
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
                  value={videoForm.shop_name}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, shop_name: e.target.value })
                  }
                  placeholder="Shop Name"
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
                  type="email"
                  value={videoForm.email}
                  onChange={(e) => setVideoForm({ ...videoForm, email: e.target.value })}
                  placeholder="Client Email"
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
                      Package: {d} Days
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={videoForm.trigger_lat}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, trigger_lat: e.target.value })
                  }
                  placeholder="Geo-Fence Latitude"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={videoForm.trigger_lng}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, trigger_lng: e.target.value })
                  }
                  placeholder="Geo-Fence Longitude"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={videoForm.trigger_radius_m}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, trigger_radius_m: e.target.value })
                  }
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  {RADIUS_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      Radius: {m >= 1000 ? `${m / 1000} km` : `${m} m`}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={videoForm.is_geo_reference}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, is_geo_reference: e.target.checked })
                  }
                />
                Enable Geo-Fence Trigger for this Video
              </label>

              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Save Video
              </button>
            </form>
          </section>
        )}

        {/* MENU 4: CAMPAIGNS */}
        {activeMenu === "campaigns" && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <h3 className="font-semibold text-amber-400">
              Publish City Campaigns ({franchiseUser?.city || "City"})
            </h3>

            {campaignMsg && (
              <div className="bg-emerald-950/60 border border-emerald-700 text-emerald-200 text-xs p-3 rounded-lg">
                {campaignMsg}
              </div>
            )}

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
              {videos.map((v) => {
                const checked = selectedVideoIdsForCampaign.includes(v.id);
                return (
                  <label
                    key={v.id}
                    className="flex items-center justify-between text-sm py-1 border-b border-slate-900 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedVideoIdsForCampaign((prev) => [...prev, v.id]);
                          } else {
                            setSelectedVideoIdsForCampaign((prev) =>
                              prev.filter((id) => id !== v.id)
                            );
                          }
                        }}
                      />
                      <span className="font-mono text-emerald-300">{v.client_id || "CLT"}</span>
                      <span className="font-mono text-amber-300">{v.video_code || "VID"}</span>
                      <span>{v.shop_name || "Shop"}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={campaignTargetType}
                onChange={(e) =>
                  setCampaignTargetType(e.target.value as "city" | "group" | "device")
                }
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              >
                <option value="city">All Devices in {franchiseUser?.city || "My City"}</option>
                <option value="group">Specific Group</option>
                <option value="device">Specific Device</option>
              </select>

              {campaignTargetType === "group" && (
                <select
                  value={campaignTargetId}
                  onChange={(e) => setCampaignTargetId(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select Group</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}

              {campaignTargetType === "device" && (
                <select
                  value={campaignTargetId}
                  onChange={(e) => setCampaignTargetId(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select Device</option>
                  {rickshaws.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.device_id || r.id.slice(0, 8)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => handleCampaignAction(true)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Publish
              </button>
              <button
                type="button"
                onClick={() => handleCampaignAction(false)}
                className="bg-rose-600 hover:bg-rose-500 text-white font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Unpublish
              </button>
            </div>
          </section>
        )}

        {/* MENU 5: MONITORING */}
        {activeMenu === "monitoring" && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-amber-400">
                City Client Monitoring, Road List & Screen Map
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
                    <th className="p-3">Client ID</th>
                    <th className="p-3">Video ID</th>
                    <th className="p-3">Shop Name</th>
                    <th className="p-3">Screens</th>
                    <th className="p-3">Plays in Range</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {videos.map((v) => {
                    const rangeLogs = filteredLogs.filter((l) => l.video_id === v.id);
                    const uniqueScreens = new Set(
                      rangeLogs.map((l) => l.rickshaw_id).filter(Boolean)
                    ).size;

                    return (
                      <tr
                        key={v.id}
                        onClick={() => setSelectedClientDetailId(v.id)}
                        className="hover:bg-slate-800/50 cursor-pointer"
                      >
                        <td className="p-3 font-mono text-emerald-300 underline">
                          {v.client_id || "-"}
                        </td>
                        <td className="p-3 font-mono text-amber-300">{v.video_code || "-"}</td>
                        <td className="p-3">{v.shop_name || "-"}</td>
                        <td className="p-3">{uniqueScreens}</td>
                        <td className="p-3 font-semibold">{rangeLogs.length}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedClientDetailId && (() => {
              const vid = videos.find((x) => x.id === selectedClientDetailId);
              const logsForVid = filteredLogs.filter((l) => l.video_id === selectedClientDetailId);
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
                        Client Screen & Location Breakdown: {vid?.shop_name || vid?.client_id}
                      </h4>
                      <p className="text-slate-400">
                        Active Screens: {activeScreenIds.size} • Plays ({startDate} to {endDate}):{" "}
                        {logsForVid.length}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedClientDetailId(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 max-h-60 overflow-y-auto">
                      <div className="font-semibold text-slate-200">
                        Roads & Locations Where Played:
                      </div>
                      {Object.keys(locationCounts).length === 0 ? (
                        <p className="text-slate-400">
                          No playback logs recorded in this date range.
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
                          title="Franchise Client Map"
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
          </section>
        )}
      </main>
    </div>
  );
}