"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ArabicIcon, EnglishIcon } from "./icons";

export type Lang = "en" | "ar";

const KEY = "cafe_flow_lang";

const en = {
  staffSignIn: "Staff sign in",
  iWorkHere: "I work here",
  tableService: "Table service",
  heroTitle: "Order from your table.",
  heroLead: "Scan the QR code at your cafe, pick your table, and send the order. Staff use the same site to keep the menu and follow each receipt.",
  howVisit: "How a visit works",
  heroAlt: "A sunlit cafe table with two coffees and croissants",
  step: "Step {n}",
  step1Title: "Open the cafe’s menu",
  step1Text: "The QR code printed at the cafe opens that cafe’s menu. You do not need an account.",
  step1Alt: "A latte and a slice of cake on a wooden table",
  step2Title: "Choose your table",
  step2Text: "Set your table number before you place the order. Tables are numbered from 1.",
  step2Alt: "A coffee cup beside a wooden block marked with the table number 4",
  step3Title: "Send one receipt",
  step3Text: "The cafe receives the order as a receipt, with each item, its price, and one total.",
  step3Alt: "A blank order slip on a cafe counter, with cups and an espresso machine behind it",
  forStaff: "For the people running the cafe",
  forStaffText: "Sign in with the username you were given to edit the menu, watch orders, or move a receipt along.",
  username: "Username",
  password: "Password",
  showPassword: "Show password",
  hidePassword: "Hide password",
  signIn: "Sign in",
  signOut: "Sign out",
  signInFailed: "Sign in failed",
  loading: "Loading…",
  loadingMenu: "Loading menu…",
  loadingReceipt: "Loading receipt…",
  loadingCafe: "Loading cafe…",
  suggestions: "Suggestions",
  yourTable: "Your table",
  tableRange: "Table number, from 1 to {n}",
  itemsSelected: "{n} items selected",
  itemSelected: "1 item selected",
  placeOrder: "Place order",
  add: "Add",
  couldNotPlace: "Could not place the order",
  table: "Table {n}",
  total: "Total {n}",
  canceledNote: "This order is canceled. Place a new order from the menu.",
  statusSent: "Sent",
  statusReceived: "Received",
  statusPreparing: "Getting ready",
  statusDone: "Done",
  markFinished: "Mark finished",
  markCanceled: "Mark canceled",
  confirm: "Confirm",
  keepOrder: "Keep order",
  confirmFinishOrder: "Mark table {n} finished?",
  confirmCancelOrder: "Cancel table {n}?",
  statusCanceled: "Canceled",
  cafes: "Cafes",
  noLocation: "No location yet",
  tablesCount: "{n} tables",
  newCafe: "New cafe",
  sectionBasics: "Basics",
  sectionPlace: "Place & hours",
  sectionLook: "Look",
  sectionSocial: "Social",
  name: "Name",
  phone: "Phone",
  location: "Location",
  searchMap: "Search",
  mapQuery: "Search for a place",
  openInMaps: "Open in maps",
  clearPlace: "Clear place",
  pickLocation: "Pick location",
  changeLocation: "Change location",
  useThisPlace: "Use this place",
  findingLocation: "Finding your location…",
  noPlaceFound: "No place found",
  tablesFromOne: "Tables, numbered from 1",
  workTime: "Work time",
  opensAt: "Opens",
  closesAt: "Closes",
  workDays: "Days",
  workDaily: "Daily",
  daySun: "Sun",
  dayMon: "Mon",
  dayTue: "Tue",
  dayWed: "Wed",
  dayThu: "Thu",
  dayFri: "Fri",
  daySat: "Sat",
  errorWorkHoursBoth: "Open and close times are both required",
  errorWorkDay: "Choose at least one work day",
  logo: "Logo",
  cafeImage: "Image",
  lookMissing: "Add a logo and cover image so they appear on the guest menu.",
  noLogoYet: "No logo yet",
  noCoverYet: "No cover image yet",
  chooseFile: "Choose file",
  changeFile: "Change file",
  noFileChosen: "No file chosen",
  compressingImage: "Compressing…",
  background: "Background",
  textColor: "Text",
  accent: "Accent",
  pickColor: "Pick {label}",
  socialSite: "Site",
  socialUrl: "URL",
  chooseSocialSite: "Choose a site",
  socialInstagram: "Instagram",
  socialFacebook: "Facebook",
  socialX: "X",
  socialTikTok: "TikTok",
  socialYouTube: "YouTube",
  socialSnapchat: "Snapchat",
  socialWhatsApp: "WhatsApp",
  errorChooseSocialSite: "Choose a social site",
  description: "Description",
  createCafe: "Create cafe",
  couldNotCreate: "Could not create the cafe",
  requestFailed: "Request failed",
  menu: "Menu",
  orders: "Orders",
  team: "Team",
  page: "Page",
  category: "Category",
  imageUrl: "Image URL",
  discount: "Discount percent",
  categoryLead: "Group items on the public menu.",
  addCategory: "Add category",
  item: "Item",
  itemLead: "Add a drink or food to a category.",
  price: "Price",
  addItem: "Add item",
  edit: "Edit",
  saveItem: "Save item",
  saveCategory: "Save category",
  menuList: "Current menu",
  menuEmpty: "No categories yet.",
  noItemsInCategory: "No items in this category yet.",
  delete: "Delete",
  suggestionsHint: "Shown at the top of the menu",
  suggestionsLead: "Pick items to feature above the rest of the menu.",
  suggestionsPicked: "{n} selected",
  suggestionsEmpty: "Add menu items first, then choose suggestions here.",
  saveSuggestions: "Save suggestions",
  noOrders: "No orders yet.",
  cancel: "Cancel",
  newAccount: "New account",
  noStaff: "No accounts yet.",
  saveAccount: "Save account",
  newPassword: "New password",
  passwordKeep: "Leave blank to keep the current password.",
  confirmDeleteAccount: "Delete {name}?",
  role: "Role",
  roleCashier: "Cashier",
  roleCafeAdmin: "Cafe admin",
  roleSuperAdmin: "Super admin",
  create: "Create",
  tablesSpan: "Tables 1 to {n}",
  menuLink: "Menu link: {url}",
  menuLinkLabel: "Menu link:",
  printQr: "Print QR",
  saveCafe: "Save cafe",
  errorInvalidLogin: "Invalid username or password",
  errorSignInRequired: "Sign in required",
  errorCafeNotFound: "Cafe not found",
  errorOrderNotFound: "Order not found",
  errorLineNotFound: "Line not found",
  errorCategoryNotFound: "Category not found",
  errorItemNotFound: "Item not found",
  errorForbidden: "You cannot do that",
  errorWrongCafe: "This cafe is outside your account",
  errorNeedItem: "An order needs at least one item",
  errorBadLine: "Invalid order line",
  errorLineFields: "Each line needs an item and a quantity of at least 1",
  errorItemOffMenu: "An item on this order is not on the menu",
  errorNotOnMenu: "That item is not on this cafe's menu",
  errorCanceledStays: "A canceled order stays canceled",
  errorBadStatus: "Choose sent, received, getting ready, or done",
  errorBadQuantity: "Quantity must be a whole number of at least 1",
  errorChangeItemOrQty: "Change the item or the quantity",
  errorCannotEdit: "This order cannot be edited",
  errorMoveItems: "Move or delete this category's items first",
  errorCategoryMissing: "Category not found in this cafe",
  errorPrice: "Price must be zero or more",
  errorSuggestions: "Suggestions must be items from this cafe",
  errorSuggestionOnce: "Each suggestion can appear once",
  errorUsernameTaken: "That username is already used",
  errorAccountNotFound: "Account not found",
  errorCannotRemoveSelf: "You cannot remove your own account",
  errorRole: "Role must be a cafe admin or a cashier",
  errorPercent: "Discount percent must be a whole number from 0 to 100",
  errorTableCount: "Table count must be a whole number starting at 1",
  errorTableRange: "Table number must be from 1 to {n}",
  errorRequired: "{label} is required",
  errorColor: "{label} must be a color like #112233",
  errorExpectedText: "Expected text",
  errorSocialList: "Social links must be a list",
  errorSocialLink: "Social link {n} is invalid",
  errorItemIds: "itemIds must be a list",
  errorFetch: "Could not reach the server. Check the connection and try again.",
  errorInvalidStatus: "Invalid status",
  errorInvalidQuantity: "Invalid quantity",
  errorLogoImage: "Logo must be an image",
  errorCafeImageType: "Image must be an image",
  errorLogoSize: "Logo must be 2 MB or smaller",
  errorImageSize: "Image must be 2 MB or smaller",
  errorFileTooLarge: "Each image must be 2 MB or smaller",
  errorLogoRequired: "Choose a logo",
  errorImageRequired: "Choose an image",
  errorChoosePlace: "Choose a place on the map",
};

