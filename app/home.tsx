import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from 'react-native';
import { GestureHandlerRootView, PanGestureHandler } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import Sidebar from '../components/Sidebar';
import { detectCrisis, getCrisisResources } from '../utils/crisisDetectionService';
import {
  loadConversationFromFirestore,
  loadUserPreferences,
  saveConversationToFirestore,
  saveUserPreferences
} from '../utils/firestoreChatService';
import { isGeminiConfigured, sendMessageToGemini, type GeminiMessage } from '../utils/geminiService';
import {
  getOfflineResponse,
  type Language
} from '../utils/offlineChatService';

type Message = {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
};

const SCREEN_WIDTH = Dimensions.get('window').width;
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.8;

export default function Home() {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [isOnline, setIsOnline] = useState(false);
  const [geminiHistory, setGeminiHistory] = useState<GeminiMessage[]>([]);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const typingAnimation = useRef(new Animated.Value(0)).current;
  const sidebarTranslateX = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  // Load preferences and history on mount
  useEffect(() => {
    loadPreferences();
    loadHistory();
    requestPermissions();
    checkOnlineStatus();
  }, []);

  const checkOnlineStatus = () => {
    const configured = isGeminiConfigured();
    setIsOnline(configured);
    console.log('Gemini configured:', configured);
  };

  const loadPreferences = async () => {
    try {
      const prefs = await loadUserPreferences();
      if (prefs && prefs.language) {
        setLanguage(prefs.language);
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
      // Fallback to default language
    }
  };

  const loadHistory = async () => {
    try {
      const history = await loadConversationFromFirestore();
      if (history.length > 0) {
        // Convert timestamp strings back to Date objects
        const messagesWithDates = history.map(msg => ({
          ...msg,
          timestamp: msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp)
        }));
        setMessages(messagesWithDates);
      } else {
        // Initial greeting
        const greeting: Message = {
          id: '1',
          text: language === 'en' 
            ? "Hello! I'm SautiCalm, your mental wellness companion. How are you feeling today?"
            : "Habari! Mimi ni SautiCalm, mwenzako wa afya ya akili. Unahisi vipi leo?",
          isUser: false,
          timestamp: new Date(),
        };
        setMessages([greeting]);
      }
    } catch (error) {
      console.error('Error loading history:', error);
      // Show initial greeting on error
      const greeting: Message = {
        id: '1',
        text: language === 'en' 
          ? "Hello! I'm SautiCalm, your mental wellness companion. How are you feeling today?"
          : "Habari! Mimi ni SautiCalm, mwenzako wa afya ya akili. Unahisi vipi leo?",
        isUser: false,
        timestamp: new Date(),
      };
      setMessages([greeting]);
    }
  };

  const requestPermissions = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Microphone access is needed for voice input'
        );
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
    }
  };

  useEffect(() => {
    if (isTyping) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(typingAnimation, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(typingAnimation, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [isTyping, typingAnimation]);

  // Save messages whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      // Debounce saving to avoid too many writes
      const timeoutId = setTimeout(() => {
        saveConversationToFirestore(messages).catch(err => {
          console.error('Failed to save conversation to Firestore:', err);
        });
      }, 1000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [messages]);

  const toggleLanguage = async () => {
    const newLanguage: Language = language === 'en' ? 'sw' : 'en';
    setLanguage(newLanguage);
    await saveUserPreferences({ language: newLanguage });
    
    Alert.alert(
      'Language Changed',
      newLanguage === 'en' ? 'Language set to English' : 'Lugha imewekwa Kiswahili'
    );
  };

  const speakMessage = async (text: string) => {
    try {
      setIsSpeaking(true);
        // Use expo-speech
        const speechLanguage = language === 'en' ? 'en-US' : 'sw-KE';
        await Speech.speak(text, {
          language: speechLanguage,
          pitch: 1.0,
          rate: 0.85,
          onDone: () => setIsSpeaking(false),
          onError: () => setIsSpeaking(false),
        });
    } catch (error) {
      console.error('Error speaking message:', error);
      setIsSpeaking(false);
    }
  };

  const sendMessage = async () => {
    if (message.trim() === '') return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      text: message,
      isUser: true,
      timestamp: new Date(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    
    // Check for crisis keywords
    if (detectCrisis(message, language)) {
      const resources = getCrisisResources(language);
      Alert.alert(
        resources.title,
        resources.message,
        [
          {
            text: language === 'en' ? 'Cancel' : 'Ghairi',
            style: 'cancel',
          },
          {
            text: resources.buttonText,
            onPress: () => router.push('/professional'),
            style: 'default',
          },
        ]
      );
    }
    
    setMessage('');
    
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
    
    setIsTyping(true);
    
    try {
      let aiResponse: string;
      
      if (isOnline) {
        // Use Gemini API
        aiResponse = await sendMessageToGemini(
          userMessage.text,
          language,
          geminiHistory
        );
        
        // Update Gemini history
        setGeminiHistory(prev => [
          ...prev,
          { role: 'user', parts: userMessage.text },
          { role: 'model', parts: aiResponse }
        ]);
      } else {
        // Fallback to offline responses
        await new Promise(resolve => setTimeout(resolve, 1000));
        aiResponse = getOfflineResponse(userMessage.text, language);
      }
      
      setIsTyping(false);
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error getting AI response:', error);
      setIsTyping(false);
      
      // Fallback to offline response on error
      const aiResponse = getOfflineResponse(userMessage.text, language);
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      
      Alert.alert(
        'Connection Issue',
        'Using offline mode. Check your internet connection for AI-powered responses.'
      );
    }
  };

  const formatTime = (date: Date) => {
    // Convert to Date object if it's a string
    const dateObj = date instanceof Date ? date : new Date(date);
    return dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View
      style={[
        styles.messageContainer,
        item.isUser ? styles.userMessage : styles.botMessage,
      ]}
    >
      {!item.isUser && (
        <View style={styles.botAvatar}>
          <Ionicons name="heart" size={16} color="white" />
        </View>
      )}
      <View
        style={[
          styles.messageBubble,
          item.isUser ? styles.userBubble : styles.botBubble,
        ]}
      >
        <Text
          style={[
            styles.messageText,
            item.isUser ? styles.userText : styles.botText,
          ]}
        >
          {item.text}
        </Text>
        <Text
          style={[
            styles.messageTime,
            item.isUser ? styles.userTime : styles.botTime,
          ]}
        >
          {formatTime(item.timestamp)}
        </Text>
      </View>
      {!item.isUser && (
        <TouchableOpacity
          style={styles.speakerButton}
          onPress={() => speakMessage(item.text)}
          disabled={isSpeaking}
        >
          <Ionicons
            name={isSpeaking ? "volume-high" : "volume-medium-outline"}
            size={20}
            color="#4A90E2"
          />
        </TouchableOpacity>
      )}
      {item.isUser && <View style={styles.userAvatar} />}
    </View>
  );

  const renderTypingIndicator = () => {
    if (!isTyping) return null;
    
    const opacity = typingAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    });

    return (
      <View style={[styles.messageContainer, styles.botMessageContainer]}>
        <View style={styles.botAvatar}>
          <Ionicons name="heart" size={16} color="white" />
        </View>
        <View style={[styles.messageBubble, styles.botBubble]}>
          <Animated.View style={[styles.typingIndicator, { opacity }]}>
            <View style={styles.typingDot} />
            <View style={styles.typingDot} />
            <View style={styles.typingDot} />
          </Animated.View>
        </View>
      </View>
    );
  };

  const navigateToVoiceChat = () => {
    router.push('/voice');
  };

  const openSidebar = () => {
    setSidebarVisible(true);
    Animated.parallel([
      Animated.spring(sidebarTranslateX, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeSidebar = () => {
    Animated.parallel([
      Animated.spring(sidebarTranslateX, {
        toValue: -SIDEBAR_WIDTH,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSidebarVisible(false);
    });
  };

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: sidebarTranslateX } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.oldState === 4) {
      const { translationX, velocityX } = event.nativeEvent;
      
      if (translationX > 50 || velocityX > 500) {
        openSidebar();
      } else if (translationX < -50 || velocityX < -500) {
        closeSidebar();
      } else {
        // Reset to closed position
        Animated.spring(sidebarTranslateX, {
          toValue: sidebarVisible ? 0 : -SIDEBAR_WIDTH,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <LinearGradient
          colors={['#4A90E2', '#5BA3F5', '#6FB5FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <TouchableOpacity onPress={openSidebar} style={styles.menuButton}>
                <Ionicons name="menu" size={28} color="white" />
              </TouchableOpacity>
              <View style={styles.headerIcon}>
                <Ionicons name="heart" size={24} color="white" />
              </View>
              <View>
                <Text style={styles.headerTitle}>SautiCalm</Text>
                <Text style={styles.headerSubtitle}>
                  {language === 'en' ? 'Your mental companion' : 'Mwenzako wa afya'}
                  {isOnline ? ' 🟢' : ' 🔴'}
                </Text>
              </View>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.languageButton} 
                onPress={toggleLanguage}
              >
                <Text style={styles.languageText}>{language === 'en' ? 'EN' : 'SW'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
        
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
          activeOffsetX={[-10, 100]}
          failOffsetX={[-100, 10]}
        >
          <Animated.View style={{ flex: 1 }}>
            <KeyboardAvoidingView 
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={styles.keyboardAvoidContainer}
              keyboardVerticalOffset={0}
            >
              <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.messageList}
                ListFooterComponent={renderTypingIndicator}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={true}
              />
              
              <View style={styles.inputWrapper}>
                <View style={styles.inputContainer}>
                  <TouchableOpacity 
                    style={styles.attachButton}
                    onPress={navigateToVoiceChat}
                  >
                    <Ionicons 
                      name="mic-outline"
                      size={24} 
                      color="#4A90E2"
                    />
                  </TouchableOpacity>
                  <TextInput
                    style={styles.input}
                    placeholder={language === 'en' ? "Share your thoughts..." : "Shiriki mawazo yako..."}
                    placeholderTextColor="#999"
                    value={message}
                    onChangeText={setMessage}
                    multiline
                    maxLength={500}
                  />
                  <TouchableOpacity 
                    style={[styles.sendButton, message.trim() === '' && styles.sendButtonDisabled]} 
                    onPress={sendMessage}
                    disabled={message.trim() === ''}
                  >
                    <Ionicons name="send" size={20} color="white" />
                  </TouchableOpacity>
                </View>
              </View>
            </KeyboardAvoidingView>
          </Animated.View>
        </PanGestureHandler>

        {/* Sidebar Modal */}
        <Modal
          visible={sidebarVisible}
          transparent
          animationType="none"
          onRequestClose={closeSidebar}
        >
          <View style={styles.modalContainer}>
            <TouchableWithoutFeedback onPress={closeSidebar}>
              <Animated.View 
                style={[
                  styles.overlay,
                  {
                    opacity: overlayOpacity,
                  }
                ]} 
              />
            </TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.sidebarContainer,
                {
                  transform: [{ translateX: sidebarTranslateX }],
                },
              ]}
            >
              <Sidebar onClose={closeSidebar} />
            </Animated.View>
          </View>
        </Modal>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFB',
  },
  keyboardAvoidContainer: {
    flex: 1,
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  profileButton: {
    padding: 4,
  },
  helpButton: {
    padding: 8,
    marginRight: 8,
  },
  iconButton: {
    padding: 8,
  },
  messageList: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    flexGrow: 1,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  botMessageContainer: {
    justifyContent: 'flex-start',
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
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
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
  attachButton: {
    padding: 8,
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
  menuButton: {
    padding: 4,
    marginRight: 8,
  },
  modalContainer: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sidebarContainer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 16,
  },
});