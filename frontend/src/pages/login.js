import React, { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { Activity, Lock, Mail, AlertCircle } from "lucide-react";
import { authAPI } from "../utils/api";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If token exists, skip login
    if (localStorage.getItem("token")) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await authAPI.login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Invalid credentials. Try admin@neuromed.local / admin123");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-dark px-4 py-12 relative overflow-hidden">
      {/* Background ambient glowing circles */}
      <div className="absolute top-1/4 left-1/4 h-[300px] w-[300px] rounded-full bg-sky-500/10 blur-[100px]" />
      <div className="absolute bottom-1/4 right-1/4 h-[300px] w-[300px] rounded-full bg-indigo-500/10 blur-[100px]" />

      <div className="w-full max-w-md space-y-8 glass-panel p-8 rounded-3xl relative z-10">
        {/* Header Logo */}
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/10 border border-sky-500/30 mb-4 animate-pulse">
            <Activity className="h-8 w-8 text-sky-400" />
          </div>
          <h2 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Welcome to <span className="text-gradient">NeuroMed Vision</span>
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Secure clinical portal for medical image analysis
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-3 bg-rose-500/15 border border-rose-500/20 text-rose-300 p-4 rounded-xl text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@neuromed.local"
                  className="glass-input pl-10 block w-full px-4 py-3 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                Secure Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-input pl-10 block w-full px-4 py-3 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-slate-950 bg-gradient-to-r from-sky-400 to-teal-400 hover:from-sky-350 hover:to-teal-350 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 shadow-lg shadow-sky-500/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent"></div>
              ) : (
                "Access Secure Portal"
              )}
            </button>
          </div>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs text-slate-500 leading-relaxed">
            Authorized medical research personnel only. All access, uploads, and downloads are logged for HIPAA compliance.
            <br />
            <span className="font-semibold text-slate-400 mt-2 block">Demo credentials: admin@neuromed.local / admin123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
