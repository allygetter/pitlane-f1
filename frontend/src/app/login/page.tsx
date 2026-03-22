"use client";
// src/app/login/page.tsx
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login, loading } = useAuthStore();
  const router = useRouter();
  const [form, setForm] = useState({ login: "", password: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(form.login, form.password);
      toast.success("Welcome back! 🏁");
      router.push("/");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Invalid credentials");
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-block w-1 h-10 bg-pitred-500 mb-4" />
          <h1 className="display-xl text-4xl text-white">SIGN IN</h1>
          <p className="text-carbon-500 mt-2 text-sm">Back on the grid.</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">
                Username or Email
              </label>
              <input
                type="text"
                value={form.login}
                onChange={(e) => setForm((f) => ({ ...f, login: e.target.value }))}
                className="input"
                placeholder="max_verstappen"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="input"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full justify-center py-3 mt-2 disabled:opacity-50"
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
        </div>

        <p className="text-center text-carbon-500 text-sm mt-4">
          New to PitLane?{" "}
          <Link href="/register" className="text-pitred-400 hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