const ar: typeof en = {
  staffSignIn: "دخول الموظفين",
  iWorkHere: "أعمل هنا",
  tableService: "خدمة الطاولات",
  heroTitle: "اطلب من طاولتك.",
  heroLead: "امسح رمز الاستجابة في المقهى، اختر رقم طاولتك، ثم أرسل الطلب. يستخدم الموظفون الموقع نفسه لمتابعة القائمة والإيصالات.",
  howVisit: "كيف تتم الزيارة",
  heroAlt: "طاولة مقهى مشمسة عليها فنجانان من القهوة وكرواسون",
  step: "الخطوة {n}",
  step1Title: "افتح قائمة المقهى",
  step1Text: "رمز الاستجابة المطبوع في المقهى يفتح قائمة ذلك المقهى فقط. لا تحتاج إلى حساب.",
  step1Alt: "لاتيه وقطعة كيك على طاولة خشبية",
  step2Title: "اختر طاولتك",
  step2Text: "حدّد رقم الطاولة قبل إرسال الطلب. الترقيم يبدأ من 1.",
  step2Alt: "فنجان قهوة بجانب مكعب خشبي عليه رقم الطاولة 4",
  step3Title: "أرسل إيصالاً واحداً",
  step3Text: "يصل الطلب إلى المقهى كإيصال، فيه كل صنف وسعره والمجموع.",
  step3Alt: "ورقة طلب فارغة على منضدة المقهى، وفي الخلفية فناجين وآلة إسبريسو",
  forStaff: "لمن يدير المقهى",
  forStaffText: "سجّل الدخول باسم المستخدم الذي أُعطي لك لتعديل القائمة أو متابعة الطلبات أو تحريك الإيصال.",
  username: "اسم المستخدم",
  password: "كلمة المرور",
  showPassword: "إظهار كلمة المرور",
  hidePassword: "إخفاء كلمة المرور",
  signIn: "دخول",
  signOut: "خروج",
  signInFailed: "تعذّر تسجيل الدخول",
  loading: "جارٍ التحميل…",
  loadingMenu: "جارٍ تحميل القائمة…",
  loadingReceipt: "جارٍ تحميل الإيصال…",
  loadingCafe: "جارٍ تحميل المقهى…",
  suggestions: "اقتراحات",
  yourTable: "طاولتك",
  tableRange: "رقم الطاولة، من 1 إلى {n}",
  itemsSelected: "{n} أصناف محددة",
  itemSelected: "صنف واحد محدد",
  placeOrder: "إرسال الطلب",
  add: "أضف",
  couldNotPlace: "تعذّر إرسال الطلب",
  table: "طاولة {n}",
  total: "المجموع {n}",
  canceledNote: "هذا الطلب ملغى. أرسل طلباً جديداً من القائمة.",
  statusSent: "مُرسل",
  statusReceived: "مُستلم",
  statusPreparing: "قيد التحضير",
  statusDone: "جاهز",
  markFinished: "إنهاء الطلب",
  markCanceled: "إلغاء الطلب",
  confirm: "تأكيد",
  keepOrder: "إبقاء الطلب",
  confirmFinishOrder: "إنهاء طلب الطاولة {n}؟",
  confirmCancelOrder: "إلغاء طلب الطاولة {n}؟",
  statusCanceled: "ملغى",
  cafes: "المقاهي",
  noLocation: "لا يوجد موقع بعد",
  tablesCount: "{n} طاولات",
  newCafe: "مقهى جديد",
  sectionBasics: "الأساسيات",
  sectionPlace: "المكان وساعات العمل",
  sectionLook: "المظهر",
  sectionSocial: "التواصل",
  name: "الاسم",
  phone: "الهاتف",
  location: "الموقع",
  searchMap: "بحث",
  mapQuery: "ابحث عن مكان",
  openInMaps: "افتح في الخرائط",
  clearPlace: "مسح المكان",
  pickLocation: "اختر الموقع",
  changeLocation: "تغيير الموقع",
  useThisPlace: "استخدم هذا المكان",
  findingLocation: "جاري تحديد موقعك…",
  noPlaceFound: "لم يُعثر على مكان",
  tablesFromOne: "عدد الطاولات، والترقيم من 1",
  workTime: "وقت العمل",
  opensAt: "يفتح",
  closesAt: "يغلق",
  workDays: "الأيام",
  workDaily: "يومياً",
  daySun: "أحد",
  dayMon: "إثنين",
  dayTue: "ثلاثاء",
  dayWed: "أربعاء",
  dayThu: "خميس",
  dayFri: "جمعة",
  daySat: "سبت",
  errorWorkHoursBoth: "يجب إدخال وقت الفتح ووقت الإغلاق معاً",
  errorWorkDay: "اختر يوماً واحداً على الأقل للعمل",
  logo: "الشعار",
  cafeImage: "الصورة",
  lookMissing: "أضف شعاراً وصورة غلاف لتظهرا في قائمة الزبائن.",
  noLogoYet: "لا شعار بعد",
  noCoverYet: "لا صورة غلاف بعد",
  chooseFile: "اختر ملفاً",
  changeFile: "تغيير الملف",
  noFileChosen: "لم يُختر ملف",
  compressingImage: "جاري الضغط…",
  background: "الخلفية",
  textColor: "لون النص",
  accent: "اللون المميز",
  pickColor: "اختيار {label}",
  socialSite: "الموقع",
  socialUrl: "الرابط",
  chooseSocialSite: "اختر موقعاً",
  socialInstagram: "إنستغرام",
  socialFacebook: "فيسبوك",
  socialX: "إكس",
  socialTikTok: "تيك توك",
  socialYouTube: "يوتيوب",
  socialSnapchat: "سناب شات",
  socialWhatsApp: "واتساب",
  errorChooseSocialSite: "يرجى اختيار موقع تواصل",
  description: "الوصف",
  createCafe: "إنشاء المقهى",
  couldNotCreate: "تعذّر إنشاء المقهى",
  requestFailed: "فشل الطلب",
  menu: "القائمة",
  orders: "الطلبات",
  team: "الفريق",
  page: "الصفحة",
  category: "تصنيف",
  imageUrl: "رابط الصورة",
  discount: "نسبة الخصم",
  categoryLead: "نظّم الأصناف في مجموعات على قائمة الزبائن.",
  addCategory: "إضافة تصنيف",
  item: "صنف",
  itemLead: "أضف مشروباً أو طعاماً إلى تصنيف.",
  price: "السعر",
  addItem: "إضافة صنف",
  edit: "تعديل",
  saveItem: "حفظ الصنف",
  saveCategory: "حفظ التصنيف",
  menuList: "القائمة الحالية",
  menuEmpty: "لا توجد تصنيفات بعد.",
  noItemsInCategory: "لا توجد أصناف في هذا التصنيف بعد.",
  delete: "حذف",
  suggestionsHint: "تظهر في أعلى القائمة",
  suggestionsLead: "اختر أصنافاً لتظهر في أعلى قائمة الزبائن.",
  suggestionsPicked: "{n} محددة",
  suggestionsEmpty: "أضف أصنافاً للقائمة أولاً، ثم اختر الاقتراحات هنا.",
  saveSuggestions: "حفظ الاقتراحات",
  noOrders: "لا طلبات بعد.",
  cancel: "إلغاء",
  newAccount: "حساب جديد",
  noStaff: "لا حسابات بعد.",
  saveAccount: "حفظ الحساب",
  newPassword: "كلمة مرور جديدة",
  passwordKeep: "اتركه فارغاً للإبقاء على كلمة المرور الحالية.",
  confirmDeleteAccount: "حذف {name}؟",
  role: "الدور",
  roleCashier: "أمين الصندوق",
  roleCafeAdmin: "مدير المقهى",
  roleSuperAdmin: "مدير عام",
  create: "إنشاء",
  tablesSpan: "الطاولات من 1 إلى {n}",
  menuLink: "رابط القائمة: {url}",
  menuLinkLabel: "رابط القائمة:",
  printQr: "طباعة الرمز",
  saveCafe: "حفظ المقهى",
  errorInvalidLogin: "اسم المستخدم أو كلمة المرور غير صحيحة",
  errorSignInRequired: "يلزم تسجيل الدخول",
  errorCafeNotFound: "المقهى غير موجود",
  errorOrderNotFound: "الطلب غير موجود",
  errorLineNotFound: "السطر غير موجود",
  errorCategoryNotFound: "التصنيف غير موجود",
  errorItemNotFound: "الصنف غير موجود",
  errorForbidden: "لا يمكنك القيام بذلك",
  errorWrongCafe: "هذا المقهى خارج حسابك",
  errorNeedItem: "يحتاج الطلب إلى صنف واحد على الأقل",
  errorBadLine: "سطر الطلب غير صالح",
  errorLineFields: "كل سطر يحتاج إلى صنف وكمية لا تقل عن 1",
  errorItemOffMenu: "أحد أصناف هذا الطلب ليس في القائمة",
  errorNotOnMenu: "هذا الصنف ليس في قائمة هذا المقهى",
  errorCanceledStays: "الطلب الملغى يبقى ملغى",
  errorBadStatus: "اختر مُرسلاً أو مُستلماً أو قيد التحضير أو جاهزاً",
  errorBadQuantity: "الكمية يجب أن تكون عدداً صحيحاً لا يقل عن 1",
  errorChangeItemOrQty: "غيّر الصنف أو الكمية",
  errorCannotEdit: "لا يمكن تعديل هذا الطلب",
  errorMoveItems: "انقل أصناف هذا التصنيف أو احذفها أولاً",
  errorCategoryMissing: "التصنيف غير موجود في هذا المقهى",
  errorPrice: "السعر يجب أن يكون صفراً أو أكثر",
  errorSuggestions: "الاقتراحات يجب أن تكون أصنافاً من هذا المقهى",
  errorSuggestionOnce: "كل اقتراح يظهر مرة واحدة",
  errorUsernameTaken: "اسم المستخدم مستخدم بالفعل",
  errorAccountNotFound: "الحساب غير موجود",
  errorCannotRemoveSelf: "لا يمكنك حذف حسابك",
  errorRole: "الدور يجب أن يكون مدير مقهى أو أمين صندوق",
  errorPercent: "نسبة الخصم يجب أن تكون عدداً صحيحاً من 0 إلى 100",
  errorTableCount: "عدد الطاولات يجب أن يكون عدداً صحيحاً يبدأ من 1",
  errorTableRange: "رقم الطاولة يجب أن يكون من 1 إلى {n}",
  errorRequired: "يرجى إدخال {label}",
  errorColor: "{label} يجب أن يكون لوناً مثل #112233",
  errorExpectedText: "النص مطلوب",
  errorSocialList: "روابط التواصل يجب أن تكون قائمة",
  errorSocialLink: "رابط التواصل {n} غير صالح",
  errorItemIds: "قائمة الاقتراحات غير صالحة",
  errorFetch: "تعذّر الاتصال بالخادم. تحقق من الاتصال ثم أعد المحاولة.",
  errorInvalidStatus: "الحالة غير صالحة",
  errorInvalidQuantity: "الكمية غير صالحة",
  errorLogoImage: "يجب أن يكون الشعار صورة",
  errorCafeImageType: "يجب أن تكون الصورة ملف صورة",
  errorLogoSize: "يجب ألا يتجاوز الشعار 2 ميغابايت",
  errorImageSize: "يجب ألا تتجاوز الصورة 2 ميغابايت",
  errorFileTooLarge: "يجب ألا تتجاوز كل صورة 2 ميغابايت",
  errorLogoRequired: "يرجى اختيار الشعار",
  errorImageRequired: "يرجى اختيار الصورة",
  errorChoosePlace: "اختر مكاناً على الخريطة",
};

