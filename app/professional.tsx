import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfessionalHelp() {
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'sw'>('en');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');

  const resources = {
    en: {
      title: 'Connect with a Professional',
      subtitle: 'Get immediate support from licensed therapists',
      hotlines: [
        { 
          name: 'National Suicide Prevention Lifeline (US)', 
          number: '988', 
          description: '24/7 free and confidential support' 
        },
        { 
          name: 'Crisis Text Line (US)', 
          number: '741741', 
          description: 'Text HOME for immediate support' 
        },
        { 
          name: 'SAMHSA National Helpline (US)', 
          number: '1-800-662-4357', 
          description: 'Substance abuse and mental health services' 
        },
      ],
      kenyaHotlines: [
        {
          name: 'Kenya Red Cross',
          number: '1199',
          description: '24/7 Toll-free emergency medical and tele-counseling'
        },
        {
          name: 'Befrienders Kenya',
          number: '+254722178177',
          description: 'Suicide prevention and emotional support'
        },
        {
          name: 'Childline Kenya',
          number: '116',
          description: '24/7 Toll-free support for youth under 18'
        },
        {
          name: 'Niskize Counseling',
          number: '0900620800',
          description: '24-hour counseling call center'
        },
        {
          name: 'National Emergency',
          number: '999',
          description: 'Police and general emergencies'
        },
      ],
      international: [
        { name: 'Befrienders Worldwide', url: 'https://www.befrienders.org' },
        { name: 'International Association for Suicide Prevention', url: 'https://www.iasp.info/resources/Crisis_Centres/' },
      ],
    },
    sw: {
      title: 'Wasiliana na Mtaalamu',
      subtitle: 'Pata msaada wa haraka kutoka kwa wataalam wa afya ya akili',
      hotlines: [
        { 
          name: 'National Suicide Prevention Lifeline (US)', 
          number: '988', 
          description: 'Msaada wa bure saa 24/7' 
        },
        { 
          name: 'Crisis Text Line (US)', 
          number: '741741', 
          description: 'Tuma HOME kupata msaada wa haraka' 
        },
        { 
          name: 'SAMHSA National Helpline (US)', 
          number: '1-800-662-4357', 
          description: 'Huduma za matumizi ya dawa na afya ya akili' 
        },
      ],
      kenyaHotlines: [
        {
          name: 'Kenya Red Cross',
          number: '1199',
          description: 'Bure saa 24/7 - Dharura za kimatibabu na ushauri'
        },
        {
          name: 'Befrienders Kenya',
          number: '+254722178177',
          description: 'Kuzuia kujiua na msaada wa kihisia'
        },
        {
          name: 'Childline Kenya',
          number: '116',
          description: 'Bure saa 24/7 - Msaada kwa vijana chini ya miaka 18'
        },
        {
          name: 'Niskize',
          number: '0900620800',
          description: 'Kituo cha ushauri cha masaa 24'
        },
        {
          name: 'Dharura ya Taifa',
          number: '999',
          description: 'Polisi na dharura za jumla'
        },
      ],
      international: [
        { name: 'Befrienders Worldwide', url: 'https://www.befrienders.org' },
        { name: 'IASP Crisis Centres', url: 'https://www.iasp.info/resources/Crisis_Centres/' },
      ],
    },
  };

  const content = resources[selectedLanguage];

  const handleCallHotline = (number: string) => {
    const phoneNumber = Platform.OS === 'ios' ? `telprompt:${number}` : `tel:${number}`;
    Linking.canOpenURL(phoneNumber).then(supported => {
      if (supported) {
        Linking.openURL(phoneNumber);
      } else {
        Alert.alert('Error', 'Unable to make phone calls on this device');
      }
    });
  };

  const handleOpenWebsite = (url: string) => {
    Linking.canOpenURL(url).then(supported => {
      if (supported) {
        Linking.openURL(url);
      }
    });
  };

  const handleRequestCallback = () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert(
        selectedLanguage === 'en' ? 'Missing Information' : 'Taarifa Zinazokosekana',
        selectedLanguage === 'en' 
          ? 'Please provide your name and phone number' 
          : 'Tafadhali toa jina lako na nambari ya simu'
      );
      return;
    }

    Alert.alert(
      selectedLanguage === 'en' ? 'Request Submitted' : 'Ombi Limewasilishwa',
      selectedLanguage === 'en'
        ? 'A mental health professional will contact you within 24 hours. If this is an emergency, please call one of the hotlines immediately.'
        : 'Mtaalamu wa afya ya akili atawasiliana nawe ndani ya masaa 24. Ikiwa hii ni dharura, tafadhali piga simu moja ya msaada haraka.',
      [{ text: 'OK' }]
    );

    setName('');
    setPhone('');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#E74C3C', '#C0392B', '#922B21']}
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
              <Ionicons name="medkit" size={24} color="white" />
            </View>
            <View>
              <Text style={styles.headerTitle}>{content.title}</Text>
              <Text style={styles.headerSubtitle}>{content.subtitle}</Text>
            </View>
          </View>
          <TouchableOpacity 
            onPress={() => setSelectedLanguage(selectedLanguage === 'en' ? 'sw' : 'en')} 
            style={styles.languageButton}
          >
            <Text style={styles.languageText}>{selectedLanguage === 'en' ? 'EN' : 'SW'}</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Crisis Notice */}
        <View style={styles.crisisNotice}>
          <Ionicons name="warning" size={32} color="#E74C3C" />
          <Text style={styles.crisisText}>
            {selectedLanguage === 'en'
              ? 'If you\'re in immediate danger, please call emergency services (911 in US, 999/112 in Kenya) right away.'
              : 'Ikiwa uko katika hatari ya mara moja, tafadhali piga simu huduma za dharura (999 au 112 nchini Kenya) haraka.'}
          </Text>
        </View>

        {/* Kenya Crisis Hotlines */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedLanguage === 'en' ? '🇰🇪 Kenya Crisis Hotlines' : '🇰🇪 Simu za Msaada Kenya'}
          </Text>
          {content.kenyaHotlines.map((hotline, index) => (
            <TouchableOpacity
              key={index}
              style={styles.hotlineCard}
              onPress={() => handleCallHotline(hotline.number)}
            >
              <View style={styles.hotlineInfo}>
                <Text style={styles.hotlineName}>{hotline.name}</Text>
                <Text style={styles.hotlineNumber}>{hotline.number}</Text>
                <Text style={styles.hotlineDescription}>{hotline.description}</Text>
              </View>
              <Ionicons name="call" size={24} color="#4A90E2" />
            </TouchableOpacity>
          ))}
        </View>

        {/* US Crisis Hotlines */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedLanguage === 'en' ? '🇺🇸 US Crisis Hotlines' : '🇺🇸 Simu za Msaada US'}
          </Text>
          {content.hotlines.map((hotline, index) => (
            <TouchableOpacity
              key={index}
              style={styles.hotlineCard}
              onPress={() => handleCallHotline(hotline.number)}
            >
              <View style={styles.hotlineInfo}>
                <Text style={styles.hotlineName}>{hotline.name}</Text>
                <Text style={styles.hotlineNumber}>{hotline.number}</Text>
                <Text style={styles.hotlineDescription}>{hotline.description}</Text>
              </View>
              <Ionicons name="call" size={24} color="#4A90E2" />
            </TouchableOpacity>
          ))}
        </View>

        {/* International Resources */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedLanguage === 'en' ? '🌍 International Resources' : '🌍 Rasilimali za Kimataifa'}
          </Text>
          {content.international.map((resource, index) => (
            <TouchableOpacity
              key={index}
              style={styles.resourceCard}
              onPress={() => handleOpenWebsite(resource.url)}
            >
              <View style={styles.resourceInfo}>
                <Text style={styles.resourceName}>{resource.name}</Text>
                <Text style={styles.resourceUrl}>{resource.url}</Text>
              </View>
              <Ionicons name="open-outline" size={24} color="#4A90E2" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Request Callback */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedLanguage === 'en' ? '📞 Request a Callback' : '📞 Omba Simu ya Kurudi'}
          </Text>
          <View style={styles.callbackCard}>
            <Text style={styles.callbackDescription}>
              {selectedLanguage === 'en'
                ? 'A licensed therapist will contact you within 24 hours'
                : 'Mtaalamu wa afya ya akili atawasiliana nawe ndani ya masaa 24'}
            </Text>

            <View style={styles.urgencySelector}>
              <Text style={styles.label}>
                {selectedLanguage === 'en' ? 'Urgency Level:' : 'Kiwango cha Dharura:'}
              </Text>
              <View style={styles.urgencyButtons}>
                {(['low', 'medium', 'high'] as const).map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.urgencyButton,
                      urgency === level && styles.urgencyButtonActive,
                      level === 'high' && urgency === level && styles.urgencyButtonHigh,
                    ]}
                    onPress={() => setUrgency(level)}
                  >
                    <Text
                      style={[
                        styles.urgencyButtonText,
                        urgency === level && styles.urgencyButtonTextActive,
                      ]}
                    >
                      {level === 'low' && (selectedLanguage === 'en' ? 'Low' : 'Chini')}
                      {level === 'medium' && (selectedLanguage === 'en' ? 'Medium' : 'Wastani')}
                      {level === 'high' && (selectedLanguage === 'en' ? 'High' : 'Juu')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TextInput
              style={styles.input}
              placeholder={selectedLanguage === 'en' ? 'Your Name' : 'Jina Lako'}
              placeholderTextColor="#999"
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder={selectedLanguage === 'en' ? 'Phone Number' : 'Nambari ya Simu'}
              placeholderTextColor="#999"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleRequestCallback}>
              <Text style={styles.submitButtonText}>
                {selectedLanguage === 'en' ? 'Request Callback' : 'Omba Kurudi'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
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
  contentContainer: {
    padding: 20,
  },
  crisisNotice: {
    flexDirection: 'row',
    backgroundColor: '#FFF5F5',
    borderLeftWidth: 4,
    borderLeftColor: '#E74C3C',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    alignItems: 'center',
  },
  crisisText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#C0392B',
    fontWeight: '600',
    lineHeight: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  hotlineCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  hotlineInfo: {
    flex: 1,
  },
  hotlineName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  hotlineNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A90E2',
    marginBottom: 4,
  },
  hotlineDescription: {
    fontSize: 12,
    color: '#666',
  },
  resourceCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    alignItems: 'center',
  },
  resourceInfo: {
    flex: 1,
  },
  resourceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  resourceUrl: {
    fontSize: 12,
    color: '#4A90E2',
  },
  callbackCard: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  callbackDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  urgencySelector: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  urgencyButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  urgencyButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F5F7FA',
    alignItems: 'center',
  },
  urgencyButtonActive: {
    backgroundColor: '#4A90E2',
  },
  urgencyButtonHigh: {
    backgroundColor: '#E74C3C',
  },
  urgencyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  urgencyButtonTextActive: {
    color: 'white',
  },
  input: {
    backgroundColor: '#F5F7FA',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 12,
    color: '#333',
  },
  submitButton: {
    backgroundColor: '#4A90E2',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});