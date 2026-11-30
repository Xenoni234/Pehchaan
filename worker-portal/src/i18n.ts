// Hindi for the worker workspace. Keys are the English strings, so untranslated text falls back cleanly.
export type Language = "English" | "हिन्दी"

const HI: Record<string, string> = {
  // Navigation
  "Overview": "मुख्य पृष्ठ",
  "Job requests": "काम के अनुरोध",
  "My identity": "मेरी पहचान",
  "Employment": "रोज़गार",
  "Attendance": "हाज़िरी",
  "Wages & payments": "मज़दूरी और भुगतान",
  "Skills & certificates": "कौशल और प्रमाणपत्र",
  "My documents": "मेरे दस्तावेज़",
  "Welfare schemes": "कल्याण योजनाएँ",
  "Opportunities": "अवसर",
  "Voice assistant": "आवाज़ सहायक",
  "Phone line": "फ़ोन लाइन",
  "MY LIVELIHOOD": "मेरी आजीविका",
  "GROW & THRIVE": "आगे बढ़ें",
  "WORKER WORKSPACE": "कामगार कार्यक्षेत्र",
  "My workspace": "मेरा कार्यक्षेत्र",
  "Help & support": "सहायता",
  "Worker account": "कामगार खाता",
  // Job requests
  "Go online to get daily jobs from customers near you.": "पास के ग्राहकों से रोज़ का काम पाने के लिए ऑनलाइन हों।",
  "You are online": "आप ऑनलाइन हैं",
  "You are offline": "आप ऑफ़लाइन हैं",
  "Turn on to start receiving job requests.": "काम के अनुरोध पाने के लिए चालू करें।",
  "Accept job": "काम स्वीकार करें",
  "Decline": "मना करें",
  "Start job": "काम शुरू करें",
  "Mark job completed": "काम पूरा हुआ",
  "Call customer": "ग्राहक को कॉल करें",
  "Directions": "रास्ता",
  "Earned today": "आज की कमाई",
  "Earned from jobs": "कामों से कमाई",
  "Your rating": "आपकी रेटिंग",
  "New requests": "नए अनुरोध",
  "Your jobs": "आपके काम",
  "Requests & ongoing": "अनुरोध और चालू काम",
  "History": "पिछले काम",
  // Attendance & wages
  "Every working day counts. Keep track of yours.": "हर काम का दिन मायने रखता है।",
  "Today's check-in": "आज की हाज़िरी",
  "Mark attendance (GPS)": "हाज़िरी लगाएँ (GPS)",
  "Check out": "काम ख़त्म करें",
  "Clarity on what you earn and what you receive.": "आपकी कमाई और भुगतान का पूरा हिसाब।",
  "Request payment": "भुगतान माँगें",
  "Total earnings": "कुल कमाई",
  "Received": "मिला",
  "Pending payments": "बाकी भुगतान",
  // Overview
  "Here's a look at your work, your progress, and what's next.": "आपका काम, आपकी प्रगति और आगे क्या है।",
  "Days worked this month": "इस महीने काम के दिन",
  "Earnings this month": "इस महीने की कमाई",
  "Verified skills": "प्रमाणित कौशल",
  "Welfare schemes for you": "आपके लिए योजनाएँ",
  "Your current employment": "आपका मौजूदा काम",
  "Recent payments": "हाल के भुगतान",
  "Your Pehchaan": "आपकी पहचान",
  "View my Pehchaan": "मेरी पहचान देखें",
}

export function translate(language: Language | string, text: string): string {
  return language === "हिन्दी" ? HI[text] ?? text : text
}

const KEY = "pehchaan.language"
export function loadLanguage(): Language {
  try {
    return localStorage.getItem(KEY) === "हिन्दी" ? "हिन्दी" : "English"
  } catch {
    return "English"
  }
}
export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(KEY, language)
  } catch {
    /* private mode — preference just won't persist */
  }
}
