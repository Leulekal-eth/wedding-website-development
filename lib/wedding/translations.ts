import type { InvitationState } from './constants'

export type WeddingLanguage = 'en' | 'am'

type RsvpCopy = {
  eyebrow: string
  title: string
  intro: string
  access: Record<InvitationState, string>
  guestName: string
  guestNamePlaceholder: string
  response: string
  accept: string
  acceptHint: string
  decline: string
  declineHint: string
  guestCount: string
  oneGuest: string
  twoGuests: string
  spouseHint: string
  declineReason: string
  declinePlaceholder: string
  submit: string
  pending: string
  locked: string
  success: string
  saveError: string
}

type MediaCopy = {
  title: string
  intro: string
  guidelines: string
  privateLink: string
  upcoming: string
  closed: string
  choose: string
  formats: string
  skipped: string
  preparing: string
  upload: string
  uploading: string
  chooseFiles: string
  receivedOne: string
  receivedMany: string
  uploadUnavailable: string
  uploadError: string
  pickerLabel: string
  selectedFiles: string
}

export const weddingCopy: Record<WeddingLanguage, {
  pageTitle: string
  languageLabel: string
  eyebrow: string
  welcome: string
  nameOne: string
  conjunction: string
  nameTwo: string
  replyLink: string
  locationLink: string
  psalmTitle: string
  locationTitle: string
  churchName: string
  mapLink: string
  media: MediaCopy
  rsvp: RsvpCopy
  footer: string
}> = {
  en: {
    pageTitle: 'Wedding invitation',
    languageLabel: 'Choose language',
    eyebrow: 'With gratitude to God',
    welcome: 'We warmly invite you to celebrate with us.',
    nameOne: 'Deacon Engineer Atnatewos Mulugeta',
    conjunction: 'and',
    nameTwo: 'Doctor Rekik Fikru',
    replyLink: 'Reply to invitation',
    locationLink: 'Church location',
    psalmTitle: 'Psalm 3',
    locationTitle: 'Church',
    churchName: 'Totał Sefer Genet Holy Trinity Cathedral',
    mapLink: 'Open map',
    media: {
      title: 'Wedding memories',
      intro: 'Share your favorite photographs and video recordings with us.',
      guidelines: 'Photos and videos only. Each file can be up to 40 MB.',
      privateLink: 'Use your household’s private invitation link to share photos or videos.',
      upcoming: 'The photo and video collection is not open yet.',
      closed: 'The photo and video collection is closed.',
      choose: 'Choose photos or videos',
      formats: 'JPG, PNG, WebP, HEIC/HEIF, MP4, MOV, WebM, M4V · up to 40 MB each',
      skipped: 'Some files were skipped. Choose a supported photo or video up to 40 MB.',
      preparing: 'Preparing',
      upload: 'Upload',
      uploading: 'Uploading securely…',
      chooseFiles: 'Choose files to upload',
      receivedOne: 'file securely received.',
      receivedMany: 'files securely received.',
      uploadUnavailable: 'Uploads are not open right now.',
      uploadError: 'A file could not be uploaded. Please try again.',
      pickerLabel: 'Choose wedding photos and videos',
      selectedFiles: 'Selected files',
    },
    rsvp: {
      eyebrow: 'We would be honored by your presence',
      title: 'Kindly reply',
      intro: 'Please let us know whether you will be joining us.',
      access: {
        missing: 'Use your household’s private invitation link to submit a one-time reply.',
        active: 'Your private household link allows one reply.',
        used: 'Your household reply has already been received and locked. Thank you.',
        revoked: 'This invitation link is no longer active. Please contact the couple.',
        invalid: 'This invitation link is not valid. Please contact the couple.',
        unavailable: 'Replies are temporarily unavailable. Please try again later.',
      },
      guestName: 'Full name',
      guestNamePlaceholder: 'Enter your full name',
      response: 'Your response',
      accept: 'Accept with pleasure',
      acceptHint: 'We look forward to welcoming you',
      decline: 'Regretfully decline',
      declineHint: 'Please share a brief reason',
      guestCount: 'Number attending',
      oneGuest: '1 guest',
      twoGuests: '2 guests',
      spouseHint: 'Please include your spouse, if attending together.',
      declineReason: 'Reason for declining',
      declinePlaceholder: 'Kindly share a brief reason',
      submit: 'Submit reply',
      pending: 'Saving reply…',
      locked: 'Reply locked',
      success: 'Thank you. Your reply has been securely received and is now locked.',
      saveError: 'Your reply could not be saved. Please try again.',
    },
    footer: 'With love and gratitude',
  },
  am: {
    pageTitle: 'የሠርግ ግብዣ',
    languageLabel: 'ቋንቋ ይምረጡ',
    eyebrow: 'በእግዚአብሔር ምስጋና',
    welcome: 'ከእኛ ጋር የደስታችንን ቀን እንዲያከብሩ በአክብሮት እንጋብዛለን።',
    nameOne: 'ዲያቆን ኢንጂነር አናቲዎስ ሙሉጌታ',
    conjunction: 'እና',
    nameTwo: 'ዶክተር ረቂቅ ፍቅሩ',
    replyLink: 'ምላሽ ይስጡ',
    locationLink: 'የቤተ ክርስቲያኑ ቦታ',
    psalmTitle: 'መዝሙረ ዳዊት 3',
    locationTitle: 'ቤተ ክርስቲያን',
    churchName: 'ቶታል ሰፈረ ገነት ቅድስት ሥላሴ ካቴድራል',
    mapLink: 'ካርታውን ይመልከቱ',
    media: {
      title: 'የሠርጉ ትዝታዎች',
      intro: 'የሚወዷቸውን ፎቶዎችና ቪዲዮዎች ከእኛ ጋር ያጋሩ።',
      guidelines: 'ፎቶዎችና ቪዲዮዎች ብቻ። እያንዳንዱ ፋይል እስከ 40 ሜጋባይት ሊሆን ይችላል።',
      privateLink: 'ፎቶዎችን ወይም ቪዲዮዎችን ለማጋራት የቤተሰብዎን የግል የግብዣ አገናኝ ይጠቀሙ።',
      upcoming: 'የፎቶና ቪዲዮ ማጋሪያው ገና አልተከፈተም።',
      closed: 'የፎቶና ቪዲዮ ማጋሪያው ተዘግቷል።',
      choose: 'ፎቶዎችን ወይም ቪዲዮዎችን ይምረጡ',
      formats: 'JPG, PNG, WebP, HEIC/HEIF, MP4, MOV, WebM, M4V · እያንዳንዱ እስከ 40 MB',
      skipped: 'አንዳንድ ፋይሎች አልተጨመሩም። እስከ 40 MB የሆነ የሚደገፍ ፎቶ ወይም ቪዲዮ ይምረጡ።',
      preparing: 'በማዘጋጀት ላይ',
      upload: 'ይስቀሉ',
      uploading: 'በደህንነት በመስቀል ላይ…',
      chooseFiles: 'የሚሰቀሉ ፋይሎችን ይምረጡ',
      receivedOne: 'ፋይል በደህንነት ደርሷል።',
      receivedMany: 'ፋይሎች በደህንነት ደርሰዋል።',
      uploadUnavailable: 'ስቀላው አሁን አልተከፈተም።',
      uploadError: 'ፋይሉን መስቀል አልተቻለም። እንደገና ይሞክሩ።',
      pickerLabel: 'የሠርግ ፎቶዎችንና ቪዲዮዎችን ይምረጡ',
      selectedFiles: 'የተመረጡ ፋይሎች',
    },
    rsvp: {
      eyebrow: 'መገኘታችሁ በረከት ነው',
      title: 'ምላሽ ይስጡ',
      intro: 'በዚህ ደስታችን ውስጥ ይታደማሉ ወይስ አይታደሙ ያሳውቁን።',
      access: {
        missing: 'አንድ ጊዜ ምላሽ ለመስጠት የቤተሰብዎን የግል የግብዣ አገናኝ ይጠቀሙ።',
        active: 'የግል የቤተሰብ አገናኝዎ አንድ ጊዜ ምላሽ እንዲሰጡ ይፈቅዳል።',
        used: 'የቤተሰብዎ ምላሽ ተቀብለን ቆልፈነዋል። እናመሰግናለን።',
        revoked: 'ይህ የግብዣ አገናኝ ከእንግዲህ አይሰራም። ከጥንዶቹ ጋር ይገናኙ።',
        invalid: 'ይህ የግብዣ አገናኝ ትክክል አይደለም። ከጥንዶቹ ጋር ይገናኙ።',
        unavailable: 'የምላሽ አገልግሎቱ ለጊዜው አይሰራም። ቆይተው ይሞክሩ።',
      },
      guestName: 'ሙሉ ስም',
      guestNamePlaceholder: 'ሙሉ ስምዎን ያስገቡ',
      response: 'ምላሽዎ',
      accept: 'በደስታ እቀበላለሁ',
      acceptHint: 'በደስታ እንቀበላችኋለን',
      decline: 'መገኘት አልችልም',
      declineHint: 'አጭር ምክንያት ይግለጹ',
      guestCount: 'የሚመጡ ሰዎች ብዛት',
      oneGuest: '1 ሰው',
      twoGuests: '2 ሰዎች',
      spouseHint: 'አብረው ከሚመጡ የትዳር ጓደኛዎን ያካትቱ።',
      declineReason: 'የማይመጡበት ምክንያት',
      declinePlaceholder: 'አጭር ምክንያት ይግለጹ',
      submit: 'ምላሹን ይላኩ',
      pending: 'ምላሹን በማስቀመጥ ላይ…',
      locked: 'ምላሹ ተቆልፏል',
      success: 'እናመሰግናለን። ምላሽዎ በደህንነት ተቀብሎ ተቆልፏል።',
      saveError: 'ምላሽዎን ማስቀመጥ አልተቻለም። እንደገና ይሞክሩ።',
    },
    footer: 'በፍቅርና በምስጋና',
  },
}

