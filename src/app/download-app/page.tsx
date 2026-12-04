"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Download,
  Smartphone,
  Tv,
  CheckCircle2,
  ArrowLeft,
  Copy,
  Check,
  ShieldAlert,
} from "lucide-react";

export default function DownloadAppPage() {
  const [copied, setCopied] = useState(false);
  const apkDownloadUrl = "/addongo-player.apk";

  const handleCopyPlayerUrl = () => {
    const baseUrl =
      typeof window !== "undefined" ? window.location.origin : "https://adongo.store";
    navigator.clipboard?.writeText(`${baseUrl}/addongo-player?device=DEV-0001`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-amber-400"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <span className="text-xs font-mono text-amber-400">ADDONGO PLAYER</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400 bg-amber-950/60 border border-amber-700/60 px-3 py-1 rounded-full">
              <Smartphone className="w-3.5 h-3.5" /> Auto-Rickshaw Tablet Player
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              Download & Launch AddonGo Player
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              Install AddonGo Player on your auto-rickshaw tablet for power-triggered
              auto-play, 2-second inter-video loop, geo-fenced ad triggers, and 2-minute
              live GPS sync.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href={apkDownloadUrl}
              download="addongo-player.apk"
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-5 py-2.5 rounded-xl text-sm transition"
            >
              <Download className="w-4 h-4" /> Download AddonGo Player APK
            </a>

            <Link
              href="/addongo-player?device=DEV-0001"
              className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-5 py-2.5 rounded-xl text-sm transition"
            >
              <Tv className="w-4 h-4" /> Launch AddonGo Player
            </Link>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">
              Player URL:{" "}
              <code className="text-amber-300">/addongo-player?device=DEV-0001</code>
            </span>
            <button
              type="button"
              onClick={handleCopyPlayerUrl}
              className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-amber-400" /> Copy Player Link
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-semibold text-amber-400 text-base">
              AddonGo Player Features
            </h2>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Auto-starts playback when charger power turns ON and locks navigation
                  when power cuts OFF.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Plays videos in a continuous loop with a 2-second transition gap after
                  each video.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Sends live GPS & road location every 2 minutes and triggers geo-fenced
                  ads only inside the target zone.
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-semibold text-amber-400 text-base flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> APK Hosting Note
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Place your compiled Android <code className="text-amber-300">addongo-player.apk</code>{" "}
              inside the <code className="text-slate-200">public/</code> folder so tablets
              can download it directly from this button.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}