/* Mirage Lens: interface languages (English / Arabic).
   The page is written in English. In Arabic mode every interface text node,
   placeholder and tooltip whose English text is listed below is swapped for
   Arabic, and the layout flips right-to-left. Results and chat messages
   (anything inside [data-noi18n]) are never touched.
   To add a language: copy the AR block, translate the values, register it in LANGS. */
(() => {
  "use strict";
  const AR = {
    // header & general
    "by": "بواسطة",
    "Free for the community": "مجاني للجميع",
    "Private · runs on your device": "خاص · يعمل على جهازك",
    "Starting…": "جارٍ التشغيل…",
    "Model status": "حالة النموذج",
    "How to use": "طريقة الاستخدام",
    "Model ready": "النموذج جاهز",
    "Preparing the vision model…": "جارٍ تجهيز نموذج الرؤية…",
    "Downloading / loading Mirage (first run downloads about 25 MB)…": "جارٍ تنزيل وتحميل Mirage (أول مرة يتم تنزيل نحو 25 ميجابايت)…",
    "App stopped. Start it again with start.bat": "توقف التطبيق. شغّله مجددًا من start.bat",
    "See and understand any photo, camera or screen. Free, private, on your own device.": "شاهد وافهم أي صورة أو كاميرا أو شاشة. مجاني وخاص وعلى جهازك.",

    // step 1
    "What should it look at?": "إلى ماذا ينظر؟",
    "Photo": "صورة", "Upload or paste": "ارفع أو الصق",
    "Camera": "الكاميرا", "Laptop or webcam": "كاميرا اللابتوب أو الويب",
    "Screen": "الشاشة", "A window or tab": "نافذة أو تبويب",
    "Video": "فيديو", "A recorded file": "ملف مسجّل",
    "Camera {n}": "كاميرا {n}",

    // step 2
    "What should it do?": "ماذا يفعل؟",
    "✨ Describe everything": "✨ صِف كل شيء", "Scene, objects, text and its reasoning": "المشهد والأشياء والنصوص وسبب استنتاجه",
    "🔲 Find objects": "🔲 حدّد الأشياء", "Boxes and outlines around things": "مربعات وحدود حول الأشياء",
    "🔤 Read text": "🔤 اقرأ النص", "Signs, labels, screens (Latin letters)": "لافتات وملصقات وشاشات (حروف لاتينية)",
    "🔍 Look for something": "🔍 ابحث عن شيء", "Tell it what to look for": "قل له عمّا يبحث",
    "💬 Ask questions": "💬 اسأل أسئلة", "Yes / no, pick one, how many": "نعم/لا، اختر إجابة، كم العدد",
    "What to look for (separate with commas)": "عمّ تبحث؟ (بالإنجليزية، وافصل بفاصلة)",
    "e.g. phone, cup, person": "مثال: phone, cup, person",
    "Start from a template": "ابدأ من قالب جاهز",
    "+ Add a question": "+ أضف سؤالًا",
    "Write questions in English: the vision model understands English (and 6 European languages). You can ask in Arabic in AI Chat.": "اكتب الأسئلة بالإنجليزية: نموذج الرؤية يفهم الإنجليزية (و6 لغات أوروبية). يمكنك السؤال بالعربية في المساعد.",
    "Quick check": "فحص سريع", "Place & time": "المكان والوقت", "Safety check": "فحص السلامة",
    "Shop shelf": "رف المتجر", "Document type": "نوع المستند", "Pets": "حيوانات أليفة", "Start empty": "ابدأ فارغًا",
    "Type your question…": "اكتب سؤالك بالإنجليزية…",
    "Yes / No": "نعم / لا", "Pick one answer": "اختر إجابة واحدة", "How many (a number)": "كم العدد (رقم)", "Short text (experimental)": "نص قصير (تجريبي)",
    "Possible answers, e.g. red, blue, green": "الإجابات المحتملة بالإنجليزية، مثل red, blue, green",
    "From": "من", "To": "إلى", "Remove": "حذف",
    "Short text answers are often wrong with this small model.": "إجابات النص القصير غالبًا خاطئة مع هذا النموذج الصغير.",

    // step 3
    "More settings": "إعدادات إضافية", "(optional)": "(اختياري)",
    "Description language": "لغة الوصف",
    "How sure it must be:": "درجة الثقة المطلوبة:",
    "Show more (less sure)": "أظهر أكثر (ثقة أقل)", "Balanced": "متوازن", "Only fairly sure": "الواثق إلى حدٍّ ما", "Only very sure": "الواثق جدًا فقط",
    "Live: check every": "المباشر: افحص كل",
    "As fast as possible": "بأسرع ما يمكن", "1 second": "ثانية واحدة", "2 seconds": "ثانيتين", "5 seconds": "5 ثوانٍ", "10 seconds": "10 ثوانٍ", "30 seconds": "30 ثانية",
    "Video scan: one look every": "فحص الفيديو: نظرة كل",
    "Alert me when it sees (optional)": "نبّهني عندما يرى (اختياري، بالإنجليزية)",
    "e.g. person, dog": "مثال: person, dog",
    "Boxes": "المربعات", "Outlines": "الحدود", "Text": "النص", "Read results aloud": "اقرأ النتائج بصوت عالٍ",

    // stage & controls
    "Pick a source on the left,": "اختر مصدرًا من القائمة،",
    "drop a photo or video here": "اسحب صورة أو فيديو إلى هنا",
    ", or paste an image with": "، أو الصق صورة بـ",
    "📷 Start camera": "📷 شغّل الكاميرا", "🖼️ Choose a photo": "🖼️ اختر صورة", "Try an example": "جرّب مثالًا",
    "LIVE": "مباشر", "Close": "إغلاق", "Looking…": "جارٍ الفحص…", "Drop to open": "أفلِت للفتح",
    "✨ Analyze": "✨ حلّل", "▶ Start live": "▶ ابدأ المباشر", "■ Stop live": "■ أوقف المباشر",
    "🎞️ Scan whole video": "🎞️ افحص الفيديو كله", "■ Stop scan": "■ أوقف الفحص",
    "⬇ Save picture": "⬇ احفظ الصورة", "Save picture with results": "احفظ الصورة مع النتائج",
    "Took {s} s · {t}": "استغرق {s} ث · {t}",

    // results
    "Summary": "الملخص", "Answers": "الإجابات", "✦ AI Chat": "✦ المساعد", "Timeline": "السجل", "Data": "البيانات",
    "Results will appear here.": "ستظهر النتائج هنا.",
    "🔊 Read aloud": "🔊 اقرأ بصوت", "Read aloud": "اقرأ بصوت",
    "✦ Ask AI about this": "✦ اسأل المساعد عن هذا", "Chat with an AI about this result": "تحدّث مع الذكاء الاصطناعي عن هذه النتيجة",
    "Scene": "المشهد", "Objects": "الأشياء", "Text found": "النص الموجود", "Relations & events": "العلاقات والأحداث",
    "Why it thinks so": "لماذا يعتقد ذلك", "This is the model's own reasoning. It can be wrong.": "هذا استنتاج النموذج نفسه، وقد يكون خاطئًا.",
    "(area, no box)": "(منطقة، بلا مربع)",
    "Choose": "اختر", "in step 2, then press Analyze.": "في الخطوة 2، ثم اضغط حلّل.",
    "I can see {x}.": "أرى: {x}.", "Text: {x}.": "النص: {x}.", "Scene: {x}.": "المشهد: {x}.",
    "Found: {x}.": "تم العثور على: {x}.", "Not found: {x}.": "لم يُعثر على: {x}.",
    "I couldn't find what you asked for.": "لم أجد ما طلبته.",
    "I couldn't find anything clear. Try a sharper image or lower “How sure it must be”.": "لم أجد شيئًا واضحًا. جرّب صورة أوضح أو قلّل «درجة الثقة المطلوبة».",
    "yes": "نعم", "no": "لا",
    "Not sure": "غير متأكد", "not sure": "غير متأكد", "best guess": "أفضل تخمين",
    "Confidence {p}. Short text answers are experimental.": "الثقة {p}. إجابات النص القصير تجريبية.",
    "Export CSV": "تصدير CSV", "Export JSON": "تصدير JSON", "Clear": "مسح",
    "Live checks and video scans are listed here. Click one to see it again.": "تظهر هنا الفحوص المباشرة وفحوص الفيديو. اضغط على أي منها لعرضه مجددًا.",
    "Copy": "نسخ", "Download": "تنزيل", "Copied": "تم النسخ",
    "Nothing in the timeline yet.": "لا يوجد شيء في السجل بعد.",
    "🔔 Seen: {w}": "🔔 تم رصد: {w}",

    // toasts
    "Camera permission was blocked. Allow it in the browser's address bar.": "تم منع إذن الكاميرا. اسمح به من شريط العنوان في المتصفح.",
    "Could not open the camera: {m}": "تعذّر فتح الكاميرا: {m}",
    "This browser can't share the screen. Try Chrome or Edge.": "هذا المتصفح لا يدعم مشاركة الشاشة. جرّب Chrome أو Edge.",
    "Screen sharing was cancelled.": "تم إلغاء مشاركة الشاشة.",
    "Please drop a photo or a video.": "من فضلك اسحب صورة أو فيديو.",
    "Add at least one question.": "أضف سؤالًا واحدًا على الأقل.",
    "The model is still loading. One moment…": "النموذج ما زال يُحمَّل. لحظة…",
    "First pick a photo, camera, screen or video.": "اختر أولًا صورة أو كاميرا أو شاشة أو فيديو.",
    "Type what to look for, e.g. phone, cup": "اكتب ما تبحث عنه بالإنجليزية، مثل phone, cup",
    "No picture yet. Wait a second and try again.": "لا توجد صورة بعد. انتظر ثانية وحاول مجددًا.",
    "This video can't be scanned (unknown length).": "لا يمكن فحص هذا الفيديو (مدته غير معروفة).",
    "Scan finished. Click any moment in the Timeline to jump there.": "انتهى الفحص. اضغط على أي لحظة في السجل للانتقال إليها.",
    "Reading aloud isn't supported in this browser.": "القراءة بصوت غير مدعومة في هذا المتصفح.",

    // AI chat
    "Change the AI model": "غيّر نموذج الذكاء الاصطناعي", "New chat": "محادثة جديدة", "Start a new chat": "ابدأ محادثة جديدة", "AI settings": "إعدادات المساعد",
    "✦ Optional: chat with an AI about what it saw": "✦ اختياري: تحدّث مع ذكاء اصطناعي عمّا رآه",
    "Ask follow-up questions, get explanations, captions or translations, in any language including Arabic.": "اسأل أسئلة متابعة واحصل على شروحات أو تعليقات للسوشيال ميديا أو ترجمات، بأي لغة ومنها العربية.",
    "Create a free key at": "أنشئ مفتاحًا مجانيًا من", "(free account).": "(حساب مجاني).",
    "Paste it here and press Save:": "الصقه هنا واضغط حفظ:", "Save": "حفظ",
    "Your key is saved only on this computer. Free models cost nothing (they have daily limits).": "يُحفظ مفتاحك على هذا الجهاز فقط. النماذج المجانية بلا تكلفة (لها حد يومي).",
    "Use another provider (Ollama, LM Studio…)": "استخدم مزوّدًا آخر (Ollama أو LM Studio…)",
    "Use the results": "استخدم النتائج", "Send Mirage's text results to the AI": "أرسل نتائج Mirage النصية إلى المساعد",
    "Send the picture too": "أرسل الصورة أيضًا", "Send the picture so the AI can look at it": "أرسل الصورة ليراها المساعد",
    "Picture (this model can't see; pick one with 👁)": "الصورة (هذا النموذج لا يرى الصور؛ اختر نموذجًا عليه 👁)",
    "Timeline (": "السجل (", "(none yet)": "(لا يوجد بعد)",
    "Ask anything about what it saw… (any language)": "اسأل أي شيء عمّا رآه… (بأي لغة)",
    "Send": "إرسال", "Stop": "إيقاف",
    "🔒 Mirage runs on your device. AI Chat sends your question and the results (and the picture, if ticked) to": "🔒 يعمل Mirage على جهازك. يرسل المساعد سؤالك والنتائج (والصورة إن اخترتها) إلى",
    "Ask anything about what Mirage saw.": "اسأل أي شيء عمّا رآه Mirage.",
    "The AI gets the results, and the picture too if you tick it.": "يحصل المساعد على النتائج، والصورة أيضًا إن اخترت ذلك.",
    "results": "النتائج", "picture": "الصورة", "timeline ({n})": "السجل ({n})",
    "Explain what it found in simple words": "اشرح ما وجده بكلمات بسيطة",
    "Is anything unsafe or unusual here?": "هل يوجد شيء خطر أو غير معتاد هنا؟",
    "Write a short social media caption for this": "اكتب تعليقًا قصيرًا للسوشيال ميديا عن هذا",
    "Translate the text it found into Arabic": "ترجم النص الذي وجده إلى العربية",
    "Explain these answers. How sure is it?": "اشرح هذه الإجابات. ما مدى تأكده؟",
    "Summarize what happened over time": "لخّص ما حدث مع الوقت",
    "What can you help me with?": "بماذا يمكنك مساعدتي؟",
    "Add your free OpenRouter key first (it takes a minute).": "أضف مفتاح OpenRouter المجاني أولًا (يستغرق دقيقة).",
    "via {m}": "عبر {m}", "stopped": "تم الإيقاف",
    "The AI sent an empty answer. Try again or pick another model.": "أرسل المساعد إجابة فارغة. حاول مجددًا أو اختر نموذجًا آخر.",
    "Model: {m}": "النموذج: {m}",
    "Type the address, e.g. http://localhost:11434/v1": "اكتب العنوان، مثل http://localhost:11434/v1",
    "Provider saved": "تم حفظ المزوّد", "Paste your key first.": "الصق مفتاحك أولًا.",
    "✓ Key works. You can chat now.": "✓ المفتاح يعمل. يمكنك الدردشة الآن.", "✓ Works": "✓ يعمل", "(free tier)": "(الباقة المجانية)",
    "Delete the saved API key from this computer?": "حذف مفتاح API المحفوظ من هذا الجهاز؟", "Key removed": "تم حذف المفتاح",
    "FREE": "مجاني", "PAID": "مدفوع", "PICTURES": "صور", "context": "سياق",
    "Loading models…": "جارٍ تحميل النماذج…", "No models match.": "لا توجد نماذج مطابقة.",
    "· {n} shown": "· {n} معروض", "· saved ({k})": "· محفوظ ({k})", "· none saved": "· لا يوجد مفتاح محفوظ",

    // AI settings dialog
    "✦ AI settings": "✦ إعدادات المساعد", "Provider": "المزوّد",
    ": many free models, one key (recommended)": ": نماذج مجانية كثيرة بمفتاح واحد (موصى به)",
    "Another provider": "مزوّد آخر",
    ": any OpenAI-compatible address, e.g. Ollama or LM Studio on this computer": ": أي عنوان متوافق مع OpenAI، مثل Ollama أو LM Studio على هذا الجهاز",
    "API key": "مفتاح API", "Paste a new key (optional for local providers)": "الصق مفتاحًا جديدًا (اختياري للمزوّدين المحليين)",
    "Test": "اختبار", "Delete the saved key": "احذف المفتاح المحفوظ",
    "Get a free key at": "احصل على مفتاح مجاني من", ". It's saved only on this computer.": ". يُحفظ على هذا الجهاز فقط.",
    "Model": "النموذج", "Search models…": "ابحث عن نموذج…", "Free only": "المجانية فقط", "Can see pictures 👁": "يرى الصور 👁",
    "Reload list": "حدّث القائمة", "…or type a model id, e.g. google/gemma-4-31b-it:free": "…أو اكتب معرّف نموذج، مثل google/gemma-4-31b-it:free",
    "Use": "استخدم", "Answer language": "لغة الإجابة", "Same language as my question": "نفس لغة سؤالي",

    // footer & help
    "· Made by": "· من صنع",
    "Powered by the open": "مدعوم بنموذج",
    "model (Apache-2.0). Independent community project, not affiliated with Cactus Compute.": "المفتوح (Apache-2.0). مشروع مجتمعي مستقل وغير تابع لشركة Cactus Compute.",
    "Pick what to look at:": "اختر ما ينظر إليه:", "a photo, your camera, your screen, or a video file.": "صورة أو الكاميرا أو الشاشة أو ملف فيديو.",
    "Pick what to do:": "اختر ما يفعله:",
    "describe everything, find objects, read text, look for something specific, or ask your own questions.": "وصف كل شيء، تحديد الأشياء، قراءة النص، البحث عن شيء محدد، أو طرح أسئلتك.",
    "Press ✨ Analyze.": "اضغط ✨ حلّل.", "For camera, screen and video you can also press": "مع الكاميرا والشاشة والفيديو يمكنك أيضًا الضغط على",
    "to keep checking, or": "للفحص المستمر، أو", "to go through a recording.": "لفحص تسجيل كامل.",
    "Good to know": "معلومات مفيدة",
    "🔒 Mirage runs on this computer. Nothing is uploaded, unless you use the optional AI Chat.": "🔒 يعمل Mirage على هذا الجهاز ولا يُرفع أي شيء، إلا إذا استخدمت المساعد الاختياري.",
    "⏱️ Each look takes about 1–3 seconds on a laptop.": "⏱️ كل فحص يستغرق نحو 1–3 ثوانٍ على اللابتوب.",
    "🔤 It reads Latin letters only (English, French, Spanish…), not Arabic yet.": "🔤 يقرأ الحروف اللاتينية فقط (الإنجليزية والفرنسية…)، وليس العربية بعد. لكن المساعد يجيبك بالعربية.",
    "🤔 It's a small model, so double-check anything important.": "🤔 نموذج صغير، فتأكّد من أي شيء مهم.",
    "⌨️ Shortcut: press": "⌨️ اختصار: اضغط", "to analyze.": "للتحليل.", "Got it": "فهمت",
  };

  const LANGS = { en: null, ar: AR };
  const RTL = new Set(["ar"]);
  const urlLang = new URLSearchParams(location.search).get("lang");
  let lang = urlLang || localStorage.getItem("ml-lang") || ((navigator.language || "").startsWith("ar") ? "ar" : "en");
  if (!(lang in LANGS)) lang = "en";

  const norm = (s) => s.replace(/\s+/g, " ").trim();
  const dict = () => LANGS[lang];
  const ATTRS = ["placeholder", "title", "aria-label"];
  const textNodes = new Map(); // node -> original English text

  function t(s, vars) {
    let out = (dict() && dict()[s]) || s;
    if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
    return out;
  }
  const skip = (el) => !el || el.closest("[data-noi18n], script, style, pre, textarea");

  function doText(n) {
    if (skip(n.parentElement)) return;
    if (!textNodes.has(n)) {
      const k = norm(n.nodeValue);
      if (!k || !(k in AR)) return;
      textNodes.set(n, n.nodeValue);
    }
    const o = textNodes.get(n), k = norm(o), d = dict();
    const lead = o.match(/^\s*/)[0], trail = o.match(/\s*$/)[0];
    n.nodeValue = d && d[k] ? lead + d[k] + trail : o;
  }
  function doEl(el) {
    if (skip(el)) return;
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const key = "i18n" + a.replace(/-./g, (m) => m[1].toUpperCase()).replace(/^./, (m) => m.toUpperCase());
      if (!(key in el.dataset)) {
        const v = norm(el.getAttribute(a));
        if (!(v in AR)) continue;
        el.dataset[key] = v;
      }
      el.setAttribute(a, t(el.dataset[key]));
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    doEl(root);
    const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = it.nextNode())) n.nodeType === 3 ? doText(n) : doEl(n);
  }
  function apply() {
    const html = document.documentElement;
    html.lang = lang; html.dir = RTL.has(lang) ? "rtl" : "ltr";
    for (const n of [...textNodes.keys()]) if (!n.isConnected) textNodes.delete(n);
    walk(document.body);
    const btn = document.getElementById("langBtn");
    if (btn) btn.textContent = lang === "ar" ? "English" : "العربية";
  }
  function set(l) {
    if (!(l in LANGS) || l === lang) return;
    lang = l; localStorage.setItem("ml-lang", l); apply();
    window.dispatchEvent(new CustomEvent("langchange", { detail: l }));
  }

  // translate whatever the app adds later (toasts, buttons, lists…)
  new MutationObserver((muts) => {
    if (!dict()) return;
    for (const m of muts) m.addedNodes.forEach(walk);
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.I18N = { t, set, apply, get lang() { return lang; } };
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.getElementById("langBtn")?.addEventListener("click", () => set(lang === "ar" ? "en" : "ar"));
  });
})();
