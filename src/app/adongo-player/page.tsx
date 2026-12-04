"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  MapPin,
  Play,
  Radio,
  ShieldCheck,
  RefreshCw,
  Power,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface RickshawDevice {
  id: string;
  device_id: string | null;
  vehicle_number: string | null;
  city: string | null;
  kiosk_pin: string | null;
  latitude: number | null;
  longitude: number | null;
}

interface VideoAd {
  id: string;
  video_code: string | null;
  shop_name: string | null;
  city: string | null;
  video_url: string | null;
  duration: number | null;
  is_geo_reference: boolean | null;
  trigger_lat: number | null;
  trigger_lng: number | null;
  trigger_radius_m: number | null;
  status: string | null;
}

function getDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function resolveRoadLocationName(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`,
      {
        headers: {
          "Accept-Language": "en,hi",
        },
      }
    );
    if (!res.ok) return `GPS ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const data = await res.json();
    const addr = data?.address || {};
    const roadOrArea =
      addr.road ||
      addr.suburb ||
      addr.neighbourhood ||
      addr.city_district ||
      addr.city ||
      addr.state_district;
    return roadOrArea || data?.display_name?.split(",").slice(0, 2).join(", ") || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

export default function AddonGoPlayerPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [deviceCode, setDeviceCode] = useState("DEV-0001");
  const [deviceRecord, setDeviceRecord] = useState<RickshawDevice | null>(null);
  const [allVideos, setAllVideos] = useState<VideoAd[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Power & 2-second inter-video gap state
  const [powerConnected, setPowerConnected] = useState(true);
  const [inTwoSecGap, setInTwoSecGap] = useState(false);

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 23.1765,
    lng: 75.7885,
  });
  const [locationLabel, setLocationLabel] = useState("Ujjain, Madhya Pradesh");
  const [playCountSession, setPlayCountSession] = useState(0);
  const [lastLogStatus, setLastLogStatus] = useState("Waiting for playback...");
  const [syncStatus, setSyncStatus] = useState("Syncing every 2 mins...");

  // Read ?device=DEV-0001 from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramDev = params.get("device");
    if (paramDev && paramDev.trim()) {
      setDeviceCode(paramDev.trim());
    }
  }, []);

  // Prevent Back / Escape navigation in player mode
  useEffect(() => {
    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
    };
    window.history.pushState(null, "", window.location.href);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Detect charger / battery power state if supported by browser/device
  useEffect(() => {
    let batteryRef: {
      charging: boolean;
      addEventListener: (ev: string, cb: () => void) => void;
      removeEventListener: (ev: string, cb: () => void) => void;
    } | null = null;

    const updateBatteryState = () => {
      if (batteryRef) {
        setPowerConnected(Boolean(batteryRef.charging));
      }
    };

    if (typeof navigator !== "undefined" && "getBattery" in navigator) {
      (
        navigator as Navigator & {
          getBattery: () => Promise<{
            charging: boolean;
            addEventListener: (ev: string, cb: () => void) => void;
            removeEventListener: (ev: string, cb: () => void) => void;
          }>;
        }
      )
        .getBattery()
        .then((bat) => {
          batteryRef = bat;
          setPowerConnected(Boolean(bat.charging));
          bat.addEventListener("chargingchange", updateBatteryState);
        })
        .catch(() => {
          setPowerConnected(true);
        });
    }

    return () => {
      if (batteryRef) {
        batteryRef.removeEventListener("chargingchange", updateBatteryState);
      }
    };
  }, []);

  // Load device & videos from Supabase
  const loadPlayerConfig = async (code: string) => {
    const { data: devData } = await supabase
      .from("rickshaws")
      .select("id, device_id, vehicle_number, city, kiosk_pin, latitude, longitude")
      .eq("device_id", code)
      .limit(1)
      .single();

    if (devData) {
      const d = devData as RickshawDevice;
      setDeviceRecord(d);
      if (typeof d.latitude === "number" && typeof d.longitude === "number") {
        setCoords({ lat: d.latitude, lng: d.longitude });
      }
    }

    const { data: vidData } = await supabase
      .from("videos")
      .select(
        "id, video_code, shop_name, city, video_url, duration, is_geo_reference, trigger_lat, trigger_lng, trigger_radius_m, status"
      )
      .neq("status", "blocked");

    if (vidData && vidData.length > 0) {
      const cityLower = (devData?.city || "").trim().toLowerCase();
      const matchedCity = cityLower
        ? vidData.filter(
            (v) => !v.city || v.city.trim().toLowerCase() === cityLower
          )
        : vidData;
      setAllVideos((matchedCity.length > 0 ? matchedCity : vidData) as VideoAd[]);
    }
  };

  useEffect(() => {
    loadPlayerConfig(deviceCode);
    const refreshTimer = setInterval(() => {
      loadPlayerConfig(deviceCode);
    }, 60000);
    return () => clearInterval(refreshTimer);
  }, [deviceCode]);

  // Continuous GPS tracking & syncing every 2 minutes (120,000 ms)
  useEffect(() => {
    let activeLat = coords.lat;
    let activeLng = coords.lng;

    const pushLocationEveryTwoMinutes = async (latVal: number, lngVal: number) => {
      const roadName = await resolveRoadLocationName(latVal, lngVal);
      setLocationLabel(roadName);

      if (!deviceRecord?.id) {
        setSyncStatus(`${roadName} • 2-min sync pending DB device`);
        return;
      }

      const { error } = await supabase
        .from("rickshaws")
        .update({
          latitude: latVal,
          longitude: lngVal,
          is_online: powerConnected,
          last_active: new Date().toISOString(),
        })
        .eq("id", deviceRecord.id);

      if (!error) {
        setSyncStatus(`${roadName} • Updated ${new Date().toLocaleTimeString()}`);
      } else {
        setSyncStatus(`${roadName} • Retry scheduled`);
      }
    };

    const watchId =
      typeof navigator !== "undefined" && "geolocation" in navigator
        ? navigator.geolocation.watchPosition(
            (pos) => {
              activeLat = pos.coords.latitude;
              activeLng = pos.coords.longitude;
              setCoords({ lat: activeLat, lng: activeLng });
            },
            () => {
              // Keep last known coordinates if GPS signal is weak
            },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
          )
        : null;

    pushLocationEveryTwoMinutes(activeLat, activeLng);
    const twoMinTimer = setInterval(() => {
      pushLocationEveryTwoMinutes(activeLat, activeLng);
    }, 120000);

    return () => {
      if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
      clearInterval(twoMinTimer);
    };
  }, [deviceRecord?.id, powerConnected, coords.lat, coords.lng]);

  // Geo-fence triggered videos: ONLY active when device is inside trigger_radius_m
  const activeGeoFenceVideos = useMemo(() => {
    return allVideos.filter((v) => {
      if (!v.is_geo_reference) return false;
      if (typeof v.trigger_lat !== "number" || typeof v.trigger_lng !== "number") {
        return false;
      }
      const radius = v.trigger_radius_m || 500;
      const distance = getDistanceMeters(
        coords.lat,
        coords.lng,
        v.trigger_lat,
        v.trigger_lng
      );
      return distance <= radius;
    });
  }, [allVideos, coords.lat, coords.lng]);

  // Playlist combines regular videos + geo-fence trigger videos ONLY when inside zone
  const activePlaylist = useMemo(() => {
    const regularVideos = allVideos.filter((v) => !v.is_geo_reference);
    return [...regularVideos, ...activeGeoFenceVideos];
  }, [allVideos, activeGeoFenceVideos]);

  const currentAd: VideoAd | null = useMemo(() => {
    if (activePlaylist.length === 0) return null;
    return activePlaylist[currentIndex % activePlaylist.length];
  }, [activePlaylist, currentIndex]);

  const logPlayCount = async (ad: VideoAd) => {
    const { error } = await supabase.from("ad_logs").insert({
      rickshaw_id: deviceRecord?.id || null,
      video_id: ad.id,
      played_at: new Date().toISOString(),
      latitude: coords.lat,
      longitude: coords.lng,
    });

    setPlayCountSession((prev) => prev + 1);
    if (!error) {
      setLastLogStatus(
        `Counted ${ad.video_code || ad.id.slice(0, 6)} at ${locationLabel}`
      );
    } else {
      setLastLogStatus(`Played ${ad.video_code || ad.id.slice(0, 6)}`);
    }
  };

  // Move to next video after a clean 2-second gap
  const advanceAfterTwoSecondGap = async (adJustPlayed: VideoAd) => {
    await logPlayCount(adJustPlayed);
    setInTwoSecGap(true);
    setTimeout(() => {
      setInTwoSecGap(false);
      setCurrentIndex((prev) => (prev + 1) % Math.max(activePlaylist.length, 1));
    }, 2000);
  };

  // Fallback timer for non-streamed / simulated video URLs
  useEffect(() => {
    if (!powerConnected || inTwoSecGap || !currentAd) return;

    if (!currentAd.video_url || currentAd.video_url.startsWith("uploads/")) {
      const durMs = (currentAd.duration || 6) * 1000;
      const timer = setTimeout(() => {
        advanceAfterTwoSecondGap(currentAd);
      }, durMs);
      return () => clearTimeout(timer);
    }
  }, [currentAd, powerConnected, inTwoSecGap, activePlaylist.length]);

  // When power is cut off, screen stays dark/off
  if (!powerConnected) {
    return (
      <div
        onClick={(e) => e.preventDefault()}
        className="min-h-screen bg-black text-neutral-900 select-none cursor-none flex items-center justify-center"
      >
        <div className="text-[10px] tracking-widest uppercase text-neutral-900">
          AddonGo Player Stand-By
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between select-none">
      {/* Top Status Bar */}
      <header className="bg-slate-950/90 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-bold text-amber-400 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            AddonGo Player
          </span>
          <span className="font-mono bg-slate-900 border border-slate-700 px-2 py-0.5 rounded">
            {deviceCode}
          </span>
          {activeGeoFenceVideos.length > 0 && (
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded">
              Geo-Fence Active ({activeGeoFenceVideos.length})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-slate-300">
          <span className="flex items-center gap-1 text-emerald-400">
            <MapPin className="w-3.5 h-3.5" /> {syncStatus}
          </span>
          <span>Plays: {playCountSession}</span>
          <button
            type="button"
            onClick={() => setPowerConnected(false)}
            title="Simulate Power Cut"
            className="flex items-center gap-1 bg-slate-800 hover:bg-rose-900/60 px-2 py-1 rounded text-slate-200"
          >
            <Power className="w-3 h-3" /> Power Off
          </button>
          <button
            type="button"
            onClick={() => loadPlayerConfig(deviceCode)}
            className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded text-amber-300"
          >
            <RefreshCw className="w-3 h-3" /> Sync
          </button>
        </div>
      </header>

      {/* Main Player Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        {inTwoSecGap ? (
          <div className="text-center space-y-2">
            <div className="text-sm font-mono text-amber-400">
              Next Video Starting in 2s...
            </div>
            <div className="text-xs text-slate-400">{lastLogStatus}</div>
          </div>
        ) : currentAd ? (
          <div className="w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="aspect-video bg-black flex items-center justify-center relative">
              {currentAd.video_url && !currentAd.video_url.startsWith("uploads/") ? (
                <video
                  ref={videoRef}
                  key={`${currentAd.id}-${currentIndex}`}
                  src={currentAd.video_url}
                  autoPlay
                  muted
                  playsInline
                  onEnded={() => advanceAfterTwoSecondGap(currentAd)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center space-y-3 p-6">
                  <Play className="w-14 h-14 text-amber-400 mx-auto" />
                  <div className="text-xl font-bold text-white">
                    {currentAd.shop_name || "Advertisement"}
                  </div>
                  <div className="text-xs font-mono text-amber-300">
                    Video ID: {currentAd.video_code || currentAd.id.slice(0, 8)} • Loop
                    Slot {(currentIndex % Math.max(activePlaylist.length, 1)) + 1}/
                    {Math.max(activePlaylist.length, 1)}
                    {currentAd.is_geo_reference ? " • Geo-Fence Trigger" : ""}
                  </div>
                  <p className="text-xs text-slate-400">
                    Location: {locationLabel} ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
                  </p>
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-semibold text-amber-400">
                  {currentAd.shop_name || "Ad Campaign"}
                </span>{" "}
                <span className="text-slate-400">
                  ({currentAd.video_code || "VID"} • {locationLabel})
                </span>
              </div>
              <div className="text-emerald-300">{lastLogStatus}</div>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-2 text-slate-400 text-sm">
            <ShieldCheck className="w-10 h-10 text-amber-400 mx-auto" />
            <p>No active videos available for AddonGo Player.</p>
          </div>
        )}
      </main>

      {/* Bottom Bar */}
      <footer className="bg-slate-950 border-t border-slate-900 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span>Device:</span>
          <input
            type="text"
            value={deviceCode}
            onChange={(e) => setDeviceCode(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white w-28"
          />
          <button
            type="button"
            onClick={() => loadPlayerConfig(deviceCode)}
            className="bg-amber-500 text-slate-950 font-semibold px-2.5 py-1 rounded"
          >
            Load
          </button>
        </div>
        <span>
          Road/Area: <strong className="text-slate-200">{locationLabel}</strong>
        </span>
      </footer>
    </div>
  );
}