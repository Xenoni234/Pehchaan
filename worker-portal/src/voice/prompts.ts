// Everything the voice assistant says, in Hindi, Marathi and Bhojpuri. Rules (checked by
// prompts.test.ts): every spoken reply is under 15 words and ends with the next step, a question
// or an instruction. Bhojpuri replies are read by the Hindi voice.
//
// The same text is shown on screen in the reply card, so a person who can't hear (noisy site,
// muted phone) gets the same thing.

export type Lang = "hi" | "mr" | "bho"
export type Flow = "register" | "attendance" | "complaint" | "workday" | "schemes" | "record"
export type Field =
  | "name" | "trade" | "pastSites" | "phone"
  | "site" | "date" | "count" | "names" | "wage"
  | "amount" | "days" | "employment"

export const LANGS: { id: Lang; label: string; english: string; spokenLabel: string }[] = [
  { id: "hi", label: "हिन्दी", english: "Hindi", spokenLabel: "हिंदी के लिए यहाँ दबाइए।" },
  { id: "mr", label: "मराठी", english: "Marathi", spokenLabel: "मराठीसाठी इथे दाबा।" },
  { id: "bho", label: "भोजपुरी", english: "Bhojpuri", spokenLabel: "भोजपुरी खातिर इहाँ दबाईं।" },
]

export const TRADES = ["Mason", "Electrician", "Plumber", "Carpenter", "Painter", "Naka Worker"] as const
export type Trade = (typeof TRADES)[number]

const TRADE_NAMES: Record<Lang, Record<Trade, string>> = {
  hi: { Mason: "मिस्त्री", Electrician: "बिजली मिस्त्री", Plumber: "प्लंबर", Carpenter: "बढ़ई", Painter: "पेंटर", "Naka Worker": "मज़दूर" },
  mr: { Mason: "गवंडी", Electrician: "वीज कारागीर", Plumber: "प्लंबर", Carpenter: "सुतार", Painter: "रंगारी", "Naka Worker": "मजूर" },
  bho: { Mason: "मिस्त्री", Electrician: "बिजली मिस्त्री", Plumber: "प्लंबर", Carpenter: "बढ़ई", Painter: "पेंटर", "Naka Worker": "मजूर" },
}
export const tradeName = (lang: Lang, trade: string) => TRADE_NAMES[lang][trade as Trade] ?? trade

/** "आज" / "कल" / "15 तारीख" for a YYYY-MM-DD relative to `today`. */
export function dateName(lang: Lang, ymd: string, today: string): string {
  const diff = Math.round((Date.parse(today) - Date.parse(ymd)) / 86400000)
  const words: Record<Lang, string[]> = { hi: ["आज", "कल", "परसों"], mr: ["आज", "काल", "परवा"], bho: ["आज", "कल्ह", "परसों"] }
  if (diff >= 0 && diff <= 2) return words[lang][diff]
  const day = Number(ymd.slice(8, 10))
  return lang === "mr" ? `${day} तारखेला` : `${day} तारीख`
}

/** Phone digits in two groups so they are read as numbers, not one huge amount: "98765 43210". */
export const groupPhone = (digits: string) => digits.replace(/^(\d{5})(\d{5})$/, "$1 $2")
/** References read in short groups: "PC-482913" → "पी सी 482 913". */
export function spokenReference(ref: string) {
  const [prefix, digits = ""] = ref.split("-")
  const letters: Record<string, string> = { P: "पी", C: "सी", E: "ई", H: "एच", M: "एम" }
  return `${prefix.split("").map((c) => letters[c] ?? c).join(" ")} ${digits.slice(0, 3)} ${digits.slice(3)}`.trim()
}
const rupees = (n: number) => Math.round(n).toLocaleString("en-IN")

type Params = Record<string, string | number>
type Prompt = string | ((p: Params) => string)