export const psalmThree = {
  en: {
    context: 'A Psalm of David, when he fled from Absalom his son.',
    source: 'King James Version',
    verses: [
      { number: '1', text: 'Lord, how are they increased that trouble me! many are they that rise up against me.' },
      { number: '2', text: 'Many there be which say of my soul, There is no help for him in God. Selah.' },
      { number: '3', text: 'But thou, O Lord, art a shield for me; my glory, and the lifter up of mine head.' },
      { number: '4', text: 'I cried unto the Lord with my voice, and he heard me out of his holy hill. Selah.' },
      { number: '5', text: 'I laid me down and slept; I awaked; for the Lord sustained me.' },
      { number: '6', text: 'I will not be afraid of ten thousands of people, that have set themselves against me round about.' },
      { number: '7', text: 'Arise, O Lord; save me, O my God: for thou hast smitten all mine enemies upon the cheek bone; thou hast broken the teeth of the ungodly.' },
      { number: '8', text: 'Salvation belongeth unto the Lord: thy blessing is upon thy people. Selah.' },
    ],
  },
  am: {
    context: 'የዳዊት መዝሙር፥ ከልጁ ከአቤሴሎም ተሰዶ በሸሸ ጊዜ።',
    source: 'የአቡ ሩሚ 1886 ትርጉም',
    verses: [
      { number: '፩', text: 'አቤቱ የሚያስጨንቁኝ በላዬም የቆሙት እንደ ምን ብዙ ናቸው።' },
      { number: '፪', text: 'ብዙ ሰዎች ነፍሴን አልዋት። ባምላኩ መድኃኒት የለውም ሴላ።' },
      { number: '፫', text: 'አንተ ግን አቤቱ በዙርያዬ ጋሻዬ ነኽ። ክብሬንና ራሴንም ከፍ ከፍ የምታደርገው አንተ ነኽ።' },
      { number: '፬', text: 'በቃሌ ወደ እግዚአብሔር እጮኻለሁ ከተቀደሰ ተራራውም ይሰማኛል። ሴላ።' },
      { number: '፭', text: 'እኔ ተኛሁ አንቀላፋሁም እግዚአብሔርም ደግፎኛልና ነቃሁ።' },
      { number: '፮', text: 'ከሚከቡኝ ከሕዝብ አእላፋት አልፈራም።' },
      { number: '፯', text: 'ተነሣ አቤቱ አምላኬ ሆይ አድነኝ። አንተ የጸላቶቼን ሁሉ መንጋጋ መትተኻልና። የክፎችንም ጥርስ ሰብረሃልና።' },
      { number: '፰', text: 'ማዳን የእግዚአብሔር ነው በሕዝብኽም ላይ በረከትኽ። ሴላ።' },
    ],
  },
} as const
