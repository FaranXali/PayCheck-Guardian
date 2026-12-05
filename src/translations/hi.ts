import type { TranslationDictionary } from './en';

export const hi: TranslationDictionary = {
  appName: 'पेचेक गार्जियन (PayCheck Guardian)',
  appTagline: 'UPI पिन डालने से पहले किसी भी QR फोटो या पेमेंट लिंक की जाँच करें।',
  companionNotice:
    'केवल मदद के लिए गाइड: यह ऐप Google Pay, PhonePe, Paytm या BHIM के अंदर कोई पेमेंट रोक नहीं सकता।',

  onboardingTitle: 'अपनी भाषा चुनें',
  onboardingSubtitle:
    'चेतावनियाँ हमेशा अंग्रेज़ी में दिखेंगी, और उसके साथ आपकी चुनी हुई भाषा में भी दिखेंगी।',
  englishAlwaysOnBadge: 'अंग्रेज़ी हमेशा चालू रहेगी',
  selectSecondLanguageLabel: 'एक और भाषा चुनें',
  continueButton: 'आगे बढ़ें',
  settingsTitle: 'भाषा बदलें और सेटिंग्स',
  settingsLanguageSection: 'चेतावनी की भाषा',
  settingsLanguageHelp:
    'अंग्रेज़ी हमेशा चालू रहती है। आप यहाँ अपनी दूसरी भाषा बदल सकते हैं।',
  settingsTrustedContactSection: 'परिवार के संपर्क (अधिकतम 3, वैकल्पिक)',
  settingsTrustedContactHelp:
    'चेतावनी मिलने पर तुरंत खबर करने के लिए अपने 3 भरोसेमंद परिवारजनों के नाम और नंबर यहाँ सेव करें।',
  trustedContactSlotLabel: 'परिवारजन {number}',
  trustedContactNameLabel: 'नाम',
  trustedContactNamePlaceholder: 'उदाहरण: बेटा / बेटी / मित्र',
  trustedContactPhoneLabel: 'फ़ोन नंबर',
  trustedContactPhonePlaceholder: 'उदाहरण: 9876543210',
  autoNotifyWhatsAppToggle:
    'STOP चेतावनी मिलने पर सेव किए गए परिवार नंबरों को अपने-आप WhatsApp अलर्ट भेजें',
  autoNotifyWhatsAppHelp:
    'इसके लिए सर्वर पर WhatsApp Business / Twilio WhatsApp API कुंजी सेट होना ज़रूरी है।',
  autoNotifySending: 'परिवार के नंबरों पर अपने-आप WhatsApp अलर्ट भेजा जा रहा है...',
  autoNotifySent: '{count} परिवार संपर्क(ओं) को अपने-आप WhatsApp अलर्ट भेज दिया गया।',
  autoNotifyPartial:
    '{sent} संपर्क को WhatsApp अलर्ट भेजा गया, {failed} को नहीं भेजा जा सका। नीचे दिए बटन से भेजें।',
  autoNotifyUnconfigured:
    'सर्वर पर ऑटो WhatsApp सेवा अभी जुड़ी नहीं है। अभी WhatsApp से भेजने के लिए नीचे दबाएँ।',
  autoNotifyFailed:
    'ऑटो WhatsApp अलर्ट नहीं भेजा जा सका। कृपया अभी भेजने के लिए नीचे दबाएँ।',
  saveSettingsButton: 'सेव करें',
  settingsSavedMessage: 'इस फ़ोन पर सेव हो गया।',
  resetSetupButton: 'शुरू से सेटअप करें',
  backButton: 'दूसरा चेक करने के लिए वापस जाएं',
  backGenericButton: 'वापस',
  openSettingsLabel: 'सेटिंग्स',

  homeHeroTitle: 'पैसे देने से पहले, आइए जाँच करें।',
  homeHeroBody:
    'किसी ने आपको QR कोड या पेमेंट लिंक भेजा है? हम इसे समझने में आपकी मदद करेंगे।',
  stepOneLabel: 'जाँचने का तरीका चुनें',
  actionUploadQrTitle: 'QR कोड जाँचें',
  actionPasteLinkTitle: 'पेमेंट लिंक पेस्ट करें',
  contextInputLabel: 'उन्होंने आपसे क्या कहा? (वैकल्पिक)',
  contextInputPlaceholder: 'उदाहरण: "अपना रिफंड पाने के लिए यह स्कैन करें"',
  analyzeButton: 'अभी जाँचें',
  pasteLinkLabel: 'यहाँ पेमेंट लिंक पेस्ट करें',
  pasteLinkPlaceholder: 'WhatsApp या SMS से मिला लिंक यहाँ पेस्ट करें',
  qrSelectedFile: 'चुनी गई फोटो: {fileName}',
  qrDecoding: 'QR फोटो पढ़ी जा रही है...',
  qrDecodedPreviewLabel: 'QR फोटो तैयार है। नीचे "अभी जाँचें" दबाएँ।',
  clearInputButton: 'साफ़ करें',

  qrErrorNoCodeTitle: 'इस फोटो में QR कोड नहीं दिखा।',
  qrErrorNoCodeBody:
    'कृपया साफ़ फोटो चुनें या चौकोर QR को पास से क्रॉप करें।',
  qrErrorUnreadableTitle: 'हम यह फोटो नहीं खोल सके।',
  qrErrorUnreadableBody:
    'कृपया अपने फ़ोन से कोई दूसरी फोटो चुनें।',

  verdictStopTitle: 'रुकें (STOP)! अपना UPI पिन न डालें।',
  verdictStopSummary: 'यह आपसे पैसे भेजने (SEND) को कह रहा है। इससे आपको पैसे नहीं मिलेंगे।',
  verdictCautionTitle: 'सावधान (BE CAREFUL) — पैसे देने से पहले जाँच करें।',
  verdictCautionSummary: 'मंज़ूरी देने से पहले प्राप्तकर्ता और राशि ध्यान से जाँचें।',
  verdictNoFlagsTitle: 'कोई लाल झंडी नहीं मिली (NO RED FLAGS FOUND)',
  verdictNoFlagsSummary:
    'दिखाए गए प्राप्तकर्ता को पेमेंट का निर्देश मिला है। हमारी जाँच में कोई संदिग्ध संकेत नहीं दिखा। मंज़ूरी देने से पहले प्राप्तकर्ता और राशि जाँच लें।',

  directionPayWithAmount:
    'यह आपके बैंक से ₹{amount} {payee} को भेजता है। इससे आपको पैसे नहीं मिलेंगे।',
  directionPayNoAmount:
    'यह आपके बैंक से पैसे {payee} को भेजता है। इससे आपको पैसे नहीं मिलेंगे।',
  directionMandate:
    'यह आपके खाते से बार-बार अपने-आप पैसे काटने की अनुमति माँगता है। यदि आप नियमित कटौती नहीं चाहते तो पिन न डालें।',
  directionNonUpiUrl:
    'यह QR वेबसाइट खोलता है, सामान्य UPI पेमेंट नहीं। नकली वेबसाइट आपका OTP या कार्ड विवरण चुरा सकती है।',
  directionUnsupportedUpi:
    'यह किसी अनजान या असमर्थित UPI कमांड का उपयोग करता है। यह सामान्य पेमेंट नहीं है। जब तक आप पूरी तरह निश्चित न हों, इसे मंज़ूरी न दें।',
  directionNotPayment:
    'यह UPI पेमेंट लिंक नहीं है।',
  pinGoldenRuleTitle: 'ज़रूरी UPI पिन नियम',
  pinGoldenRuleBody:
    'पैसे पाने के लिए आपको कभी QR स्कैन करने या UPI पिन डालने की ज़रूरत नहीं होती।',

  questionWhatIsHappening: 'यह क्या करता है',
  questionWhyConcerned: 'चेतावनी क्यों दिखी',
  questionWhatToDo: 'क्या करें',
  listenWarningButton: 'यह चेतावनी सुनें',
  stopListeningButton: 'सुनना बंद करें',
  speechNotSupportedNote:
    'इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है। कृपया स्क्रीन पर लिखी चेतावनी पढ़ें।',
  speechEnglishOnlyNote:
    'इस डिवाइस पर हिंदी आवाज़ उपलब्ध नहीं है, इसलिए चेतावनी अंग्रेज़ी में सुनाई गई।',
  seePaymentDetailsButton: 'पेमेंट विवरण देखें',
  hidePaymentDetailsButton: 'पेमेंट विवरण छुपाएँ',
  fieldPayeeName: 'प्राप्तकर्ता का नाम',
  fieldPayeeUpiId: 'UPI ID',
  fieldAmount: 'राशि',
  fieldCurrency: 'मुद्रा',
  fieldNote: 'लेनदेन का नोट',
  fieldRawPayload: 'QR या लिंक के अंदर वास्तव में क्या लिखा है',
  fieldAnalysisLimitations: 'इस जाँच की सीमाएँ',
  analysisLimitationsBody:
    'PayCheck Guardian सिर्फ़ वही पढ़ता है जो QR या लिंक के अंदर लिखा है। यह जाँच नहीं कर सकता कि UPI ID असल में किसकी है, और यह आपके UPI ऐप में पेमेंट को रोक या रद्द नहीं कर सकता। यदि आप पहले ही ठग को पैसे भेज चुके हैं, तो तुरंत 1930 पर कॉल करें।',
  fieldNotProvided: 'नहीं लिखा है',
  fieldAmountOpen: 'तय नहीं (आपको UPI ऐप में राशि डालनी होगी)',

  ruleReceivePretextTitle: 'कहा गया कि पैसे मिलेंगे, पर इससे पैसे कटते हैं।',
  ruleReceivePretextDetail:
    'संदेश में रिफंड, इनाम या पैसे मिलने की बात है, जबकि यह QR या लिंक आपके बैंक से पैसे बाहर भेजता है।',
  ruleRefundNoteTitle: 'पेमेंट अनुरोध में "रिफंड" या "इनाम" लिखा है।',
  ruleRefundNoteDetail:
    'ठग "refund", "cashback" या "prize" लिखकर लोगों से पिन डलवाते हैं और पैसे चुराते हैं।',
  ruleUrgencyContextTitle: 'वे जल्दबाज़ी कर रहे हैं या अधिकारी बन रहे हैं।',
  ruleUrgencyContextDetail:
    'संदेश में तुरंत पैसे देने का दबाव है या बैंक स्टाफ, कस्टमर केयर या पुलिस होने का दावा किया गया है।',
  ruleBillKycPretextTitle: 'नकली बिजली बिल, सिम या बैंक KYC की धमकी।',
  ruleBillKycPretextDetail:
    'ठग बिजली कटने या सिम/बैंक बंद होने का डर दिखाकर जल्दी पैसे माँगते हैं। असली कंपनियाँ ऐसे निजी UPI पेमेंट नहीं माँगतीं।',
  ruleSuspiciousPayeeTitle: 'नाम में "रिफंड" या "सपोर्ट" जैसे शब्द हैं।',
  ruleSuspiciousPayeeDetail:
    'कोई भी अपना नाम "Refund", "Helpdesk" या "Customer Care" लिख सकता है। इससे वे असली नहीं हो जाते।',
  ruleHighAmountTitle: 'बड़ी राशि (₹{amount}) माँगी गई है।',
  ruleHighAmountDetail:
    '₹{amount} भेजने से पहले व्यक्ति या दुकान को सीधे कॉल करके पक्का करें।',
  ruleNonUpiLinkTitle: 'यह QR एक अनजान वेबसाइट खोलता है।',
  ruleNonUpiLinkDetail:
    'यह QR पेमेंट के बजाय वेबसाइट ({url}) पर ले जाता है। अनजान वेबसाइट आपका OTP या कार्ड विवरण चुरा सकती है।',
  rulePlainTextTitle: 'यह सामान्य पेमेंट लिंक नहीं है।',
  rulePlainTextDetail:
    'यह सामान्य UPI पेमेंट लिंक नहीं है। कुछ भी करने से पहले ध्यान से जाँचें।',
  ruleUnsupportedActionTitle: 'अनजान या असमर्थित UPI कमांड।',
  ruleUnsupportedActionDetail:
    'इस लिंक में सामान्य पेमेंट के बजाय कोई अनजान UPI कमांड है। जब तक स्रोत पर भरोसा न हो, आगे न बढ़ें।',
  ruleMandateTitle: 'यह बार-बार अपने-आप पैसे कटने की अनुमति माँगता है।',
  ruleMandateDetail:
    'इसे मानने पर बाद में बिना दोबारा पिन पूछे आपके खाते से अपने-आप पैसे कट सकते हैं।',
  ruleMissingPayeeTitle: 'प्राप्तकर्ता की UPI ID गायब या गलत है।',
  ruleMissingPayeeDetail:
    'इस लिंक में मान्य UPI ID नहीं है। अधूरे पेमेंट लिंक पर भरोसा न करें।',
  ruleInvalidAmountCurrencyTitle: 'राशि या मुद्रा असामान्य दिख रही है।',
  ruleInvalidAmountCurrencyDetail:
    'इस लिंक में लिखी राशि या मुद्रा अजीब दिख रही है।',
  ruleMerchantCodeInfoTitle: 'दुकान के QR जैसा दिखता है, फिर भी नाम जाँचें।',
  ruleMerchantCodeInfoDetail:
    'इसमें दुकान कोड ({mc}) है, पर पैसे देने से पहले दुकानदार से नाम ज़रूर पक्का करें।',
  ruleUnverifiedInfoTitle: 'किसी बैंक ने यह नाम चेक नहीं किया है।',
  ruleUnverifiedInfoDetail:
    'कोई भी QR कोड या लिंक के अंदर कोई भी नाम लिख सकता है।',

  nextActionStop:
    'अभी अपना पेमेंट ऐप बंद करें। किसी भरोसेमंद परिवारजन या कंपनी के असली नंबर पर कॉल करें।',
  nextActionCaution:
    'पैसे देने से पहले व्यक्ति या दुकानदार को कॉल करके नाम और राशि पक्की करें।',
  nextActionNoFlags:
    'UPI पिन डालने से पहले देख लें कि नाम और राशि आपके सामने मौजूद व्यक्ति या दुकान से मेल खाते हैं।',

  sharedTitle: 'शेयर की गई सामग्री मिली',
  sharedPrivacyNotice:
    'केवल वही संदेश या फोटो जाँची जाएगी जिसे आपने यहाँ शेयर किया है। "अभी जाँचें" दबाने तक कुछ भी सेव या भेजा नहीं जाता।',
  sharedImageFoundQr: 'शेयर की गई फोटो ({fileName}) से QR कोड पढ़ लिया गया।',
  sharedTextEditLabel: 'शेयर किया गया संदेश या लिंक (जाँच से पहले निजी जानकारी हटा सकते हैं)',
  sharedTextEditPlaceholder: 'जाँचने से पहले शेयर किया गया संदेश देखें या बदलें',
  sharedUnsupportedFileTitle: 'यह शेयर की गई फ़ाइल समर्थित नहीं है।',
  sharedUnsupportedFileBody:
    'कृपया इसके बजाय QR कोड फोटो, पेमेंट लिंक या संदेश टेक्स्ट शेयर करें ({fileName})।',
  sharedEmptyTitle: 'जाँचने के लिए कुछ नहीं मिला।',
  sharedEmptyBody:
    'शेयर किया गया संदेश खाली था या पढ़ा नहीं जा सका। आप वापस जाकर QR फोटो चुन सकते हैं या लिंक पेस्ट कर सकते हैं।',
  sharedCancelButton: 'रद्द करें',

  askTrustedContactButton: 'WhatsApp पर भरोसेमंद व्यक्ति से पूछें',
  askNamedTrustedContactButton: 'WhatsApp पर {name} से पूछें',
  notifyFamilyHeading: 'अपने परिवार को इस चेतावनी की सूचना दें',
  notifyFamilySubtext:
    'WhatsApp, SMS या किसी अन्य ऐप से चेतावनी भेजने के लिए नीचे दबाएँ (आपके दबाए बिना कुछ नहीं भेजा जाता)।',
  sendGroupSmsButton: 'सभी सेव किए गए परिवार नंबरों ({count}) को SMS भेजें',
  shareViaAppsButton: 'WhatsApp, Telegram या Instagram से शेयर करें',
  shareAlertCopiedNote:
    'चेतावनी कॉपी हो गई है। आप इसे WhatsApp, Instagram या Telegram में पेस्ट कर सकते हैं।',
  askTrustedContactHelp:
    'WhatsApp खुलेगा ताकि आपका भरोसेमंद व्यक्ति इसे जाँच सके।',
  aiContextCheckingNote: 'उन्होंने जो कहा उसकी जाँच हो रही है...',
  aiSectionTitle: 'उनकी बातों में दिखे खतरे के संकेत:',
  aiTacticRefundPretext:
    'संदेश में रिफंड या कैशबैक का लालच देकर आपसे स्कैन या पेमेंट कराया जा रहा है।',
  aiTacticImpersonation:
    'भेजने वाला बैंक स्टाफ, पुलिस या कस्टमर केयर होने का दिखावा कर रहा है।',
  aiTacticUrgency:
    'संदेश में बिना सोचे-समझे तुरंत पैसे भेजने का दबाव डाला गया है।',
  aiTacticRemoteAccess:
    'संदेश में स्क्रीन-शेयरिंग ऐप (जैसे AnyDesk या TeamViewer) का ज़िक्र है, जिससे ठग फ़ोन पर कब्ज़ा करते हैं।',
  aiTacticQrReceiveMyth:
    'संदेश झूठा दावा करता है कि पैसे पाने के लिए QR स्कैन करना या पिन डालना ज़रूरी है।',
  aiTacticFakeBillSupport:
    'संदेश में नकली बिल, सिम बंद होने या KYC की धमकी दी गई है।',
  checkAnotherButton: 'दूसरा पेमेंट जाँचें',
  cannotBlockDisclaimer:
    'ध्यान दें: यह ऐप आपके UPI ऐप के अंदर पेमेंट नहीं रोक सकता। यदि आप पहले ही ठग को पैसे भेज चुके हैं, तो तुरंत 1930 पर कॉल करें।',
};