interface Catalogue {
  consent: string
  consentDeclined: string
  home: { WORKER: string; CONTRACTOR: string }
  notUnderstood: { WORKER: string; CONTRACTOR: string }
  noise: string
  fallback: string
  micDenied: string
  offlineMic: string
  ask: Record<Field, Prompt>
  askAgain: Record<Field, Prompt>
  readback: { register: Prompt; attendance: Prompt; complaint: Prompt; workday: Prompt }
  whichField: { register: string; attendance: string; complaint: string; workday: string }
  unknownName: Prompt
  enrolForAttendance: Prompt
  saved: { register: Prompt; attendance: Prompt; complaint: Prompt; workday: Prompt }
  savedOffline: string
  synced: Prompt
  saveFailed: string
  phoneTaken: string
  record: Prompt
  bocw: Prompt
  bocwDone: Prompt
  pmsby: string
  ayushman: string
  cancelled: string
  noSites: string
  workerRegistered: string
  workerAttendance: string
  contractorOnlyWorker: string
  loadFailed: string
}

const hi: Catalogue = {
  consent: "आवाज़ बस समझने को सुनेंगे, फिर मिटा देंगे। सहमत हों तो हरा बटन दबाइए।",
  consentDeclined: "ठीक है, आवाज़ रिकॉर्ड नहीं होगी। नीचे बटन से काम कीजिए।",
  home: {
    WORKER: "बोलिए: आज का काम, शिकायत, योजना, या मेरा रिकॉर्ड।",
    CONTRACTOR: "बोलिए: नया मज़दूर रजिस्टर, या हाज़िरी लगानी है।",
  },
  notUnderstood: {
    WORKER: "समझ नहीं आया। काम, शिकायत, योजना या रिकॉर्ड बोलिए।",
    CONTRACTOR: "समझ नहीं आया। रजिस्टर या हाज़िरी बोलिए।",
  },
  noise: "आवाज़ साफ़ नहीं आई, फ़ोन मुँह के पास लाकर दोबारा बोलिए।",
  fallback: "तीन बार समझ नहीं आया। नीचे बटन से भरिए।",
  micDenied: "माइक की अनुमति नहीं मिली। नीचे बटन से भरिए।",
  offlineMic: "इंटरनेट नहीं है। नीचे बटन से भरिए, बाद में सेव होगा।",
  ask: {
    name: "मज़दूर का नाम बोलिए।",
    trade: "क्या काम करते हैं? मिस्त्री, बिजली, प्लंबर, बढ़ई, पेंटर या मज़दूर?",
    pastSites: "पहले किन साइटों पर काम किया? नाम बोलिए, या 'कहीं नहीं'।",
    phone: "फ़ोन नंबर बोलिए, या 'फ़ोन नहीं है'।",
    site: "किस साइट की हाज़िरी है? साइट का नाम बोलिए।",
    date: "किस दिन की हाज़िरी? आज, कल, या तारीख बोलिए।",
    count: "कितने लोग आए? गिनती बोलिए।",
    names: "कौन-कौन आया? नाम बोलिए, या 'सब आए'।",
    wage: "एक दिन की मज़दूरी कितनी है? रुपये बोलिए।",
    amount: "कितने पैसे बाकी हैं? रुपये बोलिए, या 'पता नहीं'।",
    days: "कितने दिन से पैसे नहीं मिले? बोलिए।",
    employment: "किस साइट या ठेकेदार की बात है? नाम बोलिए।",
  },
  askAgain: {
    name: "नाम फिर से साफ़ बोलिए।",
    trade: "काम फिर से बोलिए, जैसे मिस्त्री या बिजली।",
    pastSites: "पुरानी साइटों के नाम फिर से बोलिए।",
    phone: "दस अंक का फ़ोन नंबर फिर से बोलिए।",
    site: "साइट का नाम फिर से बोलिए।",
    date: "दिन फिर से बोलिए: आज, कल या तारीख।",
    count: "गिनती फिर से बोलिए, जैसे बारह।",
    names: "नाम फिर से बोलिए, एक-एक करके।",
    wage: "मज़दूरी फिर से बोलिए, जैसे आठ सौ।",
    amount: "रकम फिर से बोलिए, जैसे आठ सौ रुपये।",
    days: "दिन फिर से बोलिए, जैसे दो हफ़्ते।",
    employment: "साइट या ठेकेदार का नाम फिर से बोलिए।",
  },
  readback: {
    register: ({ name, trade, phone }) => `${name}, ${trade}, ${phone ? `फ़ोन ${phone}` : "फ़ोन नहीं"}। सही है तो हाँ बोलिए।`,
    attendance: ({ site, date, count, names, wage }) => `${site}, ${date}, ${count} लोग, ${names} नाम, ${wage} रुपये। सही? हाँ बोलिए।`,
    complaint: ({ what }) => `${what}। शिकायत दर्ज करें? हाँ बोलिए।`,
    workday: ({ site, date }) => `${site}, ${date} काम किया। ठेकेदार को भेजें? हाँ बोलिए।`,
  },
  whichField: {
    register: "क्या गलत है? नाम, काम, साइट या फ़ोन बोलिए।",
    attendance: "क्या गलत है? साइट, तारीख, गिनती, नाम या मज़दूरी बोलिए।",
    complaint: "क्या गलत है? पैसे, दिन या साइट बोलिए।",
    workday: "क्या गलत है? साइट या तारीख बोलिए।",
  },
  unknownName: ({ name }) => `${name} नया है? रजिस्टर करें?`,
  enrolForAttendance: ({ name }) => `${name} को रजिस्टर करते हैं। क्या काम करते हैं?`,
  saved: {
    register: ({ name }) => `${name} की पहचान आईडी बन गई। और क्या करना है?`,
    attendance: ({ count }) => `${count} लोगों की हाज़िरी सेव हो गई। और क्या करना है?`,
    complaint: ({ ref }) => `शिकायत नंबर ${ref} दर्ज हुई। और क्या करना है?`,
    workday: () => "काम दर्ज हुआ, ठेकेदार मंज़ूरी देंगे। और क्या करना है?",
  },
  savedOffline: "इंटरनेट नहीं है, बाद में सेव होगा। और क्या करना है?",
  synced: ({ count }) => `बाकी ${count} काम सेव हो गए। आगे बोलिए।`,
  saveFailed: "सेव नहीं हुआ। दोबारा कोशिश करने के लिए हाँ बोलिए।",
  phoneTaken: "यह फ़ोन नंबर पहले से है। दूसरा नंबर बोलिए।",
  record: ({ days, earned, pending }) => `इस महीने ${days} दिन, ${earned} रुपये कमाए, ${pending} बाकी। और कुछ?`,
  bocw: ({ days, remaining }) => `BOCW के लिए ${days} दिन हुए, ${remaining} और चाहिए। PMSBY सुनना है?`,
  bocwDone: ({ days }) => `${days} दिन पूरे, BOCW में पंजीकरण करा सकते हैं। PMSBY सुनना है?`,
  pmsby: "PMSBY: साल के बीस रुपये में दो लाख का बीमा। आयुष्मान सुनना है?",
  ayushman: "आयुष्मान: परिवार को पाँच लाख तक मुफ़्त इलाज। और क्या करना है?",
  cancelled: "ठीक है, रद्द किया। और क्या करना है?",
  noSites: "आपकी कोई चालू साइट नहीं है। पहले साइट जोड़िए।",
  workerRegistered: "आप पहले से रजिस्टर हैं, आईडी कार्ड पर है। और क्या करना है?",
  workerAttendance: "हाज़िरी GPS से लगती है। हाज़िरी पेज पर जाइए।",
  contractorOnlyWorker: "यह मज़दूर के खाते से होता है। रजिस्टर या हाज़िरी बोलिए।",
  loadFailed: "जानकारी नहीं मिली। थोड़ी देर में फिर बोलिए।",
}

