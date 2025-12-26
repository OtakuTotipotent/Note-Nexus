import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";
import { registerChatRoutes } from "./replit_integrations/chat";
import { registerImageRoutes } from "./replit_integrations/image";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth First
  await setupAuth(app);
  registerAuthRoutes(app);
  
  // Register Integrations
  registerChatRoutes(app);
  registerImageRoutes(app);
  registerObjectStorageRoutes(app);

  // Cleanup expired notes periodically (e.g., every hour)
  setInterval(() => {
    storage.cleanupExpiredNotes().catch(err => console.error("Failed to cleanup expired notes:", err));
  }, 60 * 60 * 1000);

  // === NOTES ROUTES ===
  app.get(api.notes.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const query = {
      search: req.query.search as string,
      isDeleted: req.query.isDeleted === "true",
      categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
      isFavorite: req.query.isFavorite === "true",
    };
    
    let notes = await storage.getNotes(userId, query);

    // Auto-seed for new users if no notes exist and no filters applied
    if (notes.length === 0 && !query.search && !query.isDeleted && !query.categoryId && !query.isFavorite) {
      const welcomeNote = await storage.createNote(userId, {
        title: "Welcome to your Notes App! 📝",
        content: "This is your first note. You can edit it, delete it, or create new ones.\n\nTry features like:\n- Setting priority levels\n- Organizing with categories\n- Using AI to enhance your notes\n- Attaching files\n\nEnjoy!",
        priority: "medium",
        isFavorite: true,
        isDeleted: false,
        preferredMaterials: [],
        links: []
      });
      notes = [welcomeNote];
    }

    res.json(notes);
  });

  app.get(api.notes.get.path, isAuthenticated, async (req: any, res) => {
    const note = await storage.getNote(Number(req.params.id));
    if (!note || note.userId !== req.user.claims.sub) {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.json(note);
  });

  app.post(api.notes.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const input = api.notes.create.input.parse(req.body);
      const note = await storage.createNote(userId, input);
      res.status(201).json(note);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.put(api.notes.update.path, isAuthenticated, async (req: any, res) => {
    try {
      const id = Number(req.params.id);
      const note = await storage.getNote(id);
      if (!note || note.userId !== req.user.claims.sub) {
        return res.status(404).json({ message: 'Note not found' });
      }

      const input = api.notes.update.input.parse(req.body);
      const updated = await storage.updateNote(id, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.notes.delete.path, isAuthenticated, async (req: any, res) => {
    const id = Number(req.params.id);
    const note = await storage.getNote(id);
    if (!note || note.userId !== req.user.claims.sub) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const permanent = req.body.permanent === true;
    await storage.deleteNote(id, permanent);
    res.status(204).send();
  });

  app.post(api.notes.restore.path, isAuthenticated, async (req: any, res) => {
    const id = Number(req.params.id);
    const note = await storage.getNote(id);
    if (!note || note.userId !== req.user.claims.sub) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const restored = await storage.restoreNote(id);
    res.json(restored);
  });

  app.post(api.notes.enhance.path, isAuthenticated, async (req: any, res) => {
    const id = Number(req.params.id);
    const note = await storage.getNote(id);
    if (!note || note.userId !== req.user.claims.sub) {
      return res.status(404).json({ message: 'Note not found' });
    }

    try {
      const { instruction } = req.body;
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: "You are a helpful assistant improving note content." },
          { role: "user", content: `Original content: "${note.content}". Instruction: ${instruction}` }
        ],
        max_completion_tokens: 1000,
      });

      const enhancedContent = response.choices[0]?.message?.content || note.content;
      res.json({ content: enhancedContent });
    } catch (error) {
      console.error("AI Enhance error:", error);
      res.status(500).json({ message: "Failed to enhance note" });
    }
  });

  // === CATEGORIES ROUTES ===
  app.get(api.categories.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const categories = await storage.getCategories(userId);
    res.json(categories);
  });

  app.post(api.categories.create.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const input = api.categories.create.input.parse(req.body);
    const category = await storage.createCategory(userId, input);
    res.status(201).json(category);
  });

  // === STATS ROUTES ===
  app.get(api.stats.get.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const stats = await storage.getStats(userId);
    res.json(stats);
  });

  // === ATTACHMENTS ROUTES ===
  app.get(api.attachments.list.path, isAuthenticated, async (req: any, res) => {
    const noteId = Number(req.params.noteId);
    // TODO: Check note ownership
    const attachments = await storage.getAttachments(noteId);
    res.json(attachments);
  });

  app.post(api.attachments.create.path, isAuthenticated, async (req: any, res) => {
    const noteId = Number(req.params.noteId);
    // TODO: Check note ownership
    const input = req.body; // Basic validation
    const attachment = await storage.createAttachment(noteId, input);
    res.status(201).json(attachment);
  });

  return httpServer;
}
