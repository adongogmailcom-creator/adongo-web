import Link from 'next/link';
import { Phone, Mail, Clock, ShieldCheck, Users, Store, Download, MapPin, Tv, BarChart3 } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 1. सबसे ऊपर की पट्टी (Top Header Bar) */}
      <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* बाईं तरफ मोनोग्राम */}
          <Link href="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="ADONGO Logo" className="h-12 w-auto object-contain" />
            <div className="hidden sm:block">
              <span className="text-2xl font-extrabold tracking-tight text-slate-900">ADONGO</span>
              <p className="text-xs text-orange-600 font-semibold -mt-1">Digital Advertisement</p>
            </div>
          </Link>

          {/* दाईं तरफ 5 मुख्य बटन */}
          <nav className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
            <Link href="/" className="px-3 py-2 text-sm font-semibold text-orange-600 hover:bg-orange-50 rounded-lg transition">
              Home
            </Link>
            <Link href="/admin-login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition">
              Admin Login
            </Link>
            <Link href="/franchise-login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition">
              Franchise Login
            </Link>
            <Link href="/client-login" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition">
              Client Login
            </Link>
            <a
              href="/adongo-player.apk"
              download="AdonGo-Player.apk"
              className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              Download App
            </a>
          </nav>
        </div>
      </header>

      {/* 2. मुख्य बीच का हिस्सा (Center Hero Section) */}
      <main className="flex-grow">
        <section className="py-16 px-4 text-center bg-gradient-to-b from-white to-orange-50/40">
          <div className="max-w-3xl mx-auto flex flex-col items-center">
            <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 mb-6">
              <img
                src="/logo.png"
                alt="ADONGO Digital Advertisement Monogram"
                className="w-64 sm:w-80 h-auto mx-auto object-contain"
              />
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900">
              ADONGO
            </h1>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-700 mt-1">
              Digital Advertisement
            </h2>
            <p className="text-lg sm:text-2xl font-extrabold text-orange-600 italic mt-2">
              &ldquo;Grow Up Your Business&rdquo;
            </p>

            {/* तुरंत पोर्टल में जाने के कार्ड्स */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full mt-10">
              <Link
                href="/client-login"
                className="bg-white hover:border-orange-500 border-2 border-slate-200 p-5 rounded-2xl shadow-sm transition flex flex-col items-center group"
              >
                <Store className="w-8 h-8 text-orange-600 mb-2 group-hover:scale-110 transition" />
                <span className="font-bold text-slate-900">Client Portal</span>
                <span className="text-xs text-slate-500 mt-1">अपने विज्ञापन चलाएं और ट्रैक करें</span>
              </Link>

              <Link
                href="/franchise-login"
                className="bg-white hover:border-orange-500 border-2 border-slate-200 p-5 rounded-2xl shadow-sm transition flex flex-col items-center group"
              >
                <Users className="w-8 h-8 text-blue-600 mb-2 group-hover:scale-110 transition" />
                <span className="font-bold text-slate-900">Franchise Partner</span>
                <span className="text-xs text-slate-500 mt-1">अपने शहर का नेटवर्क मैनेज करें</span>
              </Link>

              <Link
                href="/admin-login"
                className="bg-white hover:border-orange-500 border-2 border-slate-200 p-5 rounded-2xl shadow-sm transition flex flex-col items-center group"
              >
                <ShieldCheck className="w-8 h-8 text-slate-800 mb-2 group-hover:scale-110 transition" />
                <span className="font-bold text-slate-900">Admin Control</span>
                <span className="text-xs text-slate-500 mt-1">केवल एडमिन के लिए</span>
              </Link>
            </div>
          </div>
        </section>

        {/* हमारी सेवा की मुख्य विशेषताएं */}
        <section className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <MapPin className="w-8 h-8 text-orange-600 mb-3" />
            <h3 className="font-bold text-lg text-slate-900">Live GPS & Geo-Fencing</h3>
            <p className="text-sm text-slate-600 mt-1">
              200 मीटर से 1 किलोमीटर तक के खास एरिया ट्रिगर के साथ सटीक लोकेशन विज्ञापन।
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <Tv className="w-8 h-8 text-blue-600 mb-3" />
            <h3 className="font-bold text-lg text-slate-900">Smart Auto Digital Screens</h3>
            <p className="text-sm text-slate-600 mt-1">
              ऑटो रिक्शा की इग्निशन पावर के साथ अपने आप चलने वाली हाई-डेफिनिशन स्क्रीन।
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <BarChart3 className="w-8 h-8 text-emerald-600 mb-3" />
            <h3 className="font-bold text-lg text-slate-900">Real-Time Ad Count</h3>
            <p className="text-sm text-slate-600 mt-1">
              आपका विज्ञापन कितनी बार और कहाँ-कहाँ चला, इसकी लाइव पारदर्शी गिनती।
            </p>
          </div>
        </section>
      </main>

      {/* 3. सबसे नीचे का हिस्सा: Help Desk & Footer */}
      <footer className="bg-slate-900 text-white border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold text-orange-400">ADONGO Help Desk & Customer Support</h3>
            <p className="text-sm text-slate-400 mt-1">
              सहायता, नए विज्ञापन या फ्रेंचाइजी जानकारी के लिए संपर्क करें:
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a href="mailto:info@adongo.store" className="flex items-center gap-2 hover:text-orange-400 transition">
              <Mail className="w-4 h-4 text-orange-400" />
              <span>info@adongo.store</span>
            </a>

            <a href="tel:9419050327" className="flex items-center gap-2 hover:text-orange-400 transition">
              <Phone className="w-4 h-4 text-orange-400" />
              <span>9419050327</span>
            </a>

            <div className="flex items-center gap-2 text-slate-300 bg-slate-800 px-3 py-1.5 rounded-lg">
              <Clock className="w-4 h-4 text-orange-400" />
              <span>Working Hours: 9:00 AM – 5:00 PM</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 text-center py-4 text-xs text-slate-500">
          © 2026 ADONGO Digital Advertisement. All Rights Reserved.
        </div>
      </footer>
    </div>
  );
}