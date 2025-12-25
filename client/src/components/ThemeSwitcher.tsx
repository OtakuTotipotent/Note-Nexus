import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Cloud, Heart } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type Theme = "light" | "dark" | "pink" | "sky";

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    // Check saved theme
    const saved = localStorage.getItem("app-theme") as Theme;
    if (saved) setTheme(saved);
  }, []);

  useEffect(() => {
    // Apply theme to body
    const root = document.body;
    root.classList.remove("light", "dark", "theme-pink", "theme-sky");
    
    if (theme === "dark") root.classList.add("dark");
    else if (theme === "pink") root.classList.add("theme-pink");
    else if (theme === "sky") root.classList.add("theme-sky");
    else root.classList.add("light");
    
    localStorage.setItem("app-theme", theme);
  }, [theme]);

  const themes = [
    { name: "light", icon: Sun, label: "Light", color: "bg-white text-yellow-500" },
    { name: "dark", icon: Moon, label: "Dark", color: "bg-slate-900 text-slate-100" },
    { name: "pink", icon: Heart, label: "Pink", color: "bg-pink-100 text-pink-500" },
    { name: "sky", icon: Cloud, label: "Sky", color: "bg-sky-100 text-sky-500" },
  ] as const;

  return (
    <div className="flex gap-1 p-1 bg-muted/50 rounded-full border border-border/50">
      {themes.map((t) => (
        <Tooltip key={t.name}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-full transition-all ${theme === t.name ? 'bg-background shadow-sm scale-110' : 'hover:bg-background/50'}`}
              onClick={() => setTheme(t.name as Theme)}
            >
              <t.icon className={`h-4 w-4 ${theme === t.name ? 'text-primary' : 'text-muted-foreground'}`} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t.label}</p>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
