import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export type Language = 'en' | 'sw';

// Mental health responses in English and Swahili
const mentalHealthResponses = {
  en: {
    greeting: [
      "Hello! I'm here to listen. How are you feeling today?",
      "Hi there! I'm glad you're here. What's on your mind?",
      "Welcome! I'm here to support you. How can I help today?",
    ],
    anxiety: [
      "I hear you. Anxiety can be overwhelming. Try taking a few deep breaths. Inhale for 4 counts, hold for 4, exhale for 4.",
      "It's okay to feel anxious. Try grounding yourself: name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, and 1 you can taste.",
      "Anxiety is tough, but you're tougher. What usually helps you feel calmer? Would you like to try a breathing exercise?",
    ],
    sadness: [
      "I'm sorry you're feeling this way. Your feelings are valid. Would you like to talk about what's making you feel sad?",
      "It's okay to feel sad sometimes. Remember, it's just a feeling, and feelings pass. What would make you feel a little better right now?",
      "I understand you're going through a difficult time. You're not alone. Would it help to talk about what's troubling you?",
    ],
    stress: [
      "Stress can be really tough. Have you tried any relaxation techniques today? Even a short walk can help.",
      "I understand stress can feel overwhelming. Let's break things down. What's the most pressing thing on your mind right now?",
      "Take a moment to breathe. Stress is a signal that you need to take care of yourself. What's one small thing you can do for yourself today?",
    ],
    gratitude: [
      "That's wonderful! Gratitude is powerful. What else are you grateful for today?",
      "I'm happy to hear that! Focusing on positive moments can really help our mental wellbeing.",
      "That's beautiful! Practicing gratitude is an excellent way to boost your mood. Keep noticing the good things!",
    ],
    sleep: [
      "Sleep is so important for mental health. Have you tried establishing a bedtime routine?",
      "Trouble sleeping can affect everything. Try avoiding screens an hour before bed and create a calm environment.",
      "Good sleep hygiene can make a big difference. Consider keeping your bedroom cool, dark, and quiet.",
    ],
    breathing: [
      "Let's do a quick breathing exercise together: Breathe in slowly for 4 counts... hold for 4... and out for 4. Repeat this 3 times.",
      "Here's a calming technique: Place one hand on your chest and one on your belly. Breathe deeply so your belly rises more than your chest.",
    ],
    support: [
      "Remember, you're not alone. If you're in crisis, please reach out to a crisis helpline or a trusted person.",
      "It's brave to ask for help. Consider talking to a counselor, therapist, or trusted friend about what you're going through.",
      "Professional support can make a real difference. Would you like information about mental health resources?",
    ],
    default: [
      "I'm here to listen. Tell me more about how you're feeling.",
      "Thank you for sharing. Would you like to explore these feelings more?",
      "I hear you. It's important to express yourself. What else is on your mind?",
      "Your feelings matter. I'm here to support you. Would you like to talk more about this?",
    ],
  },
  sw: {
    greeting: [
      "Habari! Nipo hapa kukusikiliza. Unahisi vipi leo?",
      "Karibu! Nimefurahi kuwa hapa. Nini kinachokusumbua?",
      "Habari yako! Nipo hapa kukusaidia. Naweza kukusaidiaje leo?",
    ],
    anxiety: [
      "Nakusikia. Wasiwasi unaweza kuwa mkubwa sana. Jaribu kupumua kwa utulivu. Vuta pumzi kwa hesabu 4, shikilia kwa 4, toa kwa 4.",
      "Ni sawa kuhisi wasiwasi. Jaribu kujizuia: taja vitu 5 unavyoweza kuona, 4 unavyoweza kugusa, 3 unavyoweza kusikia, 2 unavyoweza kunusa, na 1 unavyoweza kuonja.",
      "Wasiwasi ni vigumu, lakini wewe ni imara zaidi. Nini kinachokusaidia kutulia? Je, ungependa kujaribu zoezi la kupumua?",
    ],
    sadness: [
      "Pole sana unahisi hivyo. Hisia zako ni halali. Je, ungependa kuzungumza kuhusu kinachokufanya uhisi huzuni?",
      "Ni sawa kuhisi huzuni wakati mwingine. Kumbuka, ni hisia tu, na hisia zinapita. Nini kingekufanya uhisi vizuri kidogo sasa?",
      "Naelewa unapitia wakati mgumu. Huko peke yako. Je, itasaidia kuzungumza kuhusu kinachokusumbua?",
    ],
    stress: [
      "Msongo wa mawazo unaweza kuwa mgumu sana. Je, umejaribu mbinu za kupumzika leo? Hata kutembea kidogo kunaweza kusaidia.",
      "Naelewa msongo wa mawazo unaweza kuwa mkubwa sana. Hebu tugawanye mambo. Nini kinachokusumbua zaidi sasa?",
      "Chukua muda kupumua. Msongo ni ishara kwamba unahitaji kujitunza. Nini kimoja kidogo unachoweza kujifanyia leo?",
    ],
    gratitude: [
      "Hiyo ni nzuri sana! Shukrani ina nguvu. Nini kingine unashukuru leo?",
      "Nimefurahi kusikia hivyo! Kuzingatia nyakati nzuri kunaweza kusaidia afya yetu ya akili.",
      "Hiyo ni nzuri! Kufanya shukrani ni njia nzuri ya kuongeza furaha yako. Endelea kutambua mambo mazuri!",
    ],
    sleep: [
      "Usingizi ni muhimu sana kwa afya ya akili. Je, umejaribu kuanzisha utaratibu wa kulala?",
      "Shida ya usingizi inaweza kuathiri kila kitu. Jaribu kuepuka skrini saa moja kabla ya kulala na unda mazingira ya utulivu.",
      "Usafi mzuri wa usingizi unaweza kuleta tofauti kubwa. Fikiria kuweka chumba chako baridi, giza, na kimya.",
    ],
    breathing: [
      "Hebu tufanye zoezi la haraka la kupumua pamoja: Pumua kwa utulivu kwa hesabu 4... shikilia kwa 4... na toa kwa 4. Rudia mara 3.",
      "Hapa kuna mbinu ya kutuliza: Weka mkono mmoja kifuani na mwingine tumboni. Pumua kwa kina ili tumbo lako liinuke zaidi ya kifua.",
    ],
    support: [
      "Kumbuka, huko peke yako. Ikiwa uko hatarini, tafadhali wasiliana na simu ya msaada wa dharura au mtu unayemwamini.",
      "Ni ujasiri kuomba msaada. Fikiria kuzungumza na mshauri, mtaalamu wa afya ya akili, au rafiki unayemwamini kuhusu unachopitia.",
      "Msaada wa kitaalamu unaweza kuleta tofauti kubwa. Je, ungependa taarifa kuhusu rasilimali za afya ya akili?",
    ],
    default: [
      "Nipo hapa kukusikiliza. Niambie zaidi jinsi unavyohisi.",
      "Asante kwa kushiriki. Je, ungependa kuchunguza hisia hizi zaidi?",
      "Nakusikia. Ni muhimu kujieleza. Nini kingine kiko akilini mwako?",
      "Hisia zako ni muhimu. Nipo hapa kukusaidia. Je, ungependa kuzungumza zaidi kuhusu hili?",
    ],
  },
};