const mr: Catalogue = {
  consent: "आवाज फक्त समजण्यासाठी ऐकू, नंतर पुसून टाकू। मान्य असल्यास हिरवे बटण दाबा।",
  consentDeclined: "ठीक आहे, आवाज रेकॉर्ड होणार नाही। खालील बटणांनी काम करा।",
  home: {
    WORKER: "बोला: आजचे काम, तक्रार, योजना, किंवा माझा रेकॉर्ड।",
    CONTRACTOR: "बोला: नवीन कामगार नोंदणी, किंवा हजेरी लावायची आहे।",
  },
  notUnderstood: {
    WORKER: "समजले नाही। काम, तक्रार, योजना किंवा रेकॉर्ड बोला।",
    CONTRACTOR: "समजले नाही। नोंदणी किंवा हजेरी बोला।",
  },
  noise: "आवाज स्पष्ट आला नाही, फोन तोंडाजवळ धरून पुन्हा बोला।",
  fallback: "तीन वेळा समजले नाही। खालील बटणांनी भरा।",
  micDenied: "माइकची परवानगी मिळाली नाही। खालील बटणांनी भरा।",
  offlineMic: "इंटरनेट नाही। खालील बटणांनी भरा, नंतर सेव्ह होईल।",
  ask: {
    name: "कामगाराचे नाव सांगा।",
    trade: "काय काम करता? गवंडी, वीज, प्लंबर, सुतार, रंगारी की मजूर?",
    pastSites: "आधी कोणत्या साइटवर काम केले? नावे सांगा, किंवा 'कुठे नाही'।",
    phone: "फोन नंबर सांगा, किंवा 'फोन नाही'।",
    site: "कोणत्या साइटची हजेरी? साइटचे नाव सांगा।",
    date: "कोणत्या दिवसाची हजेरी? आज, काल, किंवा तारीख सांगा।",
    count: "किती लोक आले? संख्या सांगा।",
    names: "कोण कोण आले? नावे सांगा, किंवा 'सगळे आले'।",
    wage: "एका दिवसाची मजुरी किती? रुपये सांगा।",
    amount: "किती पैसे बाकी आहेत? रुपये सांगा, किंवा 'माहीत नाही'।",
    days: "किती दिवसांपासून पैसे मिळाले नाहीत? सांगा।",
    employment: "कोणती साइट किंवा ठेकेदार? नाव सांगा।",
  },
  askAgain: {
    name: "नाव पुन्हा स्पष्ट सांगा।",
    trade: "काम पुन्हा सांगा, जसे गवंडी किंवा वीज।",
    pastSites: "जुन्या साइटची नावे पुन्हा सांगा।",
    phone: "दहा अंकी फोन नंबर पुन्हा सांगा।",
    site: "साइटचे नाव पुन्हा सांगा।",
    date: "दिवस पुन्हा सांगा: आज, काल किंवा तारीख।",
    count: "संख्या पुन्हा सांगा, जसे बारा।",
    names: "नावे पुन्हा सांगा, एकेक करून।",
    wage: "मजुरी पुन्हा सांगा, जसे आठशे।",
    amount: "रक्कम पुन्हा सांगा, जसे आठशे रुपये।",
    days: "दिवस पुन्हा सांगा, जसे दोन आठवडे।",
    employment: "साइट किंवा ठेकेदाराचे नाव पुन्हा सांगा।",
  },
  readback: {
    register: ({ name, trade, phone }) => `${name}, ${trade}, ${phone ? `फोन ${phone}` : "फोन नाही"}। बरोबर असल्यास हो म्हणा।`,
    attendance: ({ site, date, count, names, wage }) => `${site}, ${date}, ${count} लोक, ${names} नावे, ${wage} रुपये। बरोबर? हो म्हणा।`,
    complaint: ({ what }) => `${what}। तक्रार नोंदवायची? हो म्हणा।`,
    workday: ({ site, date }) => `${site}, ${date} काम केले। ठेकेदाराला पाठवायचे? हो म्हणा।`,
  },
  whichField: {
    register: "काय चुकले? नाव, काम, साइट की फोन सांगा।",
    attendance: "काय चुकले? साइट, तारीख, संख्या, नावे की मजुरी सांगा।",
    complaint: "काय चुकले? पैसे, दिवस की साइट सांगा।",
    workday: "काय चुकले? साइट की तारीख सांगा।",
  },
  unknownName: ({ name }) => `${name} नवीन आहे? नोंदणी करायची?`,
  enrolForAttendance: ({ name }) => `${name} यांची नोंदणी करू। काय काम करतात?`,
  saved: {
    register: ({ name }) => `${name} यांचा पहचान आयडी तयार झाला। अजून काय करायचे?`,
    attendance: ({ count }) => `${count} लोकांची हजेरी सेव्ह झाली। अजून काय करायचे?`,
    complaint: ({ ref }) => `तक्रार क्रमांक ${ref} नोंदवली। अजून काय करायचे?`,
    workday: () => "काम नोंदवले, ठेकेदार मंजुरी देतील। अजून काय करायचे?",
  },
  savedOffline: "इंटरनेट नाही, नंतर सेव्ह होईल। अजून काय करायचे?",
  synced: ({ count }) => `राहिलेली ${count} कामे सेव्ह झाली। पुढे बोला।`,
  saveFailed: "सेव्ह झाले नाही। पुन्हा प्रयत्नासाठी हो म्हणा।",
  phoneTaken: "हा फोन नंबर आधीच आहे। दुसरा नंबर सांगा।",
  record: ({ days, earned, pending }) => `या महिन्यात ${days} दिवस, ${earned} रुपये कमावले, ${pending} बाकी। अजून काही?`,
  bocw: ({ days, remaining }) => `BOCW साठी ${days} दिवस झाले, ${remaining} अजून हवेत। PMSBY ऐकायचे?`,
  bocwDone: ({ days }) => `${days} दिवस पूर्ण, BOCW नोंदणी करू शकता। PMSBY ऐकायचे?`,
  pmsby: "PMSBY: वर्षाला वीस रुपयांत दोन लाखांचा विमा। आयुष्मान ऐकायचे?",
  ayushman: "आयुष्मान: कुटुंबाला पाच लाखांपर्यंत मोफत उपचार। अजून काय करायचे?",
  cancelled: "ठीक आहे, रद्द केले। अजून काय करायचे?",
  noSites: "तुमची कोणतीही चालू साइट नाही। आधी साइट जोडा।",
  workerRegistered: "तुमची नोंदणी आधीच आहे, आयडी कार्डवर आहे। अजून काय करायचे?",
  workerAttendance: "हजेरी GPS ने लागते। हजेरी पानावर जा।",
  contractorOnlyWorker: "हे कामगाराच्या खात्यातून होते। नोंदणी किंवा हजेरी बोला।",
  loadFailed: "माहिती मिळाली नाही। थोड्या वेळाने पुन्हा बोला।",
}

