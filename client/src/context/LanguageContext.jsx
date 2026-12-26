/* eslint react-refresh/only-export-components: off */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const LANG_KEY = 'laventra_language';
const SUPPORTED_LANGUAGES = ['en', 'hi', 'hg', 'pa', 'or', 'kn', 'te', 'ta'];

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
    discover: 'Discover', nearMe: 'Near me', filters: 'Filters', all: 'All',
    notificationsTitle: 'Notifications', searchPlaceholder: 'Search name, city, profession...',
    likedProfiles: 'Liked Profiles', messages: 'Messages', myProfile: 'My Profile', membershipPlans: 'Membership Plans',
    privacyTitle: 'Complete Privacy',
    privacyDesc: 'Your privacy is our priority. Keep your photos hidden, control who sees your profile, and browse with confidence. Only verified members can unlock your full profile.',
    screenshotTitle: 'We Block Screenshotting!',
    screenshotDesc: "We've implemented screenshot protection to keep your photos private. Feel completely secure on thelaventra, knowing your images are protected from being shared without your consent.",
    chatFeatureTitle: 'Chat Safely & Respectfully',
    chatFeatureDesc: "With thelaventra, it's simple to browse verified profiles, send interests, and start protected family-friendly conversations once both sides accept.",
    verifiedTitle: 'Verified Profiles',
    verifiedDesc: 'Every profile goes through a thorough verification process — ID check, live selfie verification, and trust badge. Know that the person you are talking to is real and serious.',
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
    discover: 'डिस्कवर', nearMe: 'मेरे पास', filters: 'फ़िल्टर', all: 'सभी',
    notificationsTitle: 'सूचनाएँ', searchPlaceholder: 'नाम, शहर, पेशा खोजें...',
    likedProfiles: 'पसंद की गई प्रोफ़ाइल', messages: 'संदेश', myProfile: 'मेरी प्रोफ़ाइल', membershipPlans: 'सदस्यता योजनाएँ',
    privacyTitle: 'पूर्ण गोपनीयता',
    privacyDesc: 'आपकी गोपनीयता हमारी प्राथमिकता है। अपनी फ़ोटो सुरक्षित रखें, तय करें कि आपकी प्रोफ़ाइल कौन देखे, और केवल सत्यापित सदस्य ही पूरी प्रोफ़ाइल देख सकें।',
    screenshotTitle: 'स्क्रीनशॉट सुरक्षा!',
    screenshotDesc: 'आपकी फ़ोटो को निजी रखने के लिए हमने स्क्रीनशॉट सुरक्षा लागू की है। आपकी अनुमति के बिना आपकी तस्वीरें साझा नहीं की जा सकतीं।',
    chatFeatureTitle: 'सुरक्षित और सम्मानजनक चैट',
    chatFeatureDesc: 'thelaventra पर सत्यापित प्रोफ़ाइल देखना, रुचि भेजना और दोनों परिवारों की सहमति के बाद सुरक्षित बातचीत शुरू करना बेहद आसान है।',
    verifiedTitle: 'सत्यापित प्रोफ़ाइल',
    verifiedDesc: 'हर प्रोफ़ाइल आईडी और लाइव सेल्फ़ी सत्यापन से गुज़रती है, ताकि आप केवल वास्तविक और गंभीर सदस्यों से जुड़ सकें।',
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
    discover: 'Discover', nearMe: 'Mere Paas', filters: 'Filters', all: 'Sabhi',
    notificationsTitle: 'Notifications', searchPlaceholder: 'Naam, city, profession search karein...',
    likedProfiles: 'Pasand Kiye Profiles', messages: 'Messages', myProfile: 'Meri Profile', membershipPlans: 'Membership Plans',
    privacyTitle: 'Poori Privacy',
    privacyDesc: 'Aapki privacy hamari priority hai. Apni photos hide rakhein, control karein kaun aapki profile dekhe, aur sirf verified members hi poori profile dekh paayein.',
    screenshotTitle: 'Screenshot Block!',
    screenshotDesc: 'Aapki photos private rakhne ke liye humne screenshot protection lagaya hai. Aapki marzi ke bina koi aapki images save ya share nahi kar sakta.',
    chatFeatureTitle: 'Surakshit aur Respectful Chat',
    chatFeatureDesc: 'thelaventra par verified profiles dekhna, interest bhejna aur dono families ke accept karne ke baad safe baat karna behad aasaan hai.',
    verifiedTitle: 'Verified Profiles',
    verifiedDesc: 'Har profile ID check aur live selfie verification se guzarti hai, taaki aap sirf real aur serious logon se connect karein.',
  },
  pa: {
    home: 'ਹੋਮ', matches: 'ਮੈਚ', liked: 'ਪਸੰਦ ਕੀਤੇ', chat: 'ਚੈਟ', profile: 'ਪ੍ਰੋਫਾਈਲ',
    membership: 'ਮੈਂਬਰਸ਼ਿਪ', stories: 'ਕਹਾਣੀਆਂ', faq: 'ਸਵਾਲ-ਜਵਾਬ',
    shuruKarein: 'ਸ਼ੁਰੂ ਕਰੋ', logout: 'ਲੌਗ ਆਉਟ', signIn: 'ਸਾਈਨ ਇਨ', login: 'ਲੌਗਇਨ',
    registerFree: 'ਮੁਫ਼ਤ ਰਜਿਸਟਰ ਕਰੋ', findMatches: 'ਮੈਚ ਲੱਭੋ', send: 'ਭੇਜੋ',
    searchChats: 'ਚੈਟ ਖੋਜੋ...', writeMessage: 'ਸੁਨੇਹਾ ਲਿਖੋ...', language: 'ਭਾਸ਼ਾ ਚੁਣੋ',
    discover: 'ਖੋਜੋ', filters: 'ਫਿਲਟਰ', all: 'ਸਾਰੇ', notificationsTitle: 'ਸੂਚਨਾਵਾਂ',
    likedProfiles: 'ਪਸੰਦ ਕੀਤੇ ਪ੍ਰੋਫਾਈਲ', messages: 'ਸੁਨੇਹੇ', myProfile: 'ਮੇਰਾ ਪ੍ਰੋਫਾਈਲ',
    membershipPlans: 'ਮੈਂਬਰਸ਼ਿਪ ਪਲਾਨ', verifiedTitle: 'ਤਸਦੀਕਸ਼ੁਦਾ ਪ੍ਰੋਫਾਈਲ',
  },
  or: {
    home: 'ହୋମ୍', matches: 'ମ୍ୟାଚ୍', liked: 'ପସନ୍ଦ', chat: 'ଚାଟ୍', profile: 'ପ୍ରୋଫାଇଲ୍',
    membership: 'ସଦସ୍ୟତା', stories: 'କାହାଣୀ', faq: 'ପ୍ରଶ୍ନୋତ୍ତର',
    shuruKarein: 'ଆରମ୍ଭ କରନ୍ତୁ', logout: 'ଲଗ୍ ଆଉଟ୍', signIn: 'ସାଇନ୍ ଇନ୍', login: 'ଲଗ୍ ଇନ୍',
    registerFree: 'ମାଗଣା ପଞ୍ଜୀକରଣ', findMatches: 'ସାଥୀ ଖୋଜନ୍ତୁ', send: 'ପଠାନ୍ତୁ',
    searchChats: 'ଚାଟ୍ ଖୋଜନ୍ତୁ...', writeMessage: 'ବାର୍ତ୍ତା ଲେଖନ୍ତୁ...', language: 'ଭାଷା ବାଛନ୍ତୁ',
    discover: 'ଖୋଜନ୍ତୁ', filters: 'ଫିଲ୍ଟର୍', all: 'ସବୁ', notificationsTitle: 'ସୂଚନା',
    likedProfiles: 'ପସନ୍ଦ ପ୍ରୋଫାଇଲ୍', messages: 'ବାର୍ତ୍ତା', myProfile: 'ମୋ ପ୍ରୋଫାଇଲ୍',
    membershipPlans: 'ସଦସ୍ୟତା ପ୍ଲାନ୍', verifiedTitle: 'ଯାଞ୍ଚ ହୋଇଥିବା ପ୍ରୋଫାଇଲ୍',
  },
  kn: {
    home: 'ಮುಖಪುಟ', matches: 'ಹೊಂದಾಣಿಕೆಗಳು', liked: 'ಇಷ್ಟಪಟ್ಟವು', chat: 'ಚಾಟ್', profile: 'ಪ್ರೊಫೈಲ್',
    membership: 'ಸದಸ್ಯತ್ವ', stories: 'ಕಥೆಗಳು', faq: 'ಪ್ರಶ್ನೋತ್ತರ',
    shuruKarein: 'ಪ್ರಾರಂಭಿಸಿ', logout: 'ಲಾಗ್ ಔಟ್', signIn: 'ಸೈನ್ ಇನ್', login: 'ಲಾಗಿನ್',
    registerFree: 'ಉಚಿತ ನೋಂದಣಿ', findMatches: 'ಜೋಡಿ ಹುಡುಕಿ', send: 'ಕಳುಹಿಸಿ',
    searchChats: 'ಚಾಟ್ ಹುಡುಕಿ...', writeMessage: 'ಸಂದೇಶ ಬರೆಯಿರಿ...', language: 'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ',
    discover: 'ಹುಡುಕಿ', filters: 'ಫಿಲ್ಟರ್‌ಗಳು', all: 'ಎಲ್ಲಾ', notificationsTitle: 'ಸೂಚನೆಗಳು',
    likedProfiles: 'ಇಷ್ಟಪಟ್ಟ ಪ್ರೊಫೈಲ್‌ಗಳು', messages: 'ಸಂದೇಶಗಳು', myProfile: 'ನನ್ನ ಪ್ರೊಫೈಲ್',
    membershipPlans: 'ಸದಸ್ಯತ್ವ ಯೋಜನೆಗಳು', verifiedTitle: 'ಪರಿಶೀಲಿಸಿದ ಪ್ರೊಫೈಲ್‌ಗಳು',
  },
  te: {
    home: 'హోమ్', matches: 'మ్యాచ్‌లు', liked: 'నచ్చినవి', chat: 'చాట్', profile: 'ప్రొఫైల్',
    membership: 'సభ్యత్వం', stories: 'కథలు', faq: 'ప్రశ్నలు',
    shuruKarein: 'ప్రారంభించండి', logout: 'లాగ్ అవుట్', signIn: 'సైన్ ఇన్', login: 'లాగిన్',
    registerFree: 'ఉచితంగా నమోదు', findMatches: 'జోడీని వెతకండి', send: 'పంపండి',
    searchChats: 'చాట్‌లను వెతకండి...', writeMessage: 'సందేశం రాయండి...', language: 'భాష ఎంచుకోండి',
    discover: 'కనుగొనండి', filters: 'ఫిల్టర్లు', all: 'అన్నీ', notificationsTitle: 'నోటిఫికేషన్లు',
    likedProfiles: 'నచ్చిన ప్రొఫైల్‌లు', messages: 'సందేశాలు', myProfile: 'నా ప్రొఫైల్',
    membershipPlans: 'సభ్యత్వ ప్లాన్‌లు', verifiedTitle: 'ధృవీకరించిన ప్రొఫైల్‌లు',
  },
  ta: {
    home: 'முகப்பு', matches: 'பொருத்தங்கள்', liked: 'பிடித்தவை', chat: 'அரட்டை', profile: 'சுயவிவரம்',
    membership: 'உறுப்பினர்', stories: 'கதைகள்', faq: 'கேள்விகள்',
    shuruKarein: 'தொடங்குங்கள்', logout: 'வெளியேறு', signIn: 'உள்நுழை', login: 'உள்நுழைவு',
    registerFree: 'இலவச பதிவு', findMatches: 'துணை தேடுங்கள்', send: 'அனுப்பு',
    searchChats: 'அரட்டை தேடு...', writeMessage: 'செய்தி எழுதுங்கள்...', language: 'மொழியைத் தேர்ந்தெடுக்கவும்',
    discover: 'கண்டறியவும்', filters: 'வடிகட்டிகள்', all: 'அனைத்தும்', notificationsTitle: 'அறிவிப்புகள்',
    likedProfiles: 'பிடித்த சுயவிவரங்கள்', messages: 'செய்திகள்', myProfile: 'என் சுயவிவரம்',
    membershipPlans: 'உறுப்பினர் திட்டங்கள்', verifiedTitle: 'சரிபார்க்கப்பட்ட சுயவிவரங்கள்',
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
    document.documentElement.lang = language === 'hg' ? 'en' : language;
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
