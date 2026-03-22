export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    new: "#3b82f6",
    video_done: "#a855f7",
    preview_done: "#f59e0b",
    published: "#22c55e",
  };
  return map[status] || "#55556a";
}

export function getStatusLabel(status: string): string {
  const map: Record<string, string> = {
    new: "Нове",
    video_done: "Відео готове",
    preview_done: "Прев'ю готове",
    published: "Опубліковано",
  };
  return map[status] || status;
}

export function getRoleLabel(role: string): string {
  const map: Record<string, string> = {
    admin: "Адмін",
    video_maker: "Відеомейкер",
    preview_maker: "Прев'юмейкер",
    publisher: "Публікатор",
  };
  return map[role] || role;
}
