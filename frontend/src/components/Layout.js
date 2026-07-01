import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { 
  LayoutDashboard, 
  UploadCloud, 
  Users, 
  ShieldAlert, 
  LogOut, 
  Activity,
  Menu,
  X,
  Heart,
  CreditCard
} from "lucide-react";
import { authAPI } from "../utils/api";

export default function Layout({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // Check auth status
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    authAPI.getCurrentUser()
      .then(setUser)
      .catch(() => {
        authAPI.logout();
      });
  }, [router]);

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Analysis & Upload", href: "/upload", icon: UploadCloud },
    { name: "Scans History", href: "/scans", icon: Activity },
    { name: "Maternal & Fetal Care", href: "/maternal", icon: Heart },
    { name: "Billing & Charges", href: "/billing", icon: CreditCard },
  ];

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center bg-brand-dark">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-400 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-brand-dark text-slate-100 font-sans">
      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col glass-panel border-r border-brand-border transition-transform duration-300 md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {/* Logo and Brand */}
        <div className="flex h-20 items-center justify-between px-6 border-b border-brand-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-500/10 border border-sky-500/30">
              <Activity className="h-6 w-6 text-sky-400" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-wider text-gradient">NeuroMed</span>
              <span className="block text-[10px] uppercase tracking-widest text-slate-400">Vision Platform</span>
            </div>
          </div>
          <button className="md:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="h-6 w-6 text-slate-400" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 mx-4 mt-6 rounded-xl bg-slate-900/40 border border-brand-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-sky-400 to-indigo-500 flex items-center justify-center font-bold text-slate-950 uppercase">
              {user.full_name?.charAt(0) || user.email.charAt(0)}
            </div>
            <div className="truncate">
              <h4 className="font-medium text-sm text-slate-200">{user.full_name || "Clinician"}</h4>
              <span className="text-[10px] font-semibold uppercase text-sky-400 tracking-wider bg-sky-500/10 px-2 py-0.5 rounded-full">
                {user.role}
              </span>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-1.5 px-4 py-8">
          {navItems.map((item) => {
            const isActive = router.pathname === item.href;
            const Icon = item.icon;
            return (
              <Link 
                key={item.name} 
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive ? "bg-sky-500/15 border-l-4 border-sky-500 text-sky-400" : "text-slate-400 hover:bg-slate-900/30 hover:text-slate-200"}`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-sm font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-brand-border">
          <button 
            onClick={authAPI.logout}
            className="flex w-full items-center gap-3 px-4 py-3 text-slate-400 hover:text-rose-400 rounded-xl transition-colors hover:bg-rose-500/5"
          >
            <LogOut className="h-5 w-5" />
            <span className="text-sm font-medium">Logout System</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <header className="h-20 flex items-center justify-between px-6 border-b border-brand-border md:justify-end glass-panel sticky top-0 z-30">
          <button className="md:hidden flex items-center p-2 rounded-lg hover:bg-slate-800" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 bg-rose-500/10 px-3 py-1 rounded-full border border-rose-500/20">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Research Sandbox Mode Only</span>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
