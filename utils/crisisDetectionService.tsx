const CRISIS_KEYWORDS = {
  en: [
    'suicide', 'kill myself', 'end my life', 'want to die', 'suicidal',
    'self harm', 'hurt myself', 'no reason to live', 'better off dead',
    'take my life', 'end it all', 'can\'t go on', 'give up on life'
  ],
  sw: [
    'kujiua', 'kufa', 'kujinyonga', 'kukatisha moyo', 'kukosa matumaini',
    'kujiumiza', 'kujidhuru', 'kukosa sababu ya kuishi'
  ]
};

export function detectCrisis(message: string, language: 'en' | 'sw'): boolean {
  const lowercaseMessage = message.toLowerCase();
  const keywords = CRISIS_KEYWORDS[language];
  
  return keywords.some(keyword => lowercaseMessage.includes(keyword));
}

export function getCrisisResources(language: 'en' | 'sw') {
  if (language === 'sw') {
    return {
      title: 'Msaada wa Haraka',
      message: 'Tumeona kwamba unaweza kuwa katika hali ya dharura. Tafadhali wasiliana na mtaalamu wa afya ya akili haraka.',
      hotlines: [
        { name: 'Kenya Mental Health Helpline', number: '0800-722-178' },
        { name: 'Befrienders Kenya', number: '0722-178-177' },
      ],
      buttonText: 'Wasiliana na Mtaalamu',
    };
  }
  
  return {
    title: 'Urgent Support Needed',
    message: 'We\'ve detected that you may be in crisis. Please reach out to a mental health professional immediately.',
    hotlines: [
      { name: 'National Suicide Prevention Lifeline (US)', number: '988' },
      { name: 'Crisis Text Line', number: 'Text HOME to 741741' },
      { name: 'International Association for Suicide Prevention', url: 'https://www.iasp.info/resources/Crisis_Centres/' },
    ],
    buttonText: 'Connect with a Professional',
  };
}