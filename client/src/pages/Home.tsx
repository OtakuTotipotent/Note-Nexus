import { useState } from "react";
import { useLocation } from "wouter";
import { Search, Plus, Download, Grid, List } from "lucide-react";
import { useNotes } from "@/hooks/use-notes";
import { useAuth } from "@/hooks/use-auth";
import { NoteCard } from "@/components/NoteCard";
import { Sidebar } from "@/components/Sidebar";
import { NoteDialog } from "@/components/NoteDialog";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatePresence, motion } from "framer-motion";
import { saveAs } from "file-saver";
import type { Note } from "@shared/routes";

export default function Home() {
  const [location] = useLocation();
  const { user, isLoading: isAuthLoading } = useAuth();
  
  // Parse query params for filtering
  const searchParams = new URLSearchParams(window.location.search);
  const categoryId = searchParams.get("categoryId") || undefined;
  const priority = searchParams.get("priority") || undefined;
  
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  const { data: notes, isLoading } = useNotes({ 
    search: search || undefined,
    categoryId,
  });

  // Filter client side for priority if needed, or pass to hook if API supports it.
  // API spec supports search/categoryId. Let's do client filtering for priority/favorites as fallback/addition.
  const filteredNotes = notes?.filter(n => {
    if (priority === 'high' && n.priority !== 'high') return false;
    return true;
  });

  const handleEdit = (note: Note) => {
    setSelectedNote(note);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedNote(null);
    setIsDialogOpen(true);
  };

  const handleExport = () => {
    if (!notes) return;
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: "application/json" });
    saveAs(blob, "my-notes-backup.json");
  };

  if (isAuthLoading) return null; // Or a splash screen

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar className="w-64 hidden md:flex shrink-0" />
      
      <main className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-4 flex items-center justify-between gap-4 border-b border-border/50 bg-background/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search notes..." 
              className="pl-9 rounded-xl bg-muted/50 border-transparent focus:bg-background focus:border-primary/20 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            
            <div className="hidden sm:flex bg-muted/50 p-1 rounded-lg border border-border/50">
              <Button 
                variant="ghost" size="icon" className={`h-8 w-8 rounded-md ${viewMode === 'grid' ? 'bg-background shadow-sm' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" size="icon" className={`h-8 w-8 rounded-md ${viewMode === 'list' ? 'bg-background shadow-sm' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            <Button variant="outline" size="icon" className="rounded-full hidden sm:flex" onClick={handleExport} title="Export Notes">
              <Download className="h-4 w-4" />
            </Button>
            
            <Button onClick={handleCreate} className="rounded-full px-4 gap-2 shadow-lg shadow-primary/25">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New Note</span>
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {isLoading ? (
            <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 max-w-3xl mx-auto'}`}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-48 rounded-3xl" />
              ))}
            </div>
          ) : filteredNotes?.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-60">
              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
                <Search className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-bold font-display">No notes found</h3>
              <p className="text-muted-foreground max-w-xs mx-auto mt-2">
                Try adjusting your search or create a new note to get started.
              </p>
              <Button variant="link" onClick={handleCreate} className="mt-4 text-primary">
                Create your first note
              </Button>
            </div>
          ) : (
            <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' : 'grid-cols-1 max-w-3xl mx-auto'}`}>
              <AnimatePresence>
                {filteredNotes?.map((note) => (
                  <NoteCard 
                    key={note.id} 
                    note={note} 
                    onEdit={handleEdit}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>

      <NoteDialog 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen}
        note={selectedNote}
      />
    </div>
  );
}
