/* eslint react-refresh/only-export-components: off */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const LANG_KEY = 'laventra_language';
const SUPPORTED_LANGUAGES = ['en', 'hi', 'hg'];

const TRANSLATIONS = {
  en: {
    home: 'Home', matches: 'Matches', liked: 'Liked', chat: 'Chat', profile: 'Profile',
    whyLaventra: 'Why Laventra', howItWorks: 'How It Works', appTour: 'App Tour',
    browseProfiles: 'Browse Profiles', membership: 'Membership', stories: 'Stories', faq: 'FAQ',
    otpLogin: 'OTP Login', shuruKarein: 'Get Started', logout: 'Logout', signIn: 'Sign In',
    login: 'Login', welcomeBack: 'Welcome back', dashboardIntro: 'Your next meaningful connection may be one profile away. Browse thoughtful introductions picked for you.',
    exploreMatches: 'Explore matches', editProfile: 'Edit profile', yourJourney: 'YOUR JOURNEY', profileStrength: 'Profile strength',
    profileStrengthHint: 'A complete profile helps families get to know you better.', completeProfile: 'Improve my profile',
    handpickedMatches: 'Handpicked profiles for you', matchSectionIntro: 'Explore profiles that share your values and interests.',
    seeAllMatches: 'See all matches', memberAccount: 'Member', suggestedProfiles: 'Suggested', savedProfiles: 'Saved',
    heroBadge: "India's Family-First Matrimony Platform",
    heroTitle1: 'Rishta wahi, jo', heroTitle2: 'dil se jude.',
    heroSubtitle: 'Verified Indian matrimonial profiles, thoughtful family compatibility, and respectful conversations—crafted for modern youth and trusted by Indian parents.',
    registerFree: 'Get Started · Register Free', findMatches: 'Find Matches',
    whyTrust: 'Why Families Trust Laventra', designedFor: 'Designed for Serious, Respectful Rishtas',
    choosePlan: 'Choose Your Membership Plan', faqTitle: 'Frequently Asked Questions',
    websiteSections: 'Website Sections', idVerified: 'ID-Verified', families: 'Families', plansFrom: 'Plans From',
    communityLabel: 'Community / Religion', allCommunities: 'All Communities', cityOrProf: 'City or Profession',
    cityPlaceholder: 'e.g. Delhi, Bengaluru, Doctor...', stepsTitle: 'From First Match to Family Call in 3 Steps',
    appTourBadge: 'Interactive App Tour', appTourTitle: 'Experience the Laventra Mobile App',
    appTourDesc: 'Switch between screens below to preview how Discovery, Bio-Data, Chat, and Privacy work seamlessly.',
    transparentPricing: 'Transparent Pricing', storiesTitle: 'Couples Who Found Their Forever',
    ctaTitle: 'Carry Your Rishta Journey Anywhere',
    ctaDesc: 'Get instant match alerts and chat securely on Laventra iOS & Android.', sendLink: 'Send Link',
    chatSubtitle: 'Private, respectful conversations with your mutual matches',
    protectedChat: 'Protected Family Chat', noChats: 'No active conversations yet',
    chatEmpty: 'Once both families accept an interest, your private chat appears here.',
    searchChats: 'Search conversations...', send: 'Send', viewProfile: 'View Full Profile',
    writeMessage: 'Write a respectful message...', matchesLabel: 'Matches', typing: 'typing...',
    chatWelcome: 'Start a warm conversation. Choose a greeting or write your own message:',
    language: 'Select language', verifiedMember: 'Verified Member', mutualChat: 'Mutual Match · Respectful Family Chat',
  },
  hi: {
    welcomeBack: 'वापसी पर स्वागत है', dashboardIntro: 'आपकी अगली अच्छी पहचान बस एक प्रोफ़ाइल दूर हो सकती है। आपके लिए चुनी गई प्रोफ़ाइल देखें।',
    home: 'होम', matches: 'मैच', liked: 'पसंद किए गए', chat: 'चैट', profile: 'प्रोफ़ाइल',
    whyLaventra: 'लवेंट्रा क्यों', howItWorks: 'यह कैसे काम करता है', appTour: 'ऐप टूर',
    browseProfiles: 'प्रोफ़ाइल देखें', membership: 'सदस्यता', stories: 'सफल कहानियाँ', faq: 'सवाल-जवाब',
    otpLogin: 'OTP लॉगिन', shuruKarein: 'शुरू करें', logout: 'लॉग आउट', signIn: 'साइन इन',

    heroBadge: 'भारत का परिवार-प्रथम मैट्रिमोनी प्लेटफ़ॉर्म',
    heroTitle1: 'रिश्ता वही, जो', heroTitle2: 'दिल से जुड़े।',
    heroSubtitle: 'सत्यापित भारतीय वैवाहिक प्रोफ़ाइल, पारिवारिक अनुकूलता और सम्मानजनक बातचीत—आधुनिक युवाओं के लिए और भारतीय माता-पिता का भरोसा।',
    registerFree: 'शुरू करें · मुफ़्त रजिस्टर करें', findMatches: 'मैच खोजें',
    whyTrust: 'परिवार लवेंट्रा पर भरोसा क्यों करते हैं', designedFor: 'गंभीर और सम्मानजनक रिश्तों के लिए बनाया गया',
    choosePlan: 'अपनी सदस्यता योजना चुनें', faqTitle: 'अक्सर पूछे जाने वाले सवाल',
    websiteSections: 'वेबसाइट के भाग', idVerified: 'पहचान सत्यापित', families: 'परिवार', plansFrom: 'योजनाएँ',
    communityLabel: 'समुदाय / धर्म', allCommunities: 'सभी समुदाय', cityOrProf: 'शहर या पेशा',
    cityPlaceholder: 'जैसे दिल्ली, बेंगलुरु, डॉक्टर...', stepsTitle: 'पहले मैच से पारिवारिक कॉल तक 3 कदम',
    appTourBadge: 'इंटरैक्टिव ऐप टूर', appTourTitle: 'लवेंट्रा मोबाइल ऐप का अनुभव करें',
    appTourDesc: 'डिस्कवरी, बायोडाटा, चैट और प्राइवेसी देखने के लिए नीचे स्क्रीन बदलें।',
    transparentPricing: 'पारदर्शी कीमतें', storiesTitle: 'जोड़े जिन्हें अपना हमसफ़र मिला',
    ctaTitle: 'अपना रिश्ता सफ़र कहीं भी ले जाएँ',
    ctaDesc: 'Laventra iOS और Android पर मैच अलर्ट पाएँ और सुरक्षित चैट करें।', sendLink: 'लिंक भेजें',
    chatSubtitle: 'अपने आपसी मैच के साथ निजी और सम्मानजनक बातचीत',
    protectedChat: 'सुरक्षित पारिवारिक चैट', noChats: 'अभी कोई बातचीत नहीं है',
    chatEmpty: 'दोनों परिवारों की सहमति के बाद निजी चैट यहाँ दिखेगी।',
    searchChats: 'बातचीत खोजें...', send: 'भेजें', viewProfile: 'पूरी प्रोफ़ाइल देखें',
    writeMessage: 'सम्मानजनक संदेश लिखें...', matchesLabel: 'मैच', typing: 'लिख रहे हैं...',
    chatWelcome: 'बातचीत शुरू करें। अभिवादन चुनें या अपना संदेश लिखें:', language: 'भाषा चुनें',
    verifiedMember: 'सत्यापित सदस्य', mutualChat: 'आपसी मैच · सम्मानजनक पारिवारिक चैट',
  },
  hg: {
    welcomeBack: 'Welcome back', dashboardIntro: 'Aapki agli achhi pehchaan shayad bas ek profile door hai. Aapke liye chuni profiles dekhein.',
    exploreMatches: 'Matches dekhein', editProfile: 'Profile edit karein', yourJourney: 'AAPKA SAFAR', profileStrength: 'Profile ki jaankari',
    profileStrengthHint: 'Complete profile se families aapko behtar jaan paayengi.', completeProfile: 'Profile poori karein',
    handpickedMatches: 'Aapke liye chuni profiles', matchSectionIntro: 'Apni values aur interests se milte log dekhein.',
    seeAllMatches: 'Saare matches dekhein', memberAccount: 'Member', suggestedProfiles: 'Suggested', savedProfiles: 'Pasand kiye',
    home: 'Home', matches: 'Matches', liked: 'Pasand kiye', chat: 'Chat', profile: 'Meri Profile',
    whyLaventra: 'Laventra Kyun', howItWorks: 'Kaise Kaam Karta Hai', appTour: 'App Tour',
    browseProfiles: 'Profiles Dekhein', membership: 'Membership', stories: 'Safal Kahaniyan', faq: 'Sawal-Jawab',
    otpLogin: 'OTP Login', shuruKarein: 'Shuru Karein', logout: 'Logout', signIn: 'Sign In',
    login: 'Login', heroBadge: 'India ka Family-First Matrimony Platform',
    heroTitle1: 'Rishta wahi, jo', heroTitle2: 'dil se jude.',
    heroSubtitle: 'Verified Indian profiles, family compatibility aur respectful baatein—modern youth ke liye, Indian parents ke bharose ke saath.',
    registerFree: 'Shuru Karein · Free Register', findMatches: 'Matches Khojein',
    whyTrust: 'Families Laventra par bharosa kyun karti hain', designedFor: 'Serious aur Respectful Rishton ke liye',
    choosePlan: 'Apna Membership Plan Chunein', faqTitle: 'Aksar Puche Jane Wale Sawal',
    websiteSections: 'Website Sections', idVerified: 'ID-Verified', families: 'Families', plansFrom: 'Plans Shuru',
    communityLabel: 'Community / Religion', allCommunities: 'Sabhi Communities', cityOrProf: 'City ya Profession',
    cityPlaceholder: 'jaise Delhi, Bengaluru, Doctor...', stepsTitle: 'Pehle Match se Family Call tak 3 Asaan Steps',
    appTourBadge: 'Interactive App Tour', appTourTitle: 'Laventra Mobile App ka Anubhav Karein',
    appTourDesc: 'Discovery, Bio-Data, Chat aur Privacy dekhne ke liye neeche screens switch karein.',
    transparentPricing: 'Saaf Pricing', storiesTitle: 'Jode Jinhe Apna Humsafar Mila',
    ctaTitle: 'Apna Rishta Safar Kahin Bhi Le Jayein',
    ctaDesc: 'Laventra iOS aur Android par match alerts paayein aur safely chat karein.', sendLink: 'Link Bhejein',
    chatSubtitle: 'Apne mutual matches ke saath private aur respectful baatein',
    protectedChat: 'Protected Family Chat', noChats: 'Abhi koi conversation nahi hai',
    chatEmpty: 'Dono families ke interest accept karne par private chat yahan dikhegi.',
    searchChats: 'Conversations search karein...', send: 'Bhejein', viewProfile: 'Puri Profile Dekhein',
    writeMessage: 'Respectful message likhein...', matchesLabel: 'Matches', typing: 'type kar rahe hain...',
    verifiedMember: 'Verified Member', mutualChat: 'Mutual Match · Family-First Chat',
    chatWelcome: 'Baat shuru karein. Greeting chunein ya apna message likhein:', language: 'Language chunein',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = window.localStorage.getItem(LANG_KEY);
    return SUPPORTED_LANGUAGES.includes(saved) ? saved : 'en';
  });

  const setLanguage = useCallback((lang) => {
    if (!SUPPORTED_LANGUAGES.includes(lang)) return;
    setLanguageState(lang);
    window.localStorage.setItem(LANG_KEY, lang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
  }, [language]);

  const t = useCallback(
    (key) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key,
    [language],
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
