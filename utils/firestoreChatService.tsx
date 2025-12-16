// utils/firestoreChatService.ts
import {
    arrayUnion,
    doc,
    getDoc,
    serverTimestamp,
    setDoc,
    updateDoc
} from 'firebase/firestore';
import { auth, db } from '../firebase';

export interface FirestoreMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export interface UserPreferences {
  language: 'en' | 'sw';
  useElevenLabs?: boolean;
  updatedAt: any;
}

/**
 * Save a message to the user's conversation history in Firestore
 */
export const saveMessageToFirestore = async (message: FirestoreMessage): Promise<void> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.warn('No authenticated user, skipping Firestore save');
      return;
    }

    const userConversationRef = doc(db, 'conversations', userId);
    
    // Create or update the conversation document
    const conversationDoc = await getDoc(userConversationRef);
    
    if (!conversationDoc.exists()) {
      // Create new conversation document
      await setDoc(userConversationRef, {
        userId,
        messages: [message],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      // Update existing conversation
      await updateDoc(userConversationRef, {
        messages: arrayUnion(message),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error saving message to Firestore:', error);
    throw error;
  }
};

/**
 * Save multiple messages (batch save)
 */
export const saveConversationToFirestore = async (messages: FirestoreMessage[]): Promise<void> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.warn('No authenticated user, skipping Firestore save');
      return;
    }

    const userConversationRef = doc(db, 'conversations', userId);
    
    await setDoc(userConversationRef, {
      userId,
      messages,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.error('Error saving conversation to Firestore:', error);
    throw error;
  }
};

/**
 * Load conversation history from Firestore
 */
export const loadConversationFromFirestore = async (): Promise<FirestoreMessage[]> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.warn('No authenticated user, returning empty conversation');
      return [];
    }

    const userConversationRef = doc(db, 'conversations', userId);
    const conversationDoc = await getDoc(userConversationRef);
    
    if (conversationDoc.exists()) {
      const data = conversationDoc.data();
      const messages = data.messages || [];
      
      // Convert Firestore timestamps back to Date objects
      return messages.map((msg: any) => ({
        ...msg,
        timestamp: msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp),
      }));
    }
    
    return [];
  } catch (error) {
    console.error('Error loading conversation from Firestore:', error);
    return [];
  }
};

/**
 * Clear conversation history for the current user
 */
export const clearConversationInFirestore = async (): Promise<void> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.warn('No authenticated user');
      return;
    }

    const userConversationRef = doc(db, 'conversations', userId);
    
    await updateDoc(userConversationRef, {
      messages: [],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error clearing conversation in Firestore:', error);
    throw error;
  }
};

/**
 * Save user preferences to Firestore
 */
export const saveUserPreferences = async (preferences: Partial<UserPreferences>): Promise<void> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.warn('No authenticated user, skipping preferences save');
      return;
    }

    const userPrefsRef = doc(db, 'userPreferences', userId);
    
    await setDoc(userPrefsRef, {
      ...preferences,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.error('Error saving user preferences to Firestore:', error);
    throw error;
  }
};

/**
 * Load user preferences from Firestore
 */
export const loadUserPreferences = async (): Promise<UserPreferences | null> => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      console.warn('No authenticated user, returning null preferences');
      return null;
    }

    const userPrefsRef = doc(db, 'userPreferences', userId);
    const prefsDoc = await getDoc(userPrefsRef);
    
    if (prefsDoc.exists()) {
      return prefsDoc.data() as UserPreferences;
    }
    
    return null;
  } catch (error) {
    console.error('Error loading user preferences from Firestore:', error);
    return null;
  }
};

/**
 * Get conversation statistics for the current user
 */
export const getUserConversationStats = async () => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      return null;
    }

    const userConversationRef = doc(db, 'conversations', userId);
    const conversationDoc = await getDoc(userConversationRef);
    
    if (conversationDoc.exists()) {
      const data = conversationDoc.data();
      const messages = data.messages || [];
      
      return {
        totalMessages: messages.length,
        userMessages: messages.filter((m: any) => m.isUser).length,
        aiMessages: messages.filter((m: any) => !m.isUser).length,
        firstMessageDate: data.createdAt?.toDate(),
        lastMessageDate: data.updatedAt?.toDate(),
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error getting conversation stats:', error);
    return null;
  }
};