import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useStats } from "@/hooks/use-stats";
import { useCategories, useCreateCategory } from "@/hooks/use-categories";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { 
  Home, 
  Trash2, 
  Plus, 
  LogOut, 
  PieChart, 
  FolderOpen,
  Hash
} from "lucide-react";
import { useState } from "react";

export function Sidebar({ className }: { className?: string }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { data: stats } = useStats();
  const { data: categories } = useCategories();
  const createCategory = useCreateCategory();
  
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    
    await createCategory.mutateAsync({ name: newCategoryName });
    setNewCategoryName("");
    setIsCategoryDialogOpen(false);
  };

  const menuItems = [
    { icon: Home, label: "All Notes", href: "/", count: stats?.totalNotes },
    { icon: Hash, label: "Important", href: "/?priority=high", count: stats?.importantNotes },
    { icon: Trash2, label: "Recycle Bin", href: "/trash", count: stats?.deletedNotes },
    { icon: PieChart, label: "Statistics", href: "/stats", count: null },
  ];

  return (
    <aside className={`flex flex-col h-screen bg-card border-r border-border/50 ${className}`}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <FolderOpen className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl tracking-tight">Noted.</h1>
            <p className="text-xs text-muted-foreground font-medium">Capture your thoughts</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/50 mb-6">
          <Avatar className="h-10 w-10 border-2 border-background">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary font-bold">
              {user?.firstName?.[0] || user?.email?.[0] || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user?.firstName || "User"}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 px-4">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}>
                <div 
                  className={`
                    group flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer
                    ${isActive 
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={`h-5 w-5 ${isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.count !== null && item.count !== undefined && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${isActive ? "bg-white/20" : "bg-muted text-muted-foreground"}`}>
                      {item.count}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 mb-4 px-4 flex items-center justify-between">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Categories</h3>
          <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full hover:bg-primary/10 hover:text-primary">
                <Plus className="h-3 w-3" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Category</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateCategory} className="flex gap-2 mt-4">
                <Input 
                  placeholder="Category Name" 
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />
                <Button type="submit" disabled={createCategory.isPending}>
                  {createCategory.isPending ? "Adding..." : "Add"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-1 mb-8">
          {categories?.map((cat) => (
            <Link key={cat.id} href={`/?categoryId=${cat.id}`}>
              <div 
                className={`
                  flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer
                  ${location === `/?categoryId=${cat.id}`
                    ? "bg-secondary text-secondary-foreground" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  }
                `}
              >
                <div className="w-2 h-2 rounded-full bg-primary/40" />
                <span>{cat.name}</span>
              </div>
            </Link>
          ))}
          
          {categories?.length === 0 && (
            <div className="px-4 py-8 text-center border-2 border-dashed border-border/50 rounded-xl">
              <p className="text-xs text-muted-foreground">No categories yet</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 mt-auto border-t border-border/50">
        <Button 
          variant="outline" 
          className="w-full justify-start gap-3 rounded-xl border-border/50 text-muted-foreground hover:text-destructive hover:bg-destructive/10 hover:border-destructive/20"
          onClick={() => logout()}
        >
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </Button>
      </div>
    </aside>
  );
}