const bho: Catalogue = {
  consent: "आवाज़ बस समझे खातिर सुनब, फेर मिटा देब। मंज़ूर बा त हरियर बटन दबाईं।",
  consentDeclined: "ठीक बा, आवाज़ रिकॉर्ड ना होई। नीचे बटन से काम करीं।",
  home: {
    WORKER: "बोलीं: आज के काम, शिकायत, योजना, या हमार रिकॉर्ड।",
    CONTRACTOR: "बोलीं: नया मजूर रजिस्टर, या हाज़िरी लगावे के बा।",
  },
  notUnderstood: {
    WORKER: "समझ में ना आइल। काम, शिकायत, योजना या रिकॉर्ड बोलीं।",
    CONTRACTOR: "समझ में ना आइल। रजिस्टर या हाज़िरी बोलीं।",
  },
  noise: "आवाज़ साफ़ ना आइल, फोन मुँह के लगे ले आके फेर से बोलीं।",
  fallback: "तीन बेर समझ में ना आइल। नीचे बटन से भरीं।",
  micDenied: "माइक के इजाज़त ना मिलल। नीचे बटन से भरीं।",
  offlineMic: "इंटरनेट नइखे। नीचे बटन से भरीं, बाद में सेव होई।",
  ask: {
    name: "मजूर के नाम बोलीं।",
    trade: "का काम करेलन? मिस्त्री, बिजली, प्लंबर, बढ़ई, पेंटर कि मजूर?",
    pastSites: "पहिले कवन साइट पर काम कइलन? नाम बोलीं, या 'कहीं ना'।",
    phone: "फोन नंबर बोलीं, या 'फोन नइखे'।",
    site: "कवन साइट के हाज़िरी बा? साइट के नाम बोलीं।",
    date: "कवन दिन के हाज़िरी? आज, कल्ह, या तारीख बोलीं।",
    count: "केतना लोग आइल? गिनती बोलीं।",
    names: "के-के आइल? नाम बोलीं, या 'सब आइल'।",
    wage: "एक दिन के मजूरी केतना बा? रुपया बोलीं।",
    amount: "केतना पइसा बाकी बा? रुपया बोलीं, या 'पता नइखे'।",
    days: "केतना दिन से पइसा ना मिलल? बोलीं।",
    employment: "कवन साइट या ठेकेदार? नाम बोलीं।",
  },
  askAgain: {
    name: "नाम फेर से साफ़ बोलीं।",
    trade: "काम फेर से बोलीं, जइसे मिस्त्री या बिजली।",
    pastSites: "पुरान साइट के नाम फेर से बोलीं।",
    phone: "दस अंक के फोन नंबर फेर से बोलीं।",
    site: "साइट के नाम फेर से बोलीं।",
    date: "दिन फेर से बोलीं: आज, कल्ह या तारीख।",
    count: "गिनती फेर से बोलीं, जइसे बारह।",
    names: "नाम फेर से बोलीं, एक-एक क के।",
    wage: "मजूरी फेर से बोलीं, जइसे आठ सौ।",
    amount: "रकम फेर से बोलीं, जइसे आठ सौ रुपया।",
    days: "दिन फेर से बोलीं, जइसे दू हफ्ता।",
    employment: "साइट या ठेकेदार के नाम फेर से बोलीं।",
  },
  readback: {
    register: ({ name, trade, phone }) => `${name}, ${trade}, ${phone ? `फोन ${phone}` : "फोन नइखे"}। सही बा त हँ बोलीं।`,
    attendance: ({ site, date, count, names, wage }) => `${site}, ${date}, ${count} लोग, ${names} नाम, ${wage} रुपया। सही? हँ बोलीं।`,
    complaint: ({ what }) => `${what}। शिकायत दर्ज करीं? हँ बोलीं।`,
    workday: ({ site, date }) => `${site}, ${date} काम कइलीं। ठेकेदार के भेजीं? हँ बोलीं।`,
  },
  whichField: {
    register: "का गलत बा? नाम, काम, साइट कि फोन बोलीं।",
    attendance: "का गलत बा? साइट, तारीख, गिनती, नाम कि मजूरी बोलीं।",
    complaint: "का गलत बा? पइसा, दिन कि साइट बोलीं।",
    workday: "का गलत बा? साइट कि तारीख बोलीं।",
  },
  unknownName: ({ name }) => `${name} नया बाड़न? रजिस्टर करीं?`,
  enrolForAttendance: ({ name }) => `${name} के रजिस्टर करत बानी। का काम करेलन?`,
  saved: {
    register: ({ name }) => `${name} के पहचान आईडी बन गइल। अउर का करे के बा?`,
    attendance: ({ count }) => `${count} लोग के हाज़िरी सेव हो गइल। अउर का करे के बा?`,
    complaint: ({ ref }) => `शिकायत नंबर ${ref} दर्ज भइल। अउर का करे के बा?`,
    workday: () => "काम दर्ज भइल, ठेकेदार मंजूरी दीहें। अउर का करे के बा?",
  },
  savedOffline: "इंटरनेट नइखे, बाद में सेव होई। अउर का करे के बा?",
  synced: ({ count }) => `बाकी ${count} काम सेव हो गइल। आगे बोलीं।`,
  saveFailed: "सेव ना भइल। फेर से कोशिश खातिर हँ बोलीं।",
  phoneTaken: "ई फोन नंबर पहिले से बा। दोसर नंबर बोलीं।",
  record: ({ days, earned, pending }) => `एह महीना ${days} दिन, ${earned} रुपया कमइलीं, ${pending} बाकी। अउर कुछ?`,
  bocw: ({ days, remaining }) => `BOCW खातिर ${days} दिन भइल, ${remaining} अउर चाहीं। PMSBY सुने के बा?`,
  bocwDone: ({ days }) => `${days} दिन पूरा, BOCW में नाम लिखवा सकीले। PMSBY सुने के बा?`,
  pmsby: "PMSBY: साल के बीस रुपया में दू लाख के बीमा। आयुष्मान सुने के बा?",
  ayushman: "आयुष्मान: परिवार के पाँच लाख तक मुफ़्त इलाज। अउर का करे के बा?",
  cancelled: "ठीक बा, रद्द भइल। अउर का करे के बा?",
  noSites: "राउर कवनो चालू साइट नइखे। पहिले साइट जोड़ीं।",
  workerRegistered: "रउआ पहिले से रजिस्टर बानी, आईडी कार्ड पर बा। अउर का करे के बा?",
  workerAttendance: "हाज़िरी GPS से लागेला। हाज़िरी पेज पर जाईं।",
  contractorOnlyWorker: "ई मजूर के खाता से होला। रजिस्टर या हाज़िरी बोलीं।",
  loadFailed: "जानकारी ना मिलल। थोड़ा देर में फेर बोलीं।",
}

