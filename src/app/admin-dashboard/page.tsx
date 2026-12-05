"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Cpu,
  Layers,
  Video,
  Megaphone,
  CheckSquare,
  Store,
  Users,
  Activity,
  QrCode,
  MapPin,
  Trash2,
  Ban,
  CheckCircle,
  XCircle,
  Bell,
  X,
  RefreshCw,
  ArrowLeft,
  LogOut,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type MenuKey =
  | "device-configure"
  | "groups"
  | "add-video"
  | "campaigns"
  | "approvals"
  | "franchise-list"
  | "client-list"
  | "monitoring";

type ApprovalSubTab = "franchise" | "client" | "device" | "area";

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
  created_at: string | null;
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
  duration: number | null;
  package_days: number | null;
  target_devices_count?: number | null;
  is_geo_reference: boolean | null;
  trigger_lat: number | null;
  trigger_lng: number | null;
  trigger_radius_m: number | null;
  status: string | null;
  expiry_date: string | null;
  created_at: string | null;
}

interface CampaignRow {
  id: string;
  video_id: string;
  target_type: string;
  target_id: string | null;
  is_published: boolean;
  created_at: string | null;
}

interface ApprovalRow {
  id: string;
  user_id: string | null;
  request_type: string | null;
  requested_value: string | null;
  status: string | null;
  created_at: string | null;
}

interface UserRow {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  city: string | null;
  status: string | null;
  max_devices: number | null;
  area_radius_km: number | null;
  kyc_verified: boolean | null;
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

const TERMS_AND_CONDITIONS = `
1. Prohibited / Obscene Content & Full Liability: Uploading or playing any obscene, objectionable, violent, defamatory, misleading, or illegal video/advertisement is strictly prohibited. The concerned Client and Franchise Owner shall be solely and fully responsible. ADONGO / Admin bears zero responsibility or liability, and legal/statutory action may be initiated in such cases.
2. Authorized Usage & Lock/Block: All sign-up details and documents must be accurate. ADONGO reserves the right to block/lock the franchise/client panel or device service without prior notice in case of pending dues, policy violation, or contract termination.
3. Devices, Area & Player Security: Franchisees may operate only within approved device counts and approved city/kilometer limits. Additional devices or area require prior approval and payment. Tampering with AddonGo Player lock or security settings is prohibited.
4. Ad Content, Geo-Fence & Package Validity: Video content must comply with applicable and copyright laws. Campaigns automatically stop/expire at the end of the selected package (multiples of 7 days) and trigger in AddonGo Player upon entering the selected geo-fence radius.
5. Payments & Enforcement: Applicable package, device, or area charges apply as agreed; service suspension and legal action apply upon violation.
`.trim();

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

export default function AdminDashboardPage() {
  const [activeMenu, setActiveMenu] = useState<MenuKey>("device-configure");
  const [currentTimestamp, setCurrentTimestamp] = useState<number>(0);
  const [signingOut, setSigningOut] = useState(false);

  const [rickshaws, setRickshaws] = useState<RickshawRow[]>([]);
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [groupDevices, setGroupDevices] = useState<GroupDeviceRow[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [adLogs, setAdLogs] = useState<AdLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshingDevice, setRefreshingDevice] = useState(false);

  // Menu 1: Device Configure
  const [deviceCityFilter, setDeviceCityFilter] = useState("ALL");
  const [showQrModal, setShowQrModal] = useState(false);
  const [showAddDeviceModal, setShowAddDeviceModal] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [selectedDeviceRoadName, setSelectedDeviceRoadName] = useState<string>("");
  const [pinInput, setPinInput] = useState("");
  const [newDevice, setNewDevice] = useState({
    city: "",
    vehicle_number: "",
    driver_name: "",
    driver_phone_number: "",
    device_id: "",
    latitude: "23.1765",
    longitude: "75.7885",
  });

  // Menu 2: Groups
  const [groupCityFilter, setGroupCityFilter] = useState("ALL");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupCity, setNewGroupCity] = useState("");
  const [selectedDeviceIdsForGroup, setSelectedDeviceIdsForGroup] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<GroupRow | null>(null);

  // Menu 3: Add Video + Geo-Fence
  const [videoCityFilter, setVideoCityFilter] = useState("ALL");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [generatedVideoCode, setGeneratedVideoCode] = useState("VID-001");
  const [generatedClientId, setGeneratedClientId] = useState("CLT-001");
  const [videoForm, setVideoForm] = useState({
    city: "",
    shop_name: "",
    shop_owner_name: "",
    shop_category: "",
    email: "",
    phone_number: "",
    target_devices_count: "10",
    package_days: "7",
    is_geo_reference: true,
    trigger_lat: "23.1765",
    trigger_lng: "75.7885",
    trigger_radius_m: "500",
  });
  const [showMapPicker, setShowMapPicker] = useState(false);

