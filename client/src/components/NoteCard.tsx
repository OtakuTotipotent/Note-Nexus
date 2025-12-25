import { motion } from "framer-motion";
import { format } from "date-fns";
import { MoreVertical, Star, Trash2, Edit2, Share2, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import type { Note, Category } from "@shared/routes";
import { useUpdateNote, useDeleteNote, useRestoreNote } from "@/hooks/use-notes";
import { cn } from "@/lib/utils";

interface NoteCardProps {
  note: Note;
  category?: Category;
  onEdit: (note: Note) => void;
  isTrashView?: boolean;
}

export function NoteCard({ note, category, onEdit, isTrashView }: NoteCardProps) {
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const restoreNote = useRestoreNote();

  const handleShare = () => {
    const text = `*${note.title}*\n\n${note.content}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const priorityColors = {
    low: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
    high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="group relative flex flex-col gap-3 p-5 rounded-3xl bg-card border border-border/50 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display font-bold text-lg leading-tight line-clamp-2">
          {note.title}
        </h3>
        
        {!isTrashView && (
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-8 w-8 -mr-2 -mt-2 transition-colors",
              note.isFavorite ? "text-yellow-400 hover:text-yellow-500" : "text-muted-foreground/20 hover:text-yellow-400"
            )}
            onClick={() => updateNote.mutate({ id: note.id, isFavorite: !note.isFavorite })}
          >
            <Star className={cn("h-5 w-5", note.isFavorite && "fill-current")} />
          </Button>
        )}
      </div>

      <p className="text-muted-foreground text-sm line-clamp-4 leading-relaxed whitespace-pre-wrap">
        {note.content}
      </p>

      {/* Materials & Links Preview (if any) */}
      {(note.preferredMaterials?.length > 0 || note.links?.length > 0) && (
        <div className="flex gap-2 mt-1 overflow-hidden">
          {note.links && note.links.length > 0 && (
            <Badge variant="outline" className="text-[10px] h-5 px-2 gap-1">
              <ExternalLink className="w-3 h-3" /> {note.links.length} Link{note.links.length > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      )}

      <div className="mt-auto pt-3 flex items-center justify-between">
        <div className="flex gap-2">
          {category && (
            <Badge variant="secondary" className="text-xs font-medium bg-secondary/50">
              {category.name}
            </Badge>
          )}
          <Badge className={cn("text-xs font-medium capitalize", priorityColors[note.priority as keyof typeof priorityColors])}>
            {note.priority}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground mr-2 font-medium">
            {note.createdAt && format(new Date(note.createdAt), 'MMM d')}
          </span>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-muted">
                <MoreVertical className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 rounded-xl">
              {isTrashView ? (
                <>
                  <DropdownMenuItem onClick={() => restoreNote.mutate(note.id)}>
                    <Share2 className="mr-2 h-4 w-4" /> Restore
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="text-destructive focus:text-destructive"
                    onClick={() => deleteNote.mutate({ id: note.id, permanent: true })}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Delete Forever
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem onClick={() => onEdit(note)}>
                    <Edit2 className="mr-2 h-4 w-4" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleShare}>
                    <Share2 className="mr-2 h-4 w-4" /> Share WhatsApp
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="text-destructive focus:text-destructive"
                    onClick={() => deleteNote.mutate({ id: note.id })}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Move to Trash
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </motion.div>
  );
}