export const PROMPTS: Record<Lang, Catalogue> = { hi, mr, bho }

export function say(lang: Lang, prompt: Prompt, params: Params = {}): string {
  return typeof prompt === "function" ? prompt(params) : prompt
}

export const fmt = { rupees }

// ---- On-screen labels (not spoken) ----

export const UI: Record<Lang, Record<string, string>> = {
  hi: {
    title: "आवाज़ सहायक", chooseLanguage: "अपनी भाषा चुनिए", listen: "सुनिए", agree: "हाँ, सहमत हूँ", disagree: "नहीं",
    holdToTalk: "दबाकर रखिए और बोलिए", listening: "सुन रहे हैं…", thinking: "समझ रहे हैं…", speaking: "बोल रहे हैं…",
    secondsLeft: "सेकंड बाकी", you: "आपने कहा", yes: "हाँ", no: "नहीं", ok: "ठीक है", none: "कुछ नहीं / पता नहीं",
    pendingSync: "सेव होना बाकी", offline: "इंटरनेट नहीं है — काम बाद में सेव होगा", typeInstead: "लिखकर भरिए",
    register: "नया मज़दूर", attendance: "हाज़िरी", complaint: "शिकायत", workday: "आज का काम", schemes: "योजना", record: "मेरा रिकॉर्ड",
    cancel: "रद्द करें", all: "सब आए", today: "आज", yesterday: "कल", dayBefore: "परसों", privacy: "आवाज़ सेव नहीं होती — सिर्फ़ लिखा हुआ रिकॉर्ड रहता है।",
    readback: "जाँच लीजिए", saved: "सेव हो गया", queued: "बाद में सेव होगा", reference: "संदर्भ नंबर", pehchaanId: "पहचान आईडी",
    phoneLine: "फ़ोन लाइन (फ़ीचर फ़ोन)", changeLanguage: "भाषा बदलें", whatWrong: "क्या गलत है?",
  },
  mr: {
    title: "आवाज सहाय्यक", chooseLanguage: "तुमची भाषा निवडा", listen: "ऐका", agree: "हो, मान्य आहे", disagree: "नाही",
    holdToTalk: "दाबून धरा आणि बोला", listening: "ऐकत आहोत…", thinking: "समजत आहोत…", speaking: "बोलत आहोत…",
    secondsLeft: "सेकंद बाकी", you: "तुम्ही म्हणालात", yes: "हो", no: "नाही", ok: "ठीक", none: "काही नाही / माहीत नाही",
    pendingSync: "सेव्ह बाकी", offline: "इंटरनेट नाही — काम नंतर सेव्ह होईल", typeInstead: "लिहून भरा",
    register: "नवीन कामगार", attendance: "हजेरी", complaint: "तक्रार", workday: "आजचे काम", schemes: "योजना", record: "माझा रेकॉर्ड",
    cancel: "रद्द करा", all: "सगळे आले", today: "आज", yesterday: "काल", dayBefore: "परवा", privacy: "आवाज सेव्ह होत नाही — फक्त लिहिलेला रेकॉर्ड राहतो।",
    readback: "तपासा", saved: "सेव्ह झाले", queued: "नंतर सेव्ह होईल", reference: "संदर्भ क्रमांक", pehchaanId: "पहचान आयडी",
    phoneLine: "फोन लाइन (फीचर फोन)", changeLanguage: "भाषा बदला", whatWrong: "काय चुकले?",
  },
  bho: {
    title: "आवाज़ सहायक", chooseLanguage: "आपन भाषा चुनीं", listen: "सुनीं", agree: "हँ, मंज़ूर बा", disagree: "ना",
    holdToTalk: "दबा के राखीं आ बोलीं", listening: "सुनत बानी…", thinking: "समझत बानी…", speaking: "बोलत बानी…",
    secondsLeft: "सेकंड बाकी", you: "रउआ कहलीं", yes: "हँ", no: "ना", ok: "ठीक बा", none: "कुछ ना / पता नइखे",
    pendingSync: "सेव होखे के बाकी", offline: "इंटरनेट नइखे — काम बाद में सेव होई", typeInstead: "लिख के भरीं",
    register: "नया मजूर", attendance: "हाज़िरी", complaint: "शिकायत", workday: "आज के काम", schemes: "योजना", record: "हमार रिकॉर्ड",
    cancel: "रद्द करीं", all: "सब आइल", today: "आज", yesterday: "कल्ह", dayBefore: "परसों", privacy: "आवाज़ सेव ना होला — बस लिखल रिकॉर्ड रहेला।",
    readback: "जाँच लीं", saved: "सेव हो गइल", queued: "बाद में सेव होई", reference: "संदर्भ नंबर", pehchaanId: "पहचान आईडी",
    phoneLine: "फोन लाइन (फीचर फोन)", changeLanguage: "भाषा बदलीं", whatWrong: "का गलत बा?",
  },
}