// Get random response from array
function getRandomResponse(responses: string[]): string {
  return responses[Math.floor(Math.random() * responses.length)];
}

// Match response based on keywords
function matchResponse(userMessage: string, language: Language): string {
  const lowerMessage = userMessage.toLowerCase();
  const responses = mentalHealthResponses[language];
  
  // Greeting patterns (English and Swahili)
  if (lowerMessage.match(/^(hello|hi|hey|habari|mambo|vipi)/)) {
    return getRandomResponse(responses.greeting);
  }
  
  // Anxiety patterns
  if (lowerMessage.match(/anxious|anxiety|worried|panic|nervous|wasiwasi|hofu|woga/)) {
    return getRandomResponse(responses.anxiety);
  }
  
  // Sadness patterns
  if (lowerMessage.match(/sad|depressed|down|unhappy|lonely|huzuni|sikitiko|peke/)) {
    return getRandomResponse(responses.sadness);
  }
  
  // Stress patterns
  if (lowerMessage.match(/stress|stressed|overwhelmed|pressure|msongo|dhiki/)) {
    return getRandomResponse(responses.stress);
  }
  
  // Sleep patterns
  if (lowerMessage.match(/sleep|insomnia|tired|usingizi|uchovu/)) {
    return getRandomResponse(responses.sleep);
  }
  
  // Breathing/relaxation
  if (lowerMessage.match(/breath|breathing|relax|pumua|tulia/)) {
    return getRandomResponse(responses.breathing);
  }
  
  // Help/support
  if (lowerMessage.match(/help|support|crisis|msaada|usaidizi/)) {
    return getRandomResponse(responses.support);
  }
  
  // Gratitude patterns
  if (lowerMessage.match(/grateful|thankful|happy|good|better|shukrani|furaha|nzuri/)) {
    return getRandomResponse(responses.gratitude);
  }
  
  return getRandomResponse(responses.default);
}

// Get AI response
export function getOfflineResponse(userMessage: string, language: Language = 'en'): string {
  return matchResponse(userMessage, language);
}

// Save language preference
export async function saveLanguagePreference(language: Language): Promise<void> {
  try {
    await AsyncStorage.setItem('preferredLanguage', language);
  } catch (error) {
    console.error('Error saving language preference:', error);
  }
}

// Load language preference
export async function loadLanguagePreference(): Promise<Language> {
  try {
    const language = await AsyncStorage.getItem('preferredLanguage');
    return (language as Language) || 'en';
  } catch (error) {
    console.error('Error loading language preference:', error);
    return 'en';
  }
}

// Save conversation history
export async function saveConversation(messages: Message[]): Promise<void> {
  try {
    await AsyncStorage.setItem('chatHistory', JSON.stringify(messages));
  } catch (error) {
    console.error('Error saving conversation:', error);
  }
}

// Load conversation history
export async function loadConversation(): Promise<Message[]> {
  try {
    const history = await AsyncStorage.getItem('chatHistory');
    return history ? JSON.parse(history) : [];
  } catch (error) {
    console.error('Error loading conversation:', error);
    return [];
  }
}