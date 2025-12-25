import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Wand2, X, Plus, ExternalLink, Paperclip } from "lucide-react";
import { useCreateNote, useUpdateNote, useEnhanceNote } from "@/hooks/use-notes";
import { useCategories } from "@/hooks/use-categories";
import { useAttachments, useCreateAttachment } from "@/hooks/use-attachments";
import { insertNoteSchema } from "@shared/schema";
import type { Note } from "@shared/routes";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ObjectUploader } from "@/components/ObjectUploader";

const formSchema = insertNoteSchema.extend({
  categoryId: z.coerce.number().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
});

type FormValues = z.infer<typeof formSchema>;

interface NoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note?: Note | null; // null = create mode
}

export function NoteDialog({ open, onOpenChange, note }: NoteDialogProps) {
  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const enhanceNote = useEnhanceNote();
  const { data: categories } = useCategories();
  const { data: attachments } = useAttachments(note?.id || null);
  const createAttachment = useCreateAttachment();

  const [activeTab, setActiveTab] = useState("details");
  const [links, setLinks] = useState<string[]>([]);
  const [newLink, setNewLink] = useState("");
  const [materials, setMaterials] = useState<string[]>([]);
  const [newMaterial, setNewMaterial] = useState("");

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      content: "",
      priority: "medium",
      categoryId: undefined,
    }
  });

  // Reset form when opening/closing or switching notes
  useEffect(() => {
    if (open) {
      if (note) {
        form.reset({
          title: note.title,
          content: note.content,
          priority: note.priority as any,
          categoryId: note.categoryId || undefined,
        });
        setLinks(note.links || []);
        setMaterials(note.preferredMaterials || []);
      } else {
        form.reset({
          title: "",
          content: "",
          priority: "medium",
          categoryId: undefined,
        });
        setLinks([]);
        setMaterials([]);
      }
      setActiveTab("details");
    }
  }, [open, note, form]);

  const onSubmit = async (data: FormValues) => {
    const payload = {
      ...data,
      links,
      preferredMaterials: materials,
    };

    if (note) {
      await updateNote.mutateAsync({ id: note.id, ...payload });
    } else {
      await createNote.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  const handleEnhance = async () => {
    const currentContent = form.getValues("content");
    if (!note || !currentContent) return;

    // Save first if it's a new note, but simplified: only enhance existing notes for now 
    // or just pass content. The API requires ID, so let's stick to enhancing saved notes.
    // UX decision: Auto-save or require save first? Let's just enhance existing text for now.
    
    // Actually, API is POST /api/notes/:id/enhance, implies DB access. 
    // We'll update the content field with the result.
    
    const result = await enhanceNote.mutateAsync({ 
      id: note.id, 
      instruction: "Improve clarity and formatting" 
    });
    
    form.setValue("content", result.content);
  };

  const addLink = () => {
    if (newLink) {
      setLinks([...links, newLink]);
      setNewLink("");
    }
  };

  const addMaterial = () => {
    if (newMaterial) {
      setMaterials([...materials, newMaterial]);
      setNewMaterial("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 rounded-3xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full">
          {/* Header Image or Color could go here */}
          <div className="px-6 py-6 border-b border-border/50 flex items-center justify-between sticky top-0 bg-background/95 backdrop-blur z-10">
            <h2 className="font-display font-bold text-xl">
              {note ? "Edit Note" : "Create New Note"}
            </h2>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={createNote.isPending || updateNote.isPending}>
                {createNote.isPending || updateNote.isPending ? "Saving..." : "Save Note"}
              </Button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <Input 
              {...form.register("title")}
              className="text-2xl font-bold border-none px-0 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/50 h-auto"
              placeholder="Note Title..."
            />
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select 
                  value={form.watch("priority")} 
                  onValueChange={(v) => form.setValue("priority", v as any)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low Priority</SelectItem>
                    <SelectItem value="medium">Medium Priority</SelectItem>
                    <SelectItem value="high">High Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select 
                  value={form.watch("categoryId")?.toString() || "none"}
                  onValueChange={(v) => form.setValue("categoryId", v === "none" ? undefined : Number(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Category</SelectItem>
                    {categories?.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full justify-start h-auto p-1 bg-muted/50 rounded-xl">
                <TabsTrigger value="details" className="rounded-lg">Content</TabsTrigger>
                <TabsTrigger value="resources" className="rounded-lg">Resources & Links</TabsTrigger>
                <TabsTrigger value="attachments" className="rounded-lg" disabled={!note}>
                  Attachments {attachments?.length ? `(${attachments.length})` : ''}
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="details" className="mt-4 space-y-4">
                <div className="relative">
                  <Textarea 
                    {...form.register("content")}
                    className="min-h-[300px] resize-none font-sans text-base leading-relaxed p-4 rounded-xl border-border focus-visible:ring-primary/20"
                    placeholder="Write your thoughts here..."
                  />
                  {note && (
                    <Button 
                      type="button" 
                      size="sm" 
                      variant="secondary"
                      className="absolute bottom-4 right-4 gap-2 shadow-sm bg-background/80 backdrop-blur hover:bg-background text-primary"
                      onClick={handleEnhance}
                      disabled={enhanceNote.isPending}
                    >
                      <Wand2 className="w-3 h-3" />
                      {enhanceNote.isPending ? "Enhancing..." : "AI Enhance"}
                    </Button>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="resources" className="mt-4 space-y-6">
                {/* Links Section */}
                <div className="space-y-3">
                  <Label>External Links</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="https://example.com" 
                      value={newLink}
                      onChange={(e) => setNewLink(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLink())}
                    />
                    <Button type="button" size="icon" onClick={addLink}><Plus className="w-4 h-4" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {links.map((link, i) => (
                      <Badge key={i} variant="secondary" className="pl-2 pr-1 py-1 gap-1 flex items-center">
                        <a href={link} target="_blank" rel="noopener" className="hover:underline max-w-[200px] truncate block">
                          {link}
                        </a>
                        <Button 
                          type="button" variant="ghost" size="icon" className="h-4 w-4 rounded-full ml-1 hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setLinks(links.filter((_, idx) => idx !== i))}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Materials Section */}
                <div className="space-y-3">
                  <Label>Preferred Materials</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="e.g., Sketchbook, iPad, Pens..." 
                      value={newMaterial}
                      onChange={(e) => setNewMaterial(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterial())}
                    />
                    <Button type="button" size="icon" onClick={addMaterial}><Plus className="w-4 h-4" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {materials.map((mat, i) => (
                      <Badge key={i} variant="outline" className="pl-3 pr-1 py-1 gap-1">
                        {mat}
                        <Button 
                          type="button" variant="ghost" size="icon" className="h-4 w-4 rounded-full ml-1 hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setMaterials(materials.filter((_, idx) => idx !== i))}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="attachments" className="mt-4 space-y-4">
                {!note ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Save the note first to add attachments.
                  </div>
                ) : (
                  <>
                    <ObjectUploader
                      onGetUploadParameters={async (file) => {
                        const res = await fetch("/api/uploads/request-url", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            name: file.name,
                            size: file.size,
                            contentType: file.type,
                          }),
                        });
                        const { uploadURL } = await res.json();
                        return {
                          method: "PUT",
                          url: uploadURL,
                          headers: { "Content-Type": file.type },
                        };
                      }}
                      onComplete={async (result) => {
                        // For each successful upload, create attachment record
                        for (const file of result.successful) {
                          await createAttachment.mutateAsync({
                            noteId: note.id,
                            fileName: file.name,
                            fileType: file.type,
                            url: file.uploadURL // This might need adjustment depending on Uppy result format vs what we expect
                          });
                        }
                      }}
                    >
                      <div className="flex items-center gap-2">
                         <Paperclip className="w-4 h-4" /> Upload File
                      </div>
                    </ObjectUploader>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                      {attachments?.map((att) => (
                        <div key={att.id} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
                          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                            <Paperclip className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{att.fileName}</p>
                            <p className="text-xs text-muted-foreground uppercase">{att.fileType.split('/')[1]}</p>
                          </div>
                          <a href={att.url} target="_blank" rel="noopener" className="p-2 text-primary hover:bg-primary/10 rounded-full">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