export const FIELD_LABELS: Record<Lang, Record<Field, string>> = {
  hi: { name: "नाम", trade: "काम", pastSites: "पुरानी साइटें", phone: "फ़ोन", site: "साइट", date: "तारीख", count: "गिनती", names: "नाम", wage: "मज़दूरी", amount: "बाकी पैसे", days: "कितने दिन से", employment: "साइट / ठेकेदार" },
  mr: { name: "नाव", trade: "काम", pastSites: "जुन्या साइट", phone: "फोन", site: "साइट", date: "तारीख", count: "संख्या", names: "नावे", wage: "मजुरी", amount: "बाकी पैसे", days: "किती दिवसांपासून", employment: "साइट / ठेकेदार" },
  bho: { name: "नाम", trade: "काम", pastSites: "पुरान साइट", phone: "फोन", site: "साइट", date: "तारीख", count: "गिनती", names: "नाम", wage: "मजूरी", amount: "बाकी पइसा", days: "केतना दिन से", employment: "साइट / ठेकेदार" },
}

// Scheme details shown on the scheme card, in each language. Spoken summaries are in PROMPTS.
export const SCHEME_DETAILS: Record<Lang, { bocw: string; pmsby: string; ayushman: string }> = {
  hi: {
    bocw: "18–60 साल के निर्माण मज़दूर, जिन्होंने पिछले 12 महीनों में 90 दिन काम किया, राज्य निर्माण कल्याण बोर्ड में पंजीकरण करा सकते हैं: पढ़ाई, मातृत्व, दुर्घटना और पेंशन की मदद।",
    pmsby: "18–70 साल, बैंक खाता ज़रूरी: साल के ₹20 में दुर्घटना से मृत्यु या पूरी विकलांगता पर ₹2 लाख, आंशिक पर ₹1 लाख। अपने बैंक में जुड़वाइए।",
    ayushman: "परिवार को हर साल ₹5 लाख तक का मुफ़्त अस्पताल इलाज, सूचीबद्ध अस्पतालों में। आधार या राशन कार्ड लेकर अस्पताल के हेल्प डेस्क या CSC पर पात्रता देखें।",
  },
  mr: {
    bocw: "18–60 वयाचे बांधकाम कामगार, ज्यांनी मागील 12 महिन्यांत 90 दिवस काम केले, राज्य बांधकाम कल्याण मंडळात नोंदणी करू शकतात: शिक्षण, प्रसूती, अपघात आणि पेन्शन मदत।",
    pmsby: "18–70 वय, बँक खाते आवश्यक: वर्षाला ₹20 मध्ये अपघाती मृत्यू किंवा पूर्ण अपंगत्वावर ₹2 लाख, अंशतः ₹1 लाख। तुमच्या बँकेत नोंदवा।",
    ayushman: "कुटुंबाला दरवर्षी ₹5 लाखांपर्यंत मोफत रुग्णालय उपचार, यादीतील रुग्णालयांत। आधार किंवा रेशन कार्ड घेऊन रुग्णालय मदत कक्ष किंवा CSC वर पात्रता तपासा।",
  },
  bho: {
    bocw: "18–60 साल के निर्माण मजूर, जे पिछला 12 महीना में 90 दिन काम कइले बा, राज्य निर्माण कल्याण बोर्ड में नाम लिखवा सकेला: पढ़ाई, जच्चा, दुर्घटना आ पेंशन के मदद।",
    pmsby: "18–70 साल, बैंक खाता जरूरी: साल के ₹20 में दुर्घटना से मौत या पूरा विकलांगता पर ₹2 लाख, आधा पर ₹1 लाख। अपना बैंक में जुड़वाईं।",
    ayushman: "परिवार के हर साल ₹5 लाख तक मुफ़्त अस्पताल इलाज, सूची वाला अस्पताल में। आधार या राशन कार्ड ले के अस्पताल हेल्प डेस्क या CSC पर पता करीं।",
  },
}
