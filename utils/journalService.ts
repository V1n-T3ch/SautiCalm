import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    where
} from 'firebase/firestore';
import { auth, db } from '../firebase';

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  mood: 'very_sad' | 'sad' | 'neutral' | 'happy' | 'very_happy';
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FirestoreJournalEntry extends Omit<JournalEntry, 'createdAt' | 'updatedAt'> {
  createdAt: any;
  updatedAt: any;
}

/**
 * Create a new journal entry
 */
export const createJournalEntry = async (
  title: string,
  content: string,
  mood: JournalEntry['mood'],
  tags: string[] = []
): Promise<string> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('No authenticated user');
    }

    const journalRef = doc(collection(db, 'journals'));
    const entryId = journalRef.id;

    await setDoc(journalRef, {
      id: entryId,
      userId,
      title,
      content,
      mood,
      tags,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return entryId;
  } catch (error) {
    console.error('Error creating journal entry:', error);
    throw error;
  }
};

/**
 * Update an existing journal entry
 */
export const updateJournalEntry = async (
  entryId: string,
  updates: Partial<Pick<JournalEntry, 'title' | 'content' | 'mood' | 'tags'>>
): Promise<void> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('No authenticated user');
    }

    const journalRef = doc(db, 'journals', entryId);
    const journalDoc = await getDoc(journalRef);

    if (!journalDoc.exists()) {
      throw new Error('Journal entry not found');
    }

    if (journalDoc.data().userId !== userId) {
      throw new Error('Unauthorized');
    }

    await setDoc(journalRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.error('Error updating journal entry:', error);
    throw error;
  }
};

/**
 * Delete a journal entry
 */
export const deleteJournalEntry = async (entryId: string): Promise<void> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('No authenticated user');
    }

    const journalRef = doc(db, 'journals', entryId);
    const journalDoc = await getDoc(journalRef);

    if (!journalDoc.exists()) {
      throw new Error('Journal entry not found');
    }

    if (journalDoc.data().userId !== userId) {
      throw new Error('Unauthorized');
    }

    await deleteDoc(journalRef);
  } catch (error) {
    console.error('Error deleting journal entry:', error);
    throw error;
  }
};

/**
 * Get a single journal entry
 */
export const getJournalEntry = async (entryId: string): Promise<JournalEntry | null> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('No authenticated user');
    }

    const journalRef = doc(db, 'journals', entryId);
    const journalDoc = await getDoc(journalRef);

    if (!journalDoc.exists()) {
      return null;
    }

    const data = journalDoc.data() as FirestoreJournalEntry;

    if (data.userId !== userId) {
      throw new Error('Unauthorized');
    }

    return {
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  } catch (error) {
    console.error('Error getting journal entry:', error);
    return null;
  }
};

/**
 * Get all journal entries for the current user
 */
export const getUserJournalEntries = async (limitCount: number = 50): Promise<JournalEntry[]> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('No authenticated user');
    }

    const journalsRef = collection(db, 'journals');
    const q = query(
      journalsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const entries: JournalEntry[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data() as FirestoreJournalEntry;
      entries.push({
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      });
    });

    return entries;
  } catch (error) {
    console.error('Error getting journal entries:', error);
    return [];
  }
};

/**
 * Get journal entries by mood
 */
export const getJournalEntriesByMood = async (
  mood: JournalEntry['mood'],
  limitCount: number = 20
): Promise<JournalEntry[]> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('No authenticated user');
    }

    const journalsRef = collection(db, 'journals');
    const q = query(
      journalsRef,
      where('userId', '==', userId),
      where('mood', '==', mood),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const entries: JournalEntry[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data() as FirestoreJournalEntry;
      entries.push({
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      });
    });

    return entries;
  } catch (error) {
    console.error('Error getting journal entries by mood:', error);
    return [];
  }
};

/**
 * Get journal statistics for the current user
 */
export const getJournalStats = async () => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      return null;
    }

    const entries = await getUserJournalEntries(1000);

    const moodCounts = {
      very_sad: 0,
      sad: 0,
      neutral: 0,
      happy: 0,
      very_happy: 0,
    };

    entries.forEach(entry => {
      moodCounts[entry.mood]++;
    });

    return {
      totalEntries: entries.length,
      moodCounts,
      lastEntryDate: entries.length > 0 ? entries[0].createdAt : null,
    };
  } catch (error) {
    console.error('Error getting journal stats:', error);
    return null;
  }
};