export type MessageKey = keyof typeof en;
const dictionaries = { en, ar };

const exactErrors: Record<string, MessageKey> = {
  "Invalid username or password": "errorInvalidLogin",
  "Sign in required": "errorSignInRequired",
  "Cafe not found": "errorCafeNotFound",
  "Order not found": "errorOrderNotFound",
  "Line not found": "errorLineNotFound",
  "Category not found": "errorCategoryNotFound",
  "Item not found": "errorItemNotFound",
  "You cannot do that": "errorForbidden",
  "This cafe is outside your account": "errorWrongCafe",
  "An order needs at least one item": "errorNeedItem",
  "Invalid order line": "errorBadLine",
  "Each line needs an item and a quantity of at least 1": "errorLineFields",
  "An item on this order is not on the menu": "errorItemOffMenu",
  "That item is not on this cafe's menu": "errorNotOnMenu",
  "A canceled order stays canceled": "errorCanceledStays",
  "Choose sent, received, getting ready, or done": "errorBadStatus",
  "Quantity must be a whole number of at least 1": "errorBadQuantity",
  "Change the item or the quantity": "errorChangeItemOrQty",
  "This order cannot be edited": "errorCannotEdit",
  "Move or delete this category's items first": "errorMoveItems",
  "Category not found in this cafe": "errorCategoryMissing",
  "Price must be zero or more": "errorPrice",
  "Suggestions must be items from this cafe": "errorSuggestions",
  "Each suggestion can appear once": "errorSuggestionOnce",
  "That username is already used": "errorUsernameTaken",
  "Account not found": "errorAccountNotFound",
  "You cannot remove your own account": "errorCannotRemoveSelf",
  "Role must be a cafe admin or a cashier": "errorRole",
  "Discount percent must be a whole number from 0 to 100": "errorPercent",
  "Table count must be a whole number starting at 1": "errorTableCount",
  "Expected text": "errorExpectedText",
  "Social links must be a list": "errorSocialList",
  "itemIds must be a list": "errorItemIds",
  "Request failed": "requestFailed",
  "Sign in failed": "signInFailed",
  "Could not place the order": "couldNotPlace",
  "Could not create the cafe": "couldNotCreate",
  "Failed to fetch": "errorFetch",
  "NetworkError when attempting to fetch resource.": "errorFetch",
  "Load failed": "errorFetch",
  "Invalid status": "errorInvalidStatus",
  "Invalid quantity": "errorInvalidQuantity",
  "Logo must be an image": "errorLogoImage",
  "Image must be an image": "errorCafeImageType",
  "Logo must be 2 MB or smaller": "errorLogoSize",
  "Image must be 2 MB or smaller": "errorImageSize",
  "File too large": "errorFileTooLarge",
  "Logo is required": "errorLogoRequired",
  "Image is required": "errorImageRequired",
  "Choose a place on the map": "errorChoosePlace",
  "No place found": "noPlaceFound",
  "Open and close times are both required": "errorWorkHoursBoth",
  "Choose at least one work day": "errorWorkDay",
  "Choose a social site": "errorChooseSocialSite",
};

