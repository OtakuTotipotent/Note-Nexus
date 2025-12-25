import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type Note, type CreateNoteRequest, type UpdateNoteRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useNotes(filters?: { search?: string; categoryId?: string; isFavorite?: string; isDeleted?: string }) {
  return useQuery({
    queryKey: [api.notes.list.path, filters],
    queryFn: async () => {
      const url = filters 
        ? `${api.notes.list.path}?${new URLSearchParams(filters as Record<string, string>).toString()}`
        : api.notes.list.path;
        
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch notes");
      return api.notes.list.responses[200].parse(await res.json());
    },
  });
}

export function useNote(id: number | null) {
  return useQuery({
    queryKey: [api.notes.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.notes.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch note");
      return api.notes.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateNote() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateNoteRequest) => {
      const res = await fetch(api.notes.create.path, {
        method: api.notes.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create note");
      }
      return api.notes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.notes.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
      toast({ title: "Note created", description: "Your note has been saved successfully." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

export function useUpdateNote() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & UpdateNoteRequest) => {
      const url = buildUrl(api.notes.update.path, { id });
      const res = await fetch(url, {
        method: api.notes.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to update note");
      return api.notes.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.notes.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

export function useDeleteNote() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, permanent = false }: { id: number, permanent?: boolean }) => {
      const url = buildUrl(api.notes.delete.path, { id });
      const res = await fetch(url, {
        method: api.notes.delete.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permanent }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to delete note");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.notes.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
      toast({ 
        title: variables.permanent ? "Note deleted forever" : "Note moved to trash", 
        description: variables.permanent ? "This action cannot be undone." : "You can restore it from the Recycle Bin."
      });
    },
  });
}

export function useRestoreNote() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.notes.restore.path, { id });
      const res = await fetch(url, {
        method: api.notes.restore.method,
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to restore note");
      return api.notes.restore.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.notes.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
      toast({ title: "Note restored", description: "The note is back in your main list." });
    },
  });
}

export function useEnhanceNote() {
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ id, instruction }: { id: number, instruction: string }) => {
      const url = buildUrl(api.notes.enhance.path, { id });
      const res = await fetch(url, {
        method: api.notes.enhance.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("AI Enhancement failed");
      return api.notes.enhance.responses[200].parse(await res.json());
    },
    onError: (error) => {
      toast({ title: "AI Error", description: error.message, variant: "destructive" });
    }
  });
}
