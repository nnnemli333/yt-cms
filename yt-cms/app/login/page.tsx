"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Youtube } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await signIn(email, password);
      
      // Get user role
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Auth failed");

      const { data: worker } = await supabase
        .from("workers")
        .select("role")
        .eq("auth_id", user.id)
        .single();

      if (worker?.role === "admin") {
        router.push("/admin/dashboard");
      } else {
        router.push("/worker/dashboard");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Невірний логін або пароль");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center p-4">
      {/* Background effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#f97316]/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 bg-[#f97316] rounded-2xl items-center justify-center mb-4 shadow-lg shadow-orange-500/30">
            <Youtube size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#f0f0f8]">YT CMS</h1>
          <p className="text-sm text-[#55556a] mt-1">Content Management Studio</p>
        </div>

        {/* Form */}
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-2xl p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="worker@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Input
              label="Пароль"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />

            {error && (
              <div className="px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Увійти
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-[#55556a] mt-6">
          Доступ тільки для авторизованих воркерів
        </p>
      </div>
    </div>
  );
}
