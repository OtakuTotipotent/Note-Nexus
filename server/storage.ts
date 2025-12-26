import { db } from "./db";
import { 
  notes, categories, attachments,
  type CreateNoteRequest, type UpdateNoteRequest, 
  type CreateCategoryRequest, type CreateAttachmentRequest,
  type Note, type Category, type Attachment
} from "@shared/schema";
import { eq, and, gt, desc, lt } from "drizzle-orm";

export interface IStorage {
  // Notes
  getNotes(userId: string, query?: { search?: string, isDeleted?: boolean, categoryId?: number, isFavorite?: boolean }): Promise<Note[]>;
  getNote(id: number): Promise<Note | undefined>;
  createNote(userId: string, note: CreateNoteRequest): Promise<Note>;
  updateNote(id: number, updates: UpdateNoteRequest): Promise<Note>;
  deleteNote(id: number, permanent?: boolean): Promise<void>;
  restoreNote(id: number): Promise<Note | undefined>;
  
  // Categories
  getCategories(userId: string): Promise<Category[]>;
  createCategory(userId: string, category: CreateCategoryRequest): Promise<Category>;
  
  // Attachments
  getAttachments(noteId: number): Promise<Attachment[]>;
  createAttachment(noteId: number, attachment: CreateAttachmentRequest): Promise<Attachment>;

  // Stats
  getStats(userId: string): Promise<{ totalNotes: number; deletedNotes: number; importantNotes: number }>;
  
  // Cleanup
  cleanupExpiredNotes(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getNotes(userId: string, query?: { search?: string, isDeleted?: boolean, categoryId?: number, isFavorite?: boolean }): Promise<Note[]> {
    let conditions = [eq(notes.userId, userId)];
    
    if (query?.isDeleted !== undefined) {
      conditions.push(eq(notes.isDeleted, query.isDeleted));
    } else {
      // Default to NOT deleted if not specified
      conditions.push(eq(notes.isDeleted, false));
    }

    if (query?.categoryId) {
      conditions.push(eq(notes.categoryId, query.categoryId));
    }

    if (query?.isFavorite) {
      conditions.push(eq(notes.isFavorite, query.isFavorite));
    }

    // TODO: Add search (ilike) if needed, but drizzle-orm/pg-core text search is simple
    
    return await db.select().from(notes).where(and(...conditions)).orderBy(desc(notes.updatedAt));
  }

  async getNote(id: number): Promise<Note | undefined> {
    const [note] = await db.select().from(notes).where(eq(notes.id, id));
    return note;
  }

  async createNote(userId: string, note: CreateNoteRequest): Promise<Note> {
    const [newNote] = await db.insert(notes).values({ ...note, userId }).returning();
    return newNote;
  }

  async updateNote(id: number, updates: UpdateNoteRequest): Promise<Note> {
    const [updated] = await db.update(notes)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(notes.id, id))
      .returning();
    return updated;
  }

  async deleteNote(id: number, permanent: boolean = false): Promise<void> {
    if (permanent) {
      await db.delete(notes).where(eq(notes.id, id));
    } else {
      await db.update(notes)
        .set({ isDeleted: true, deletedAt: new Date() })
        .where(eq(notes.id, id));
    }
  }

  async restoreNote(id: number): Promise<Note | undefined> {
    const [restored] = await db.update(notes)
      .set({ isDeleted: false, deletedAt: null })
      .where(eq(notes.id, id))
      .returning();
    return restored;
  }

  async getCategories(userId: string): Promise<Category[]> {
    return await db.select().from(categories).where(eq(categories.userId, userId));
  }

  async createCategory(userId: string, category: CreateCategoryRequest): Promise<Category> {
    const [newCat] = await db.insert(categories).values({ ...category, userId }).returning();
    return newCat;
  }

  async getAttachments(noteId: number): Promise<Attachment[]> {
    return await db.select().from(attachments).where(eq(attachments.noteId, noteId));
  }

  async createAttachment(noteId: number, attachment: CreateAttachmentRequest): Promise<Attachment> {
    const [newAtt] = await db.insert(attachments).values({ ...attachment, noteId }).returning();
    return newAtt;
  }

  async getStats(userId: string): Promise<{ totalNotes: number; deletedNotes: number; importantNotes: number }> {
    const allNotes = await db.select().from(notes).where(eq(notes.userId, userId));
    
    return {
      totalNotes: allNotes.filter(n => !n.isDeleted).length,
      deletedNotes: allNotes.filter(n => n.isDeleted).length,
      importantNotes: allNotes.filter(n => !n.isDeleted && n.priority === 'high').length,
    };
  }

  async cleanupExpiredNotes(): Promise<void> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    await db.delete(notes)
      .where(and(
        eq(notes.isDeleted, true),
        // isNotNull is not directly exported by drizzle-orm in some versions, but we can check deletedAt is not null
        // actually isNotNull is available in drizzle-orm. Let's make sure to import it or use sql`... IS NOT NULL`
        // simplest is just lt(deletedAt, thirtyDaysAgo) which implies it's not null and is a valid date
        lt(notes.deletedAt, thirtyDaysAgo)
      ));
  }
}

export const storage = new DatabaseStorage();
