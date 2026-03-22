"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

interface WorkerData {
  name: string;
  role: string;
  permissions: Record<string, boolean>;
}

export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [worker, setWorker] = useState<WorkerData | null>(null);

  useEffect(() => {
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      const { data } = await supabase
        .from("workers")
        .select("name, role, permissions, is_active")
        .eq("auth_id", user.id)
        .single();

      if (!data || !data.is_active) { router.push("/login"); return; }
      if (data.role === "admin") { router.push("/admin/dashboard"); return; }
      setWorker(data);
    };
    check();
  }, [router]);

  if (!worker) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#0a0a0f] overflow-hidden">
      <Sidebar role={worker.role} name={worker.name} permissions={worker.permissions} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
