"use client";
// src/app/register/page.tsx
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const { register, loading } = useAuthStore();
  const router = useRouter();
  const [form, setForm] = useState({ username: "", email: "", password: "", displayName: "" });

  const update = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return toast.error("Password must be at least 8 characters");
    try {
      await register(form);
      toast.success("Welcome to PitLane! 🏁");
      router.push("/");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Registration failed");
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-block w-1 h-10 bg-pitred-500 mb-4" />
          <h1 className="display-xl text-4xl text-white">JOIN PITLANE</h1>
          <p className="text-carbon-500 mt-2 text-sm">Start your F1 logbook today.</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">Username *</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={update("username")}
                  className="input"
                  placeholder="verstappen1"
                  pattern="[a-zA-Z0-9_]+"
                  minLength={3}
                  maxLength={30}
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">Display Name</label>
                <input
                  type="text"
                  value={form.displayName}
                  onChange={update("displayName")}
                  className="input"
                  placeholder="Max V."
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={update("email")}
                className="input"
                placeholder="max@redbull.com"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-carbon-500 uppercase tracking-wider mb-2">Password *</label>
              <input
                type="password"
                value={form.password}
                onChange={update("password")}
                className="input"
                placeholder="8+ characters"
                minLength={8}
                required
              />
            </div>

            <p className="text-carbon-600 text-xs">
              By joining, you agree to our Terms of Service and Privacy Policy.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full justify-center py-3 disabled:opacity-50"
            >
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>
        </div>

        <p className="text-center text-carbon-500 text-sm mt-4">
          Already on the grid?{" "}
          <Link href="/login" className="text-pitred-400 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