const fieldNames: Record<string, { en: string; ar: string }> = {
  Name: { en: "Name", ar: "الاسم" },
  Phone: { en: "Phone", ar: "الهاتف" },
  Location: { en: "Location", ar: "الموقع" },
  Description: { en: "Description", ar: "الوصف" },
  Category: { en: "Category", ar: "التصنيف" },
  Item: { en: "Item", ar: "الصنف" },
  Price: { en: "Price", ar: "السعر" },
  Username: { en: "Username", ar: "اسم المستخدم" },
  Password: { en: "Password", ar: "كلمة المرور" },
  Logo: { en: "Logo", ar: "الشعار" },
  Image: { en: "Image", ar: "الصورة" },
  "Background color": { en: "Background color", ar: "لون الخلفية" },
  "Text color": { en: "Text color", ar: "لون النص" },
  "Accent color": { en: "Accent color", ar: "اللون المميز" },
};

type I18n = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
  errorText: (message: string) => string;
  statusLabel: (status: string) => string;
  roleLabel: (role: string) => string;
  formatWhen: (value: string | Date) => string;
  itemCount: (count: number) => string;
};

const I18nContext = createContext<I18n | null>(null);

function fill(text: string, vars?: Record<string, string | number>) {
  if (!vars) return text;
  return Object.entries(vars).reduce((current, [name, value]) => current.replaceAll(`{${name}}`, String(value)), text);
}

