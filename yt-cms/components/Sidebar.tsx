"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Users, ListTodo, FileText, Youtube,
  Layers, Settings, LogOut, Mic, Image, Film, Globe,
  ChevronRight
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const adminNav: NavItem[] = [
  { href: "/admin/dashboard", label: "Дашборд", icon: <LayoutDashboard size={18} /> },
  { href: "/admin/tasks", label: "Задачі", icon: <ListTodo size={18} /> },
  { href: "/admin/workers", label: "Воркери", icon: <Users size={18} /> },
  { href: "/admin/prompts", label: "Промпти", icon: <FileText size={18} /> },
  { href: "/admin/channels", label: "Канали", icon: <Youtube size={18} /> },
  { href: "/admin/niches", label: "Ніші", icon: <Layers size={18} /> },
  { href: "/admin/settings", label: "Налаштування", icon: <Settings size={18} /> },
];

const workerNav: Record<string, NavItem[]> = {
  video_maker: [
    { href: "/worker/dashboard", label: "Мої задачі", icon: <LayoutDashboard size={18} /> },
    { href: "/worker/video-maker", label: "Генерація відео", icon: <Film size={18} /> },
    { href: "/worker/voiceover", label: "Озвучка", icon: <Mic size={18} /> },
  ],
  preview_maker: [
    { href: "/worker/dashboard", label: "Мої задачі", icon: <LayoutDashboard size={18} /> },
    { href: "/worker/preview-maker", label: "Прев'ю", icon: <Image size={18} /> },
  ],
  publisher: [
    { href: "/worker/dashboard", label: "Мої задачі", icon: <LayoutDashboard size={18} /> },
    { href: "/worker/publisher", label: "Публікація", icon: <Globe size={18} /> },
  ],
};

interface SidebarProps {
  role: string;
  name: string;
  permissions?: Record<string, boolean>;
}

export function Sidebar({ role, name, permissions }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  let navItems: NavItem[] = [];
  if (role === "admin") {
    navItems = adminNav;
  } else {
    const baseNav = workerNav[role] || [
      { href: "/worker/dashboard", label: "Мої задачі", icon: <LayoutDashboard size={18} /> },
    ];
    
    // Add extra tabs based on permissions
    const extras: NavItem[] = [];
    if (permissions?.voiceover && role !== "video_maker") {
      extras.push({ href: "/worker/voiceover", label: "Озвучка", icon: <Mic size={18} /> });
    }
    if (permissions?.preview_maker && role !== "preview_maker") {
      extras.push({ href: "/worker/preview-maker", label: "Прев'ю", icon: <Image size={18} /> });
    }
    navItems = [...baseNav, ...extras];
  }

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  const roleLabels: Record<string, string> = {
    admin: "Адмін",
    video_maker: "Відеомейкер",
    preview_maker: "Прев'юмейкер",
    publisher: "Публікатор",
  };

  return (
    <aside className="w-60 h-screen bg-[#111118] border-r border-[#2a2a3a] flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-[#2a2a3a]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#f97316] flex items-center justify-center">
            <Youtube size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#f0f0f8]">YT CMS</p>
            <p className="text-xs text-[#55556a]">Content Studio</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
                active
                  ? "bg-[#f97316] text-white"
                  : "text-[#8888aa] hover:text-[#f0f0f8] hover:bg-[#1c1c28]"
              )}
            >
              {item.icon}
              {item.label}
              {active && <ChevronRight size={14} className="ml-auto" />}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 pb-4 border-t border-[#2a2a3a] pt-4">
        <div className="flex items-center gap-3 px-3 py-2.5 mb-1">
          <div className="w-8 h-8 rounded-full bg-[#f97316]/20 border border-[#f97316]/30 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-[#f97316]">
              {name?.charAt(0)?.toUpperCase() || "?"}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#f0f0f8] truncate">{name}</p>
            <p className="text-xs text-[#55556a]">{roleLabels[role] || role}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[#8888aa] hover:text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut size={16} />
          Вийти
        </button>
      </div>
    </aside>
  );
}
