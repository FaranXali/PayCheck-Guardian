export const en = {
  appName: 'PayCheck Guardian',
  appTagline: 'Check any QR photo or payment link before you enter your UPI PIN.',
  companionNotice:
    'Helpful guide only: this app cannot stop a payment inside Google Pay, PhonePe, Paytm, or BHIM.',

  // Language setup & settings
  onboardingTitle: 'Pick Your Language',
  onboardingSubtitle:
    'Warnings are always shown in English, plus the language you pick here.',
  englishAlwaysOnBadge: 'English is always on',
  selectSecondLanguageLabel: 'Choose one more language',
  continueButton: 'Continue',
  settingsTitle: 'Settings',
  settingsLanguageSection: 'Language for warnings',
  settingsLanguageHelp:
    'English always stays on. You can change your second language here.',
  settingsTrustedContactSection: 'Family contacts (Up to 3, Optional)',
  settingsTrustedContactHelp:
    'Save up to 3 family members or trusted friends so you can alert them quickly if a warning appears.',
  trustedContactSlotLabel: 'Family member {number}',
  trustedContactNameLabel: 'Name',
  trustedContactNamePlaceholder: 'Example: Son / Daughter / Friend',
  trustedContactPhoneLabel: 'Phone number',
  trustedContactPhonePlaceholder: 'Example: 9876543210',
  autoNotifyWhatsAppToggle:
    'Automatically send a WhatsApp alert to saved family numbers on STOP warnings',
  autoNotifyWhatsAppHelp:
    'Requires a WhatsApp Business / Twilio WhatsApp API key configured on the server.',
  autoNotifySending: 'Sending automatic WhatsApp alert to family contacts...',
  autoNotifySent: 'Automatic WhatsApp alert sent to {count} family contact(s).',
  autoNotifyPartial:
    'Automatic WhatsApp alert sent to {sent} contact(s), failed for {failed}. Use the buttons below if needed.',
  autoNotifyUnconfigured:
    'Automatic WhatsApp sending is not connected on the server yet. Tap a button below to send on WhatsApp now.',
  autoNotifyFailed:
    'Could not send automatic WhatsApp alert. Please tap a button below to send on WhatsApp now.',
  saveSettingsButton: 'Save',
  settingsSavedMessage: 'Saved on this phone.',
  resetSetupButton: 'Start setup again',
  backButton: 'Back to check another',
  backGenericButton: 'Back',
  openSettingsLabel: 'Settings',

  // Simplified Home screen
  homeHeroTitle: "Before you pay, let's check.",
  homeHeroBody:
    "Someone sent you a QR code or payment link? We'll help you understand it.",
  stepOneLabel: 'Choose how to check',
  actionUploadQrTitle: 'Check a QR code',
  actionPasteLinkTitle: 'Paste a payment link',
  contextInputLabel: 'What did they tell you? (Optional)',
  contextInputPlaceholder: 'For example: "Scan this to get your refund"',
  analyzeButton: 'Check now',
  pasteLinkLabel: 'Paste the payment link here',
  pasteLinkPlaceholder: 'Paste the link from WhatsApp or SMS',
  qrSelectedFile: 'Photo chosen: {fileName}',
  qrDecoding: 'Reading the QR photo...',
  qrDecodedPreviewLabel: 'QR photo ready. Tap "Check now" below.',
  clearInputButton: 'Clear',

  // QR decode errors
  qrErrorNoCodeTitle: 'We could not see a QR code in this photo.',
  qrErrorNoCodeBody:
    'Please pick a clearer photo or crop closer to the square QR code.',
  qrErrorUnreadableTitle: 'We could not open this photo.',
  qrErrorUnreadableBody:
    'Please choose another photo from your phone.',

  // Verdicts (NEVER use "SAFE")
  verdictStopTitle: 'STOP! Do not enter your UPI PIN.',
  verdictStopSummary:
    'This asks you to SEND money. It does not send money to you.',
  verdictCautionTitle: 'BE CAREFUL — Check before paying.',
  verdictCautionSummary:
    'Check the recipient and amount carefully before approving.',
  verdictNoFlagsTitle: 'NO RED FLAGS FOUND',
  verdictNoFlagsSummary:
    'We found a payment instruction to the displayed recipient. No suspicious indicators were detected in our checks. Check the recipient and amount before approving.',

  // Payment direction & UPI PIN explanations
  directionPayWithAmount:
    'This sends ₹{amount} from your bank to {payee}. It will NOT send money to you.',
  directionPayNoAmount:
    'This sends money from your bank to {payee}. It will NOT send money to you.',
  directionMandate:
    'This lets money leave your bank again and again automatically. Do not enter your PIN unless you want repeat payments.',
  directionNonUpiUrl:
    'This QR opens a website, not a UPI payment. Fake websites can steal your OTP or card details.',
  directionUnsupportedUpi:
    'This uses an unsupported or unknown UPI action. It is not a standard outgoing payment. Do not approve it unless you know what it does.',
  directionNotPayment:
    'This is not a UPI payment link.',
  pinGoldenRuleTitle: 'Important UPI PIN rule',
  pinGoldenRuleBody:
    'To get money, you NEVER scan a QR or enter your UPI PIN.',

  // Result labels + Progressive Disclosure + Audio
  questionWhatIsHappening: 'What this does',
  questionWhyConcerned: 'Why we warned you',
  questionWhatToDo: 'What to do',
  listenWarningButton: 'Listen to this warning',
  stopListeningButton: 'Stop listening',
  speechNotSupportedNote:
    'Voice reading is not available in this browser. Please read the warning on screen.',
  speechEnglishOnlyNote:
    'Regional voice is not installed on this device, so the warning was read in English.',
  seePaymentDetailsButton: 'See payment details',
  hidePaymentDetailsButton: 'Hide payment details',
  fieldPayeeName: 'Recipient name',
  fieldPayeeUpiId: 'UPI ID',
  fieldAmount: 'Amount',
  fieldCurrency: 'Currency',
  fieldNote: 'Transaction note',
  fieldRawPayload: 'What the QR or link actually contains',
  fieldAnalysisLimitations: 'Limitations of this check',
  analysisLimitationsBody:
    'PayCheck Guardian only reads what is written inside the QR or link. It cannot check who really owns the UPI ID, and it cannot block or cancel payments inside your UPI app. If you already paid a scammer, call 1930 right away.',
  fieldNotProvided: 'Not given',
  fieldAmountOpen: 'Not fixed (you type the amount yourself)',

  // Rule findings (plain, everyday wording)
  ruleReceivePretextTitle: 'They said you will get money, but this pays them.',
  ruleReceivePretextDetail:
    'The message talks about receiving a refund, prize, or money, while this QR or link takes money OUT of your bank.',
  ruleRefundNoteTitle: 'It says "Refund" or "Prize" on a payment request.',
  ruleRefundNoteDetail:
    'Scammers write "refund", "cashback", or "prize" to trick people into typing their PIN and losing money.',
  ruleUrgencyContextTitle: 'They are rushing you or pretending to be official.',
  ruleUrgencyContextDetail:
    'The message pushes you to pay right away or claims to be bank staff, customer care, or police.',
  ruleBillKycPretextTitle: 'Fake power bill, SIM, or bank KYC threat.',
  ruleBillKycPretextDetail:
    'Scammers threaten to cut power or block your SIM or bank so you pay in a hurry. Real companies do not ask for urgent personal UPI payments.',
  ruleSuspiciousPayeeTitle: 'The name uses words like "Refund" or "Support".',
  ruleSuspiciousPayeeDetail:
    'Anyone can type "Refund", "Helpdesk", or "Customer Care" as their name. That does not mean they are genuine.',
  ruleHighAmountTitle: 'A big amount (₹{amount}) is requested.',
  ruleHighAmountDetail:
    'Call the person or shop directly before sending ₹{amount}.',
  ruleNonUpiLinkTitle: 'This QR opens an unknown website.',
  ruleNonUpiLinkDetail:
    'This QR goes to a website ({url}) instead of a normal payment. Unknown websites can steal your OTP or card details.',
  rulePlainTextTitle: 'This is not a normal payment link.',
  rulePlainTextDetail:
    'This text is not a standard UPI payment link. Check carefully before doing anything.',
  ruleUnsupportedActionTitle: 'Unknown or unsupported UPI action.',
  ruleUnsupportedActionDetail:
    'This link uses an unfamiliar UPI command instead of a normal payment. Do not proceed unless you trust the source.',
  ruleMandateTitle: 'This asks for automatic repeat payments.',
  ruleMandateDetail:
    'If you approve this, money can be taken from your account automatically later without asking your PIN again.',
  ruleMissingPayeeTitle: 'The recipient UPI ID is missing or broken.',
  ruleMissingPayeeDetail:
    'This link does not have a valid UPI ID. Do not trust incomplete payment links.',
  ruleInvalidAmountCurrencyTitle: 'The amount or currency looks unusual.',
  ruleInvalidAmountCurrencyDetail:
    'The amount or currency written inside this link looks strange.',
  ruleMerchantCodeInfoTitle: 'Looks like a shop QR, but still check the name.',
  ruleMerchantCodeInfoDetail:
    'This includes a shop code ({mc}), which shops often use, but always confirm the shop name with the shopkeeper before paying.',
  ruleUnverifiedInfoTitle: 'No bank checked this name.',
  ruleUnverifiedInfoDetail:
    'Anyone can write any recipient name inside a QR code or link.',

  // Recommended actions
  nextActionStop:
    'Close your payment app right now. Call a family member you trust or the real company number.',
  nextActionCaution:
    'Call the person or shopkeeper to confirm the name and amount before paying.',
  nextActionNoFlags:
    'Check that the name and amount match the person or shop in front of you before typing your UPI PIN.',

  // Shared content received screen (Web Share Target)
  sharedTitle: 'Shared content received',
  sharedPrivacyNotice:
    'Only the message or photo you shared here is checked. Nothing is saved or sent until you tap Check now.',
  sharedImageFoundQr: 'QR code read from shared photo ({fileName}).',
  sharedTextEditLabel: 'Shared message or link (you can remove private details before checking)',
  sharedTextEditPlaceholder: 'Review or edit the shared message before checking',
  sharedUnsupportedFileTitle: 'This shared file is not supported.',
  sharedUnsupportedFileBody:
    'Please share a QR code photo, payment link, or message text instead ({fileName}).',
  sharedEmptyTitle: 'Nothing was received to check.',
  sharedEmptyBody:
    'The shared message was empty or could not be read. You can go back and choose a QR photo or paste a link directly.',
  sharedCancelButton: 'Cancel',

  // Bottom actions, WhatsApp & AI Context (reviewed static strings)
  askTrustedContactButton: 'Ask a trusted person on WhatsApp',
  askNamedTrustedContactButton: 'Ask {name} on WhatsApp',
  notifyFamilyHeading: 'Notify your family about this alert',
  notifyFamilySubtext:
    'Tap below to send this warning via WhatsApp, SMS, or another app (nothing is sent without your tap).',
  sendGroupSmsButton: 'Send SMS to all saved family numbers ({count})',
  shareViaAppsButton: 'Share via WhatsApp, Telegram, or Instagram',
  shareAlertCopiedNote:
    'Alert text copied. Paste it into WhatsApp, Instagram, or Telegram.',
  askTrustedContactHelp:
    'Opens WhatsApp with a summary so someone you trust can check it for you.',
  aiContextCheckingNote: 'Checking what they told you...',
  aiSectionTitle: 'Signs spotted in what they told you:',
  aiTacticRefundPretext:
    'The message promises a refund or cashback to get you to scan or pay.',
  aiTacticImpersonation:
    'The sender pretends to be bank staff, police, or customer support.',
  aiTacticUrgency:
    'The message pushes you to pay right away without checking.',
  aiTacticRemoteAccess:
    'The message mentions screen-sharing apps (like AnyDesk or TeamViewer), which scammers use to control phones.',
  aiTacticQrReceiveMyth:
    'The message claims you must scan a QR or enter your PIN to receive money, which is false.',
  aiTacticFakeBillSupport:
    'The message uses a fake overdue bill, SIM block, or KYC threat.',
  checkAnotherButton: 'Check another payment',
  cannotBlockDisclaimer:
    'Remember: this app cannot stop a payment inside your UPI app. If you already paid a scammer, call 1930 right away.',
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationDictionary = Record<TranslationKey, string>;
