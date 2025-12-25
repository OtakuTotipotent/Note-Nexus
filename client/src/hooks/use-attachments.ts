import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type CreateAttachmentRequest } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useAttachments(noteId: number | null) {
  return useQuery({
    queryKey: [api.attachments.list.path, noteId],
    enabled: !!noteId,
    queryFn: async () => {
      if (!noteId) return [];
      const url = buildUrl(api.attachments.list.path, { noteId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch attachments");
      return api.attachments.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateAttachment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ noteId, ...data }: { noteId: number } & Omit<CreateAttachmentRequest, 'noteId'>) => {
      const url = buildUrl(api.attachments.create.path, { noteId });
      const res = await fetch(url, {
        method: api.attachments.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to save attachment info");
      return api.attachments.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.attachments.list.path, variables.noteId] });
      toast({ title: "Attachment uploaded" });
    },
  });
}