function applyLang(next: Lang) {
  document.documentElement.lang = next;
  document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "ar" || saved === "en") {
      setLang(saved);
      applyLang(saved);
      return;
    }
    applyLang("en");
  }, []);

  function setLangState(next: Lang) {
    setLang(next);
    localStorage.setItem(KEY, next);
    applyLang(next);
  }

  function t(key: MessageKey, vars?: Record<string, string | number>) {
    return fill(dictionaries[lang][key], vars);
  }

  function fieldName(label: string) {
    return fieldNames[label]?.[lang] ?? label;
  }

  function translateOne(text: string) {
    const exact = exactErrors[text];
    if (exact) return t(exact);
    const table = text.match(/^Table number must be from 1 to (\d+)$/);
    if (table) return t("errorTableRange", { n: table[1] });
    const socialLabel = text.match(/^Social link (\d+) label is required$/);
    if (socialLabel) return t("errorRequired", { label: `${lang === "ar" ? "اسم رابط التواصل" : "Social link"} ${socialLabel[1]}` });
    const socialUrl = text.match(/^Social link (\d+) url is required$/);
    if (socialUrl) return t("errorRequired", { label: `${lang === "ar" ? "رابط التواصل" : "Social link URL"} ${socialUrl[1]}` });
    const social = text.match(/^Social link (\d+) is invalid$/);
    if (social) return t("errorSocialLink", { n: social[1] });
    const required = text.match(/^(.+) is required$/);
    if (required) return t("errorRequired", { label: fieldName(required[1]) });
    const color = text.match(/^(.+) must be a color like #112233$/);
    if (color) return t("errorColor", { label: fieldName(color[1]) });
    return text;
  }

  function errorText(message: string) {
    const text = String(message ?? "").trim();
    if (!text) return "";
    if (lang === "en") return text;
    return text.split("\n").map((line) => translateOne(line.trim())).filter(Boolean).join("\n");
  }

  const statusKeys: Record<string, MessageKey> = {
    SENT: "statusSent",
    RECEIVED: "statusReceived",
    GETTING_READY: "statusPreparing",
    DONE: "statusDone",
    CANCELED: "statusCanceled",
  };
  const roleKeys: Record<string, MessageKey> = {
    SUPER_ADMIN: "roleSuperAdmin",
    CAFE_ADMIN: "roleCafeAdmin",
    CASHIER: "roleCashier",
  };

  const value: I18n = {
    lang,
    setLang: setLangState,
    t,
    errorText,
    statusLabel: (status) => (statusKeys[status] ? t(statusKeys[status]) : status),
    roleLabel: (role) => (roleKeys[role] ? t(roleKeys[role]) : role.replaceAll("_", " ").toLowerCase()),
    formatWhen: (value) => new Date(value).toLocaleString(lang === "ar" ? "ar" : "en"),
    itemCount: (count) => (count === 1 ? t("itemSelected") : t("itemsSelected", { n: count })),
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used within LanguageProvider");
  return value;
}

export function LanguageSwitch() {
  const { lang, setLang } = useI18n();
  const next = lang === "ar" ? "en" : "ar";
  return (
    <button type="button" className="btn-secondary lang-switch" onClick={() => setLang(next)}>
      <span>{lang === "ar" ? "English" : "العربية"}</span>
      {lang === "ar" ? <EnglishIcon /> : <ArabicIcon />}
    </button>
  );
}
