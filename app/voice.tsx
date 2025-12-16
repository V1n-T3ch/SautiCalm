import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  isGeminiRealtimeConfigured,
  speakWithGeminiRealtime,
} from '../utils/geminiRealtimeService';
import { isGeminiConfigured, sendMessageToGemini, type GeminiMessage } from '../utils/geminiService';
import {
  getOfflineResponse,
  loadLanguagePreference,
  type Language
} from '../utils/offlineChatService';

type Message = {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
};

export default function VoiceChat() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [isOnline, setIsOnline] = useState(false);
  const [geminiHistory, setGeminiHistory] = useState<GeminiMessage[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [useGeminiRealtime, setUseGeminiRealtime] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const currentSpeakingRef = useRef<string>('');

  useEffect(() => {
    loadPreferences();
    checkOnlineStatus();
    setUseGeminiRealtime(isGeminiRealtimeConfigured());
  }, []);

  useEffect(() => {
    // Add welcome message after language is loaded
    if (language) {
      addMessage(
        language === 'en' 
          ? "Hi! I'm here to listen. Type your message, and I'll respond with voice."
          : "Hujambo! Niko hapa kusikiliza. Andika ujumbe wako, nami nitajibu kwa sauti.",
        false
      );
    }
  }, [language]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (messages.length > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const checkOnlineStatus = () => {
    const configured = isGeminiConfigured();
    setIsOnline(configured);
  };

  const loadPreferences = async () => {
    const savedLanguage = await loadLanguagePreference();
    setLanguage(savedLanguage);
  };

  const addMessage = (text: string, isUser: boolean) => {
    const newMessage: Message = {
      id: Date.now().toString() + Math.random(),
      text,
      isUser,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isProcessing) return;

    const userMessage = inputText.trim();
    setInputText('');
    addMessage(userMessage, true);
    
    await processMessage(userMessage);
  };

  const processMessage = async (text: string) => {
    try {
      setIsProcessing(true);
      let aiResponse: string;
      
      if (isOnline) {
        aiResponse = await sendMessageToGemini(text, language, geminiHistory);
        setGeminiHistory(prev => [
          ...prev,
          { role: 'user', parts: text },
          { role: 'model', parts: aiResponse }
        ]);
      } else {
        await new Promise(resolve => setTimeout(resolve, 1000));
        aiResponse = getOfflineResponse(text, language);
      }
      
      addMessage(aiResponse, false);
      setIsProcessing(false);
      
      // Speak the response
      await speakResponse(aiResponse);
    } catch (error) {
      console.error('Error processing message:', error);
      setIsProcessing(false);
      
      const fallbackResponse = getOfflineResponse(text, language);
      addMessage(fallbackResponse, false);
      await speakResponse(fallbackResponse);
    }
  };

  const speakResponse = async (text: string) => {
    // Stop any currently playing speech
    if (isSpeaking) {
      stopSpeaking();
    }

    try {
      currentSpeakingRef.current = text;

      // Try Gemini Realtime first
      if (useGeminiRealtime) {
        try {
          await speakWithGeminiRealtime(
            text,
            { voice: 'Aoede', language },
            () => setIsSpeaking(true),
            () => {
              if (currentSpeakingRef.current === text) {
                setIsSpeaking(false);
              }
            }
          );
          return;
        } catch (geminiError) {
          console.log('Gemini Realtime failed, using fallback:', geminiError);
        }
      }

      // Fallback to expo-speech
      setIsSpeaking(true);
      const speechLanguage = language === 'en' ? 'en-US' : 'sw-KE';
      
      await Speech.speak(text, {
        language: speechLanguage,
        pitch: 1.05,
        rate: 0.88,
        onDone: () => {
          if (currentSpeakingRef.current === text) {
            setIsSpeaking(false);
          }
        },
        onError: () => {
          if (currentSpeakingRef.current === text) {
            setIsSpeaking(false);
          }
        },
      });
    } catch (error) {
      console.error('Error speaking response:', error);
      setIsSpeaking(false);
    }
  };

  const stopSpeaking = () => {
    currentSpeakingRef.current = '';
    Speech.stop();
    setIsSpeaking(false);
  };

  const replayMessage = async (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      await speakResponse(text);
    }
  };

  const toggleLanguage = () => {
    const newLanguage = language === 'en' ? 'sw' : 'en';
    setLanguage(newLanguage);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#4A90E2', '#5BA3F5', '#6FB5FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.headerIcon}>
              <Ionicons name="volume-high" size={24} color="white" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Voice Assistant</Text>
              <Text style={styles.headerSubtitle}>
                {language === 'en' ? 'AI with Voice Response' : 'AI na Jibu la Sauti'}
                {isOnline ? ' 🟢' : ' 🔴'}
                {useGeminiRealtime ? ' ⭐' : ''}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={toggleLanguage} style={styles.languageButton}>
            <Text style={styles.languageText}>{language === 'en' ? 'EN' : 'SW'}</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView 
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={90}
      >
        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageContainer,
                message.isUser ? styles.userMessage : styles.botMessage,
              ]}
            >
              {!message.isUser && (
                <View style={styles.botAvatar}>
                  <Ionicons name="heart" size={16} color="#4A90E2" />
                </View>
              )}
              <View
                style={[
                  styles.messageBubble,
                  message.isUser ? styles.userBubble : styles.botBubble,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    message.isUser ? styles.userText : styles.botText,
                  ]}
                >
                  {message.text}
                </Text>
                <Text
                  style={[
                    styles.messageTime,
                    message.isUser ? styles.userTime : styles.botTime,
                  ]}
                >
                  {formatTime(message.timestamp)}
                </Text>
              </View>
              {!message.isUser && (
                <TouchableOpacity
                  style={styles.speakerButton}
                  onPress={() => replayMessage(message.text)}
                >
                  <Ionicons
                    name={isSpeaking ? "volume-high" : "volume-medium-outline"}
                    size={20}
                    color="#4A90E2"
                  />
                </TouchableOpacity>
              )}
              {message.isUser && (
                <View style={styles.userAvatar}>
                  <Ionicons name="person" size={16} color="white" />
                </View>
              )}
            </View>
          ))}
          
          {isProcessing && (
            <View style={styles.typingContainer}>
              <View style={styles.botAvatar}>
                <Ionicons name="heart" size={16} color="#4A90E2" />
              </View>
              <View style={styles.typingIndicator}>
                <View style={styles.typingDot} />
                <View style={styles.typingDot} />
                <View style={styles.typingDot} />
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputWrapper}>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder={
                language === 'en'
                  ? 'Type your message...'
                  : 'Andika ujumbe wako...'
              }
              placeholderTextColor="#999"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={500}
              editable={!isProcessing}
              onSubmitEditing={handleSendMessage}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isProcessing) && styles.sendButtonDisabled,
              ]}
              onPress={handleSendMessage}
              disabled={!inputText.trim() || isProcessing}
            >
              <Ionicons
                name="send"
                size={20}
                color="white"
              />
            </TouchableOpacity>
          </View>
          {useGeminiRealtime && (
            <Text style={styles.premiumBadge}>
              ⭐ Premium Voice Quality
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFB',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: 12,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  languageButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  languageText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  content: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  userMessage: {
    justifyContent: 'flex-end',
  },
  botMessage: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 14,
    borderRadius: 20,
  },
  userBubble: {
    backgroundColor: '#4A90E2',
    borderBottomRightRadius: 4,
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  botBubble: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  userText: {
    color: 'white',
  },
  botText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 10,
    marginTop: 4,
  },
  userTime: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  botTime: {
    color: '#999',
  },
  speakerButton: {
    padding: 4,
    marginLeft: 8,
  },
  botAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E8F4FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4A90E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4A90E2',
    marginHorizontal: 2,
  },
  inputWrapper: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 12 : 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    borderRadius: 24,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    maxHeight: 100,
    color: '#333',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4A90E2',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: '#CCC',
    shadowOpacity: 0,
    elevation: 0,
  },
  premiumBadge: {
    fontSize: 11,
    color: '#FFD700',
    fontWeight: 'bold',
    marginTop: 8,
    textAlign: 'center',
  },
});