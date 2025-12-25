import { useNotes } from "@/hooks/use-notes";
import { NoteCard } from "@/components/NoteCard";
import { Sidebar } from "@/components/Sidebar";
import { Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Trash() {
  const { data: notes, isLoading } = useNotes({ isDeleted: "true" });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar className="w-64 hidden md:flex shrink-0" />
      
      <main className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-6 border-b border-border/50 bg-background/50 backdrop-blur-sm">
          <div className="flex items-center gap-3 text-destructive">
            <div className="p-2 bg-destructive/10 rounded-lg">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold text-foreground">Recycle Bin</h1>
              <p className="text-sm text-muted-foreground">Notes are permanently deleted after 30 days</p>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-8">
          {isLoading ? (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 rounded-3xl" />)}
            </div>
          ) : notes?.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
              <Trash2 className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-bold font-display">Trash is empty</h3>
              <p className="text-muted-foreground">No deleted notes found.</p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {notes?.map((note) => (
                <NoteCard 
                  key={note.id} 
                  note={note} 
                  onEdit={() => {}} 
                  isTrashView
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