  // Menu 4: Campaigns
  const [campaignCityFilter, setCampaignCityFilter] = useState("ALL");
  const [selectedVideoIdsForCampaign, setSelectedVideoIdsForCampaign] = useState<string[]>([]);
  const [campaignTargetType, setCampaignTargetType] = useState<
    "all_india" | "city" | "group" | "device"
  >("all_india");
  const [campaignTargetId, setCampaignTargetId] = useState("");

  // Menu 5: Approvals
  const [approvalTab, setApprovalTab] = useState<ApprovalSubTab>("franchise");
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Menu 6 & 7: Franchise List & Client List
  const [franchiseCityFilter, setFranchiseCityFilter] = useState("ALL");
  const [clientCityFilter, setClientCityFilter] = useState("ALL");

  // Menu 8: Monitoring
  const [monitoringCityFilter, setMonitoringCityFilter] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedClientDetailId, setSelectedClientDetailId] = useState<string | null>(null);
  const [roadNamesMap, setRoadNamesMap] = useState<Record<string, string>>({});

  const selectedDevice = useMemo(
    () => rickshaws.find((r) => r.id === selectedDeviceId) || null,
    [rickshaws, selectedDeviceId]
  );

  // Back & Sign Out Handlers
  const handleBack = () => {
    if (typeof window !== "undefined") {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "/";
      }
    }
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await supabase.auth.signOut();
      if (typeof window !== "undefined") {
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Sign out error:", err);
      if (typeof window !== "undefined") {
        window.location.href = "/";
      }
    } finally {
      setSigningOut(false);
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    const [
      rickshawRes,
      groupRes,
      groupDeviceRes,
      videoRes,
      campaignRes,
      approvalRes,
      userRes,
      logRes,
    ] = await Promise.all([
      supabase.from("rickshaws").select("*"),
      supabase.from("groups").select("*"),
      supabase.from("group_devices").select("*"),
      supabase.from("videos").select("*"),
      supabase.from("campaigns").select("*"),
      supabase.from("approval_requests").select("*"),
      supabase.from("users").select("*"),
      supabase.from("ad_logs").select("*"),
    ]);

    if (rickshawRes.data) setRickshaws(rickshawRes.data as RickshawRow[]);
    if (groupRes.data) setGroups(groupRes.data as GroupRow[]);
    if (groupDeviceRes.data) setGroupDevices(groupDeviceRes.data as GroupDeviceRow[]);
    if (videoRes.data) setVideos(videoRes.data as VideoRow[]);
    if (campaignRes.data) setCampaigns(campaignRes.data as CampaignRow[]);
    if (approvalRes.data) setApprovals(approvalRes.data as ApprovalRow[]);
    if (userRes.data) setUsers(userRes.data as UserRow[]);
    if (logRes.data) setAdLogs(logRes.data as AdLogRow[]);
    setLoading(false);
  };

  useEffect(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    setCurrentTimestamp(now.getTime());
    setStartDate(todayStr);
    setEndDate(todayStr);
    fetchAllData();

    // Auto-refresh every 2 minutes (120,000 ms) so live map & device coordinates stay updated
    const autoSyncTimer = setInterval(() => {
      fetchAllData();
    }, 120000);

    return () => clearInterval(autoSyncTimer);
  }, []);

  // Resolve road name whenever selectedDevice coordinates change
  useEffect(() => {
    if (!selectedDevice) return;
    const lat = selectedDevice.latitude ?? 23.1765;
    const lng = selectedDevice.longitude ?? 75.7885;
    fetchRoadName(lat, lng).then((name) => setSelectedDeviceRoadName(name));
  }, [selectedDevice?.id, selectedDevice?.latitude, selectedDevice?.longitude]);

  // Resolve road names for logs when a client video is selected in Monitoring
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

  const allCities = useMemo(() => {
    const citySet = new Set<string>();
    rickshaws.forEach((r) => r.city && citySet.add(r.city.trim()));
    groups.forEach((g) => g.city && citySet.add(g.city.trim()));
    videos.forEach((v) => v.city && v.city.trim() && citySet.add(v.city.trim()));
    users.forEach((u) => u.city && u.city.trim() && citySet.add(u.city.trim()));
    return Array.from(citySet).sort();
  }, [rickshaws, groups, videos, users]);

  // Menu 1 Handlers
  const openAddDeviceFlow = () => {
    const seq = String(rickshaws.length + 1).padStart(4, "0");
    setNewDevice({
      city: deviceCityFilter !== "ALL" ? deviceCityFilter : "",
      vehicle_number: "",
      driver_name: "",
      driver_phone_number: "",
      device_id: `DEV-${seq}`,
      latitude: "23.1765",
      longitude: "75.7885",
    });
    setShowQrModal(true);
  };

  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("rickshaws").insert({
      device_id: newDevice.device_id.trim(),
      city: newDevice.city.trim(),
      vehicle_number: newDevice.vehicle_number.trim(),
      driver_name: newDevice.driver_name.trim(),
      driver_phone_number: newDevice.driver_phone_number.trim(),
      is_online: true,
      battery_percentage: 100,
      wifi_on: true,
      battery_on: true,
      kiosk_pin: "1234",
      latitude: Number(newDevice.latitude) || null,
      longitude: Number(newDevice.longitude) || null,
      last_active: new Date().toISOString(),
    });

    if (!error) {
      setShowAddDeviceModal(false);
      await fetchAllData();
    }
  };

  const handleDeleteDevice = async (id: string) => {
    const { error } = await supabase.from("rickshaws").delete().eq("id", id);
    if (!error) {
      if (selectedDeviceId === id) setSelectedDeviceId(null);
      await fetchAllData();
    }
  };

  const handleSaveKioskPin = async () => {
    if (!selectedDevice || !pinInput.trim()) return;
    const { error } = await supabase
      .from("rickshaws")
      .update({ kiosk_pin: pinInput.trim() })
      .eq("id", selectedDevice.id);
    if (!error) {
      setPinInput("");
      await fetchAllData();
    }
  };

  // Menu 2 Handlers
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || selectedDeviceIdsForGroup.length === 0) return;

    const { data: createdGroup, error } = await supabase
      .from("groups")
      .insert({
        name: newGroupName.trim(),
        city: newGroupCity.trim() || (groupCityFilter !== "ALL" ? groupCityFilter : null),
      })
      .select()
      .single();

    if (!error && createdGroup) {
      const links = selectedDeviceIdsForGroup.map((rickshawId) => ({
        group_id: createdGroup.id,
        rickshaw_id: rickshawId,
      }));
      await supabase.from("group_devices").insert(links);
      setNewGroupName("");
      setSelectedDeviceIdsForGroup([]);
      await fetchAllData();
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    await supabase.from("group_devices").delete().eq("group_id", groupId);
    await supabase.from("groups").delete().eq("id", groupId);
    if (selectedGroup?.id === groupId) setSelectedGroup(null);
    await fetchAllData();
  };

  const handleAddDeviceToGroup = async (groupId: string, rickshawId: string) => {
    const exists = groupDevices.some(
      (gd) => gd.group_id === groupId && gd.rickshaw_id === rickshawId
    );
    if (exists) return;
    await supabase.from("group_devices").insert({ group_id: groupId, rickshaw_id: rickshawId });
    await fetchAllData();
  };

  const handleRemoveDeviceFromGroup = async (groupId: string, rickshawId: string) => {
    await supabase
      .from("group_devices")
      .delete()
      .eq("group_id", groupId)
      .eq("rickshaw_id", rickshawId);
    await fetchAllData();
  };

  // Menu 3 Handlers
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
      email: videoForm.email.trim(),
      phone_number: videoForm.phone_number.trim(),
      city: videoForm.city.trim(),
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
        city: "",
        shop_name: "",
        shop_owner_name: "",
        shop_category: "",
        email: "",
        phone_number: "",
        target_devices_count: "10",
        package_days: "7",
        is_geo_reference: true,
        trigger_lat: "23.1765",
        trigger_lng: "75.7885",
        trigger_radius_m: "500",
      });
      await fetchAllData();
    }
  };

  const handleToggleVideoBlock = async (video: VideoRow) => {
    const nextStatus = video.status === "blocked" ? "active" : "blocked";
    await supabase.from("videos").update({ status: nextStatus }).eq("id", video.id);
    await fetchAllData();
  };

  const handleDeleteVideo = async (videoId: string) => {
    await supabase.from("videos").delete().eq("id", videoId);
    await fetchAllData();
  };

  // Menu 4 Handlers
  const handleCampaignPublishAction = async (publish: boolean) => {
    if (selectedVideoIdsForCampaign.length === 0) return;

    const rowsToInsert = selectedVideoIdsForCampaign.map((vidId) => ({
      video_id: vidId,
      target_type: campaignTargetType,
      target_id: campaignTargetType === "all_india" ? null : campaignTargetId || null,
      is_published: publish,
    }));

    await supabase.from("campaigns").insert(rowsToInsert);
    await fetchAllData();
  };

  // Menu 5 Handlers
  const handleApprovalDecision = async (
    approval: ApprovalRow,
    decision: "approved" | "disapproved"
  ) => {
    await supabase
      .from("approval_requests")
      .update({ status: decision })
      .eq("id", approval.id);

    if (approval.user_id) {
      const reqType = (approval.request_type || "").toLowerCase();
      if (reqType.includes("franchise") || reqType.includes("client")) {
        await supabase
          .from("users")
          .update({
            status: decision === "approved" ? "approved" : "disapproved",
            kyc_verified: decision === "approved",
          })
          .eq("id", approval.user_id);
      } else if (reqType.includes("device")) {
        const added = Number(approval.requested_value) || 0;
        const targetUser = users.find((u) => u.id === approval.user_id);
        if (decision === "approved" && targetUser) {
          await supabase
            .from("users")
            .update({ max_devices: (targetUser.max_devices || 0) + added })
            .eq("id", approval.user_id);
        }
      } else if (reqType.includes("area")) {
        const addedKm = Number(approval.requested_value) || 0;
        const targetUser = users.find((u) => u.id === approval.user_id);
        if (decision === "approved" && targetUser) {
          await supabase
            .from("users")
            .update({ area_radius_km: (targetUser.area_radius_km || 0) + addedKm })
            .eq("id", approval.user_id);
        }
      }
    }

    await fetchAllData();
  };

  // Filtered Lists
  const filteredRickshaws = useMemo(() => {
    if (deviceCityFilter === "ALL") return rickshaws;
    return rickshaws.filter(
      (r) => (r.city || "").toLowerCase() === deviceCityFilter.toLowerCase()
    );
  }, [rickshaws, deviceCityFilter]);

  const filteredGroups = useMemo(() => {
    if (groupCityFilter === "ALL") return groups;
    return groups.filter(
      (g) => (g.city || "").toLowerCase() === groupCityFilter.toLowerCase()
    );
  }, [groups, groupCityFilter]);

  const filteredVideos = useMemo(() => {
    if (videoCityFilter === "ALL") return videos;
    return videos.filter(
      (v) => (v.city || "").toLowerCase() === videoCityFilter.toLowerCase()
    );
  }, [videos, videoCityFilter]);

  const filteredCampaignVideos = useMemo(() => {
    if (campaignCityFilter === "ALL") return videos;
    return videos.filter(
      (v) => (v.city || "").toLowerCase() === campaignCityFilter.toLowerCase()
    );
  }, [videos, campaignCityFilter]);

  const franchiseUsers = useMemo(() => {
    const list = users.filter((u) => (u.role || "").toLowerCase() === "franchise");
    if (franchiseCityFilter === "ALL") return list;
    return list.filter(
      (u) => (u.city || "").toLowerCase() === franchiseCityFilter.toLowerCase()
    );
  }, [users, franchiseCityFilter]);

  const clientListRows = useMemo(() => {
    return videos.filter((v) =>
      clientCityFilter === "ALL"
        ? true
        : (v.city || "").toLowerCase() === clientCityFilter.toLowerCase()
    );
  }, [videos, clientCityFilter]);

  const filteredApprovals = useMemo(() => {
    return approvals.filter((a) => {
      const t = (a.request_type || "").toLowerCase();
      if (approvalTab === "franchise") return t.includes("franchise") || t.includes("signup_franchise");
      if (approvalTab === "client") return t.includes("client") || t.includes("signup_client");
      if (approvalTab === "device") return t.includes("device");
      if (approvalTab === "area") return t.includes("area");
      return true;
    });
  }, [approvals, approvalTab]);

  // Monitoring & Expiry Alerts
  const filteredLogs = useMemo(() => {
    return adLogs.filter((log) => {
      if (!log.played_at || !startDate || !endDate) return true;
      const dateStr = new Date(log.played_at).toISOString().slice(0, 10);
      return dateStr >= startDate && dateStr <= endDate;
    });
  }, [adLogs, startDate, endDate]);

  const expiringSoonVideos = useMemo(() => {
    if (!currentTimestamp) return [];
    const twoDaysMs = 2 * 86400000;
    return videos.filter((v) => {
      if (!v.expiry_date) return false;
      const exp = new Date(v.expiry_date).getTime();
      return exp >= currentTimestamp && exp - currentTimestamp <= twoDaysMs;
    });
  }, [videos, currentTimestamp]);

  const setOneDayTodayRange = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setStartDate(todayStr);
    setEndDate(todayStr);
  };

  const menuItems: { key: MenuKey; label: string; icon: React.ReactNode }[] = [
    { key: "device-configure", label: "1. Device Configure", icon: <Cpu className="w-4 h-4" /> },
    { key: "groups", label: "2. Groups", icon: <Layers className="w-4 h-4" /> },
    { key: "add-video", label: "3. Add Video", icon: <Video className="w-4 h-4" /> },
    { key: "campaigns", label: "4. Campaigns", icon: <Megaphone className="w-4 h-4" /> },
    { key: "approvals", label: "5. Approvals", icon: <CheckSquare className="w-4 h-4" /> },
    { key: "franchise-list", label: "6. Franchise List", icon: <Store className="w-4 h-4" /> },
    { key: "client-list", label: "7. Client List", icon: <Users className="w-4 h-4" /> },
    { key: "monitoring", label: "8. Monitoring", icon: <Activity className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Left Sidebar (8 Menus + Back & Sign Out) */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="px-2 py-2 border-b border-slate-800">
            <h2 className="text-lg font-bold text-amber-400">ADONGO ADMIN</h2>
            <p className="text-xs text-slate-400">DOOH Fleet & AddonGo Player Control</p>
          </div>

          <nav className="space-y-1 pt-2">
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
        <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{signingOut ? "Signing Out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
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
          <div className="text-sm text-amber-300">Loading Supabase data...</div>
        )}

        {/* MENU 1: DEVICE CONFIGURE */}
        {activeMenu === "device-configure" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 p-4 rounded-xl border border-slate-800">
              <div className="flex items-center gap-3">
                <label className="text-xs text-slate-400">City Filter:</label>
                <select
                  value={deviceCityFilter}
                  onChange={(e) => setDeviceCityFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm"
                >
                  <option value="ALL">All India</option>
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={openAddDeviceFlow}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-lg text-sm"
              >
                <QrCode className="w-4 h-4" />
                Add Device / QR
              </button>
            </div>

            {/* Devices Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="p-3">Device ID</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Lat / Lng</th>
                    <th className="p-3">Driver Name</th>
                    <th className="p-3">Contact Number</th>
                    <th className="p-3">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredRickshaws.map((r) => (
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
                      <td
                        className="p-3"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDevice(r.id);
                        }}
                      >
                        <button
                          title="Delete Device"
                          className="text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Selected Device Detail: Left Health/Kiosk PIN + Right Moving Live Map & Refresh */}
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
                        Road / Area: {selectedDeviceRoadName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                      </div>
                      <div className="col-span-2">
                        Last Active (2-min Auto Sync):{" "}
                        {selectedDevice.last_active
                          ? new Date(selectedDevice.last_active).toLocaleString()
                          : "-"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value)}
                        placeholder="Set Player PIN"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm flex-1"
                      />
                      <button
                        onClick={handleSaveKioskPin}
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
                        title="Live Device Location Map"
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
              <h3 className="font-semibold text-amber-400">Create Device Group</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select
                  value={groupCityFilter}
                  onChange={(e) => {
                    setGroupCityFilter(e.target.value);
                    if (e.target.value !== "ALL") setNewGroupCity(e.target.value);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="ALL">All India</option>
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Group Name"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={newGroupCity}
                  onChange={(e) => setNewGroupCity(e.target.value)}
                  placeholder="City (optional)"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="max-h-40 overflow-y-auto bg-slate-950 border border-slate-800 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {rickshaws
                  .filter((r) =>
                    groupCityFilter === "ALL"
                      ? true
                      : (r.city || "").toLowerCase() === groupCityFilter.toLowerCase()
                  )
                  .map((r) => {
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

            {/* Groups List */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {filteredGroups.map((g) => {
                const members = groupDevices.filter((gd) => gd.group_id === g.id);
                return (
                  <div
                    key={g.id}
                    onClick={() => setSelectedGroup(g)}
                    className="bg-slate-900 border border-slate-800 hover:border-amber-500/60 rounded-xl p-4 cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-white">{g.name}</div>
                      <div className="text-xs text-slate-400">
                        City: {g.city || "All"} • Devices: {members.length}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteGroup(g.id);
                      }}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Selected Group Detail */}
            {selectedGroup && (() => {
              const linkedIds = groupDevices
                .filter((gd) => gd.group_id === selectedGroup.id)
                .map((gd) => gd.rickshaw_id);
              const linkedDevices = rickshaws.filter((r) => linkedIds.includes(r.id));
              const activeCount = linkedDevices.filter((d) => d.is_online).length;
              const inactiveCount = linkedDevices.length - activeCount;

              return (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-amber-400">
                        Group: {selectedGroup.name}
                      </h3>
                      <p className="text-xs text-slate-300">
                        Total: {linkedDevices.length} | Active: {activeCount} | Inactive:{" "}
                        {inactiveCount}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedGroup(null)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddDeviceToGroup(selectedGroup.id, e.target.value);
                          e.target.value = "";
                        }
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                    >
                      <option value="">+ Add Device to Group</option>
                      {rickshaws.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.device_id || r.id.slice(0, 6)} ({r.driver_name || "Driver"})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="divide-y divide-slate-800 text-sm">
                    {linkedDevices.map((d) => (
                      <div
                        key={d.id}
                        className="py-2 flex items-center justify-between"
                      >
                        <div>
                          <span
                            onClick={() => {
                              setSelectedDeviceId(d.id);
                              setActiveMenu("device-configure");
                            }}
                            className="font-mono text-amber-300 underline cursor-pointer mr-3"
                          >
                            {d.device_id || d.id.slice(0, 8)}
                          </span>
                          <span>{d.driver_name || "-"}</span>
                          <span
                            className={`ml-3 text-xs ${
                              d.is_online ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {d.is_online ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveDeviceFromGroup(selectedGroup.id, d.id)}
                          className="text-xs text-rose-400 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </section>
        )}

        {/* MENU 3: ADD VIDEO + GEO-FENCE */}
        {activeMenu === "add-video" && (
          <section className="space-y-5">
            <form
              onSubmit={handleSaveVideo}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-amber-400">
                  Upload Video & Configure Geo-Fence
                </h3>
                <div className="text-xs font-mono bg-slate-950 border border-slate-700 px-3 py-1 rounded-lg">
                  Video ID: <span className="text-amber-300">{generatedVideoCode}</span> |
                  Client ID: <span className="text-emerald-300">{generatedClientId}</span>
                </div>
              </div>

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
                  placeholder="Shop Details / Category"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  value={videoForm.email}
                  onChange={(e) => setVideoForm({ ...videoForm, email: e.target.value })}
                  placeholder="Client Email ID"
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
                <input
                  type="number"
                  min={1}
                  value={videoForm.target_devices_count}
                  onChange={(e) =>
                    setVideoForm({ ...videoForm, target_devices_count: e.target.value })
                  }
                  placeholder="Number of Devices"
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
              </div>

              {/* Geo-Fence Controls */}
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
                    Enable Geo-Fence Trigger (Plays in AddonGo Player only inside radius)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowMapPicker((prev) => !prev)}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 px-3 py-1.5 rounded-lg"
                  >
                    {showMapPicker ? "Hide Map" : "Open Map Location Picker"}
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
                        {m >= 1000 ? `${m / 1000} km` : `${m} m`}
                      </option>
                    ))}
                  </select>
                </div>

                {showMapPicker && (
                  <div className="text-xs text-slate-300 bg-slate-900 p-3 rounded-lg border border-slate-800 flex items-center justify-between">
                    <span>
                      Pin Location: {videoForm.trigger_lat}, {videoForm.trigger_lng}
                    </span>
                    <a
                      href={`https://www.google.com/maps?q=${videoForm.trigger_lat},${videoForm.trigger_lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-400 underline"
                    >
                      Verify Pin on Map
                    </a>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Save Video & Geo-Fence
              </button>
            </form>

            {/* Videos List */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-amber-400">Uploaded Videos</h3>
                <select
                  value={videoCityFilter}
                  onChange={(e) => setVideoCityFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                >
                  <option value="ALL">All India</option>
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                    <tr>
                      <th className="p-3">Video ID</th>
                      <th className="p-3">Client ID</th>
                      <th className="p-3">Shop & Details</th>
                      <th className="p-3">City</th>
                      <th className="p-3">Upload Date</th>
                      <th className="p-3">Block / Unblock</th>
                      <th className="p-3">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {filteredVideos.map((v) => (
                      <tr key={v.id}>
                        <td className="p-3 font-mono text-amber-300">{v.video_code || "-"}</td>
                        <td className="p-3 font-mono text-emerald-300">{v.client_id || "-"}</td>
                        <td className="p-3">
                          <div className="font-medium">{v.shop_name || "-"}</div>
                          <div className="text-xs text-slate-400">{v.shop_category || "-"}</div>
                        </td>
                        <td className="p-3">{v.city || "-"}</td>
                        <td className="p-3 text-xs">
                          {v.created_at ? new Date(v.created_at).toLocaleDateString() : "-"}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleToggleVideoBlock(v)}
                            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded ${
                              v.status === "blocked"
                                ? "bg-emerald-900/60 text-emerald-200"
                                : "bg-amber-900/60 text-amber-200"
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {v.status === "blocked" ? "Unblock" : "Block"}
                          </button>
                        </td>
                        <td className="p-3">
                          <button
                            onClick={() => handleDeleteVideo(v.id)}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* MENU 4: CAMPAIGNS */}
        {activeMenu === "campaigns" && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-amber-400">Campaigns & Target Control</h3>
              <select
                value={campaignCityFilter}
                onChange={(e) => setCampaignCityFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
              >
                <option value="ALL">All India</option>
                {allCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2 max-h-56 overflow-y-auto">
              <p className="text-xs text-slate-400 font-medium">
                Select Client ID + Video:
              </p>
              {filteredCampaignVideos.map((v) => {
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
                      <span>•</span>
                      <span className="font-mono text-amber-300">{v.video_code || "VID"}</span>
                      <span className="text-slate-300">({v.shop_name || "Shop"})</span>
                    </div>
                    <span className="text-xs text-slate-400">{v.city || "-"}</span>
                  </label>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={campaignTargetType}
                onChange={(e) =>
                  setCampaignTargetType(
                    e.target.value as "all_india" | "city" | "group" | "device"
                  )
                }
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              >
                <option value="all_india">All India Devices</option>
                <option value="city">City-Wise Devices</option>
                <option value="group">Specific Group</option>
                <option value="device">Specific Device</option>
              </select>

              {campaignTargetType === "city" && (
                <select
                  value={campaignTargetId}
                  onChange={(e) => setCampaignTargetId(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select City</option>
                  {allCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              {campaignTargetType === "group" && (
                <select
                  value={campaignTargetId}
                  onChange={(e) => setCampaignTargetId(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Select Group</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.city || "All"})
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
                      {r.device_id || r.id.slice(0, 8)} ({r.city || "-"})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleCampaignPublishAction(true)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Publish
              </button>
              <button
                onClick={() => handleCampaignPublishAction(false)}
                className="bg-rose-600 hover:bg-rose-500 text-white font-semibold px-5 py-2 rounded-lg text-sm"
              >
                Unpublish
              </button>
            </div>

            <div className="text-xs text-slate-400">
              Total Campaign Rules Configured: {campaigns.length}
            </div>
          </section>
        )}

        {/* MENU 5: APPROVALS (4 PARTS) */}
        {activeMenu === "approvals" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 p-3 rounded-xl border border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setApprovalTab("franchise")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    approvalTab === "franchise"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Franchise Approval
                </button>
                <button
                  onClick={() => setApprovalTab("client")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    approvalTab === "client"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Client Approval
                </button>
                <button
                  onClick={() => setApprovalTab("device")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    approvalTab === "device"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Device Approval
                </button>
                <button
                  onClick={() => setApprovalTab("area")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    approvalTab === "area"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  Area Approval
                </button>
              </div>

              <button
                onClick={() => setShowTermsModal(true)}
                className="text-xs underline text-amber-400"
              >
                View Partner / Client Terms & Conditions
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="p-3">Applicant / User</th>
                    <th className="p-3">Contact & Email</th>
                    <th className="p-3">Requested Value</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredApprovals.map((app) => {
                    const u = users.find((usr) => usr.id === app.user_id);
                    return (
                      <tr key={app.id}>
                        <td className="p-3">
                          <div className="font-medium">{u?.name || app.user_id || "-"}</div>
                          <div className="text-xs text-slate-400">
                            City: {u?.city || "-"} • ID Doc: Self-Verified Scan (Masked)
                          </div>
                        </td>
                        <td className="p-3 text-xs">
                          <div>Phone: {u?.phone || "-"}</div>
                          <div>Email: {u?.email || "-"}</div>
                        </td>
                        <td className="p-3 text-xs font-mono text-amber-300">
                          {app.requested_value || "-"}
                        </td>
                        <td className="p-3 text-xs capitalize">
                          {app.status || "pending"}
                        </td>
                        <td className="p-3 flex items-center gap-2">
                          <button
                            onClick={() => handleApprovalDecision(app, "approved")}
                            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-2.5 py-1 rounded"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => handleApprovalDecision(app, "disapproved")}
                            className="flex items-center gap-1 bg-rose-700 hover:bg-rose-600 text-white text-xs px-2.5 py-1 rounded"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Disapprove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* MENU 6: FRANCHISE LIST */}
        {activeMenu === "franchise-list" && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-amber-400">Franchise List</h3>
              <select
                value={franchiseCityFilter}
                onChange={(e) => setFranchiseCityFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
              >
                <option value="ALL">All India</option>
                {allCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="p-3">Franchise Owner</th>
                    <th className="p-3">City</th>
                    <th className="p-3">Contact Number</th>
                    <th className="p-3">Email ID</th>
                    <th className="p-3">Total Devices</th>
                    <th className="p-3">Active</th>
                    <th className="p-3">Inactive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {franchiseUsers.map((f) => {
                    const fDevices = rickshaws.filter((r) => r.franchise_id === f.id);
                    const active = fDevices.filter((d) => d.is_online).length;
                    const inactive = fDevices.length - active;

                    return (
                      <tr key={f.id}>
                        <td className="p-3 font-medium">{f.name || "-"}</td>
                        <td className="p-3">{f.city || "-"}</td>
                        <td className="p-3">{f.phone || "-"}</td>
                        <td className="p-3">{f.email || "-"}</td>
                        <td className="p-3">{fDevices.length}</td>
                        <td className="p-3 text-emerald-400">{active}</td>
                        <td className="p-3 text-rose-400">{inactive}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* MENU 7: CLIENT LIST */}
        {activeMenu === "client-list" && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-amber-400">Client List</h3>
              <select
                value={clientCityFilter}
                onChange={(e) => setClientCityFilter(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
              >
                <option value="ALL">All India</option>
                {allCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300 text-xs uppercase">
                  <tr>
                    <th className="p-3">Client ID</th>
                    <th className="p-3">Video ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Contact Number</th>
                    <th className="p-3">Devices Requested</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {clientListRows.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3 font-mono text-emerald-300">{c.client_id || "-"}</td>
                      <td className="p-3 font-mono text-amber-300">{c.video_code || "-"}</td>
                      <td className="p-3">{c.shop_owner_name || c.shop_name || "-"}</td>
                      <td className="p-3">{c.phone_number || "-"}</td>
                      <td className="p-3">{c.target_devices_count ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* MENU 8: MONITORING (1 Day + Custom Date + Road List + Map View) */}
        {activeMenu === "monitoring" && (
          <section className="space-y-4">
            {expiringSoonVideos.length > 0 && (
              <div className="bg-amber-950/60 border border-amber-600/70 text-amber-200 rounded-xl p-3 flex items-center gap-2 text-xs">
                <Bell className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Expiry Reminder (Within 2 Days):{" "}
                  {expiringSoonVideos
                    .map((v) => `${v.video_code || v.id.slice(0, 6)} (${v.shop_name || "Client"})`)
                    .join(", ")}
                </span>
              </div>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold text-amber-400">
                  Ad Playback, Road List & Screen Map Monitoring
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={setOneDayTodayRange}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-3 py-1.5 rounded-lg"
                  >
                    1 Day (Today)
                  </button>
                  <select
                    value={monitoringCityFilter}
                    onChange={(e) => setMonitoringCityFilter(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5"
                  >
                    <option value="ALL">All India</option>
                    {allCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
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
                      <th className="p-3">Screens / Devices</th>
                      <th className="p-3">Plays in Selected Range</th>
                      <th className="p-3">Total Plays</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {videos
                      .filter((v) =>
                        monitoringCityFilter === "ALL"
                          ? true
                          : (v.city || "").toLowerCase() === monitoringCityFilter.toLowerCase()
                      )
                      .map((v) => {
                        const rangeLogs = filteredLogs.filter((l) => l.video_id === v.id);
                        const allVideoLogs = adLogs.filter((l) => l.video_id === v.id);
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
                            <td className="p-3 text-slate-300">{allVideoLogs.length}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              {/* Client Detail Breakdown: Road/Location List + Map View */}
              {selectedClientDetailId && (() => {
                const vid = videos.find((x) => x.id === selectedClientDetailId);
                const logsForVid = filteredLogs.filter((l) => l.video_id === selectedClientDetailId);
                const activeScreenIds = new Set(
                  logsForVid.map((l) => l.rickshaw_id).filter(Boolean)
                );
                const activeDevicesList = rickshaws.filter((r) => activeScreenIds.has(r.id));

                // Group plays by road/area label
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
                          Client Screen & Location Report: {vid?.shop_name || vid?.client_id} (
                          {vid?.video_code})
                        </h4>
                        <p className="text-slate-400">
                          Date Range: {startDate} to {endDate} • Active Screens:{" "}
                          {activeScreenIds.size} • Total Plays in Period: {logsForVid.length}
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
                      {/* Left: Road / Area Play List */}
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 max-h-60 overflow-y-auto">
                        <div className="font-semibold text-slate-200">
                          Locations & Roads Where Ad Played:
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

                      {/* Right: Map Showing Screens & Play Points */}
                      <div className="space-y-2">
                        <div className="h-52 bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                          <iframe
                            title="Client Playback Screen Map"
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

      {/* QR Enrollment Modal */}
      {showQrModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full space-y-4 text-center">
            <h3 className="font-bold text-amber-400">Scan QR to Enroll Device</h3>
            <div className="mx-auto w-44 h-44 bg-white text-slate-950 rounded-xl flex flex-col items-center justify-center p-3 font-mono text-xs">
              <QrCode className="w-20 h-20 mb-2" />
              <span>{newDevice.device_id}</span>
            </div>
            <p className="text-xs text-slate-400">
              After scanning on AddonGo Player app, enter vehicle & driver details.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowQrModal(false)}
                className="px-3 py-2 rounded-lg bg-slate-800 text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowQrModal(false);
                  setShowAddDeviceModal(true);
                }}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs"
              >
                Next: Enter Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Device Form Modal */}
      {showAddDeviceModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveDevice}
            className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-md w-full space-y-3"
          >
            <h3 className="font-bold text-amber-400">Configure New Device</h3>
            <input
              type="text"
              required
              value={newDevice.city}
              onChange={(e) => setNewDevice({ ...newDevice, city: e.target.value })}
              placeholder="City (First)"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={newDevice.vehicle_number}
              onChange={(e) =>
                setNewDevice({ ...newDevice, vehicle_number: e.target.value })
              }
              placeholder="Vehicle Number"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={newDevice.driver_name}
              onChange={(e) => setNewDevice({ ...newDevice, driver_name: e.target.value })}
              placeholder="Driver Name"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={newDevice.driver_phone_number}
              onChange={(e) =>
                setNewDevice({ ...newDevice, driver_phone_number: e.target.value })
              }
              placeholder="Contact Number"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddDeviceModal(false)}
                className="px-3 py-2 rounded-lg bg-slate-800 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs"
              >
                Save Device
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Terms & Conditions Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-lg w-full space-y-4">
            <h3 className="font-bold text-amber-400">
              ADONGO Partner / Client Terms & Conditions
            </h3>
            <p className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
              {TERMS_AND_CONDITIONS}
            </p>
            <div className="flex justify-end">
              <button
                onClick={() => setShowTermsModal(false)}
                className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}