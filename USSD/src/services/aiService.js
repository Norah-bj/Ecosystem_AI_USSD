// src/services/aiService.js
import axios from "axios";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const AI_BASE_URL = process.env.MOTHERLINK_API_URL || "http://localhost:5050";

/**
 * Get AI assistance for MotherLink by calling the Python MotherLink QA service.
 * @param {string} topic - Type of request (pregnancy, counselling, etc.)
 * @param {string|null} customRequest - Optional free text question
 * @param {string} locale - Language preference (default: rw)
 * @returns {Promise<{success: boolean, guidance: string|null, error?: string}>}
 */
export const getMotherlinkGuidance = async (
  topic,
  customRequest = null,
  locale = "rw"
) => {
  try {
    const prompt = customRequest
      ? buildCustomPrompt(customRequest, locale)
      : buildTopicPrompt(topic, locale);

    const { data } = await axios.post(`${AI_BASE_URL}/ask`, {
      question: prompt,
      locale,
    });

    return {
      success: true,
      guidance: formatForUSSD(data?.answer || ""),
    };
  } catch (error) {
    console.error("MotherLink QA Error:", error?.response?.data || error.message);
    return {
      success: false,
      error: error.message,
      guidance: getDefaultGuidance(topic, locale),
    };
  }
};

/**
 * Build prompt for common MotherLink topics
 */
const buildTopicPrompt = (topic, locale) => {
  const langInstruction = getLanguageInstruction(locale);

  const prompts = {
    pregnancy: `${langInstruction} Umuntu utwite arakeneye inama zihuse ku bijyanye n'ubuzima bwe n'ubw'umwana. Tangira inama ngufi kandi z'umwihariko ku bijyanye n'ubuzima bw'ababyeyi batwite.`,
    postpartum: `${langInstruction} Umubyeyi amaze kubyara arashaka inama ku buryo yakwita ku mwana n'ubuzima bwe. Tanga inama z'ingenzi kandi ngufi.`,
    counselling: `${langInstruction} Umuntu arumva afite ikibazo cy'agahinda cyangwa ihungabana. Tangira amagambo yihuse yo kumuhumuriza n'aho yahera kugira ngo abone ubufasha.`,
    distress: `${langInstruction} Umuntu ari mu bibazo bikomeye byihutirwa (nk'iterabwoba, ihohoterwa, cyangwa ikibazo cy'ubuzima). Tanga inama y'ibanze mu buryo bugufi kandi bworoheje.`,
    health: `${langInstruction} Umuntu arashaka kumenya uburyo bwo kubaho neza no kurinda ubuzima bwe. Tanga inama zoroheje ku buzima rusange.`,
    other: `${langInstruction} Tanga inama z'ibanze kandi ngufi ku bijyanye n'ubuzima n'umutekano.`,
  };

  return prompts[topic] || prompts.other;
};

/**
 * Build custom prompt for user question
 */
const buildCustomPrompt = (customRequest, locale) => {
  const langInstruction = getLanguageInstruction(locale);
  return `${langInstruction} Umuntu wo mu Rwanda yabajije ikibazo gikurikira: "${customRequest}". Tanga igisubizo ngufi, cyumvikana, gifasha kandi cyuje ubuntu.`;
};

/**
 * Language control for AI
 */
const getLanguageInstruction = (locale) => {
  const instructions = {
    rw: "Subiza mu Kinyarwanda, ukoreshe amagambo asanzwe yoroheje kumvwa n'abantu bose.",
    en: "Respond in English, clearly and simply.",
  };
  return instructions[locale] || instructions.rw;
};

/**
 * Format response for USSD
 */
const formatForUSSD = (text = "") => {
  let formatted = text.replace(/[*_#]/g, "");
  formatted = formatted.replace(/\s+/g, " ").trim();

  if (formatted.length > 480) {
    formatted = formatted.substring(0, 477) + "...";
  }

  return formatted;
};

/**
 * Default fallback messages
 */
const getDefaultGuidance = (topic, locale) => {
  const defaultGuidance = {
    rw: {
      pregnancy:
        "Gerageza kuruhuka, unywe amazi menshi kandi ugane kwa muganga buri gihe. Hamagara 114 cyangwa 112 niba ubabara cyane.",
      postpartum:
        "Wite ku isuku yawe n'iy'umwana. Niba wumva utameze neza, saba ubufasha kwa muganga cyangwa umujyanama.",
      counselling:
        "Uri umuntu ukomeye. Vugana n'inshuti, umuryango, cyangwa hamagara 112 niba ukeneye ubufasha bwihuse.",
      distress:
        "Tegereza gahoro. Hamagara 112 cyangwa 3512 niba ukeneye ubutabazi bwihuse. Nturi wenyine.",
      health:
        "Kurya neza, gukora siporo yoroshye no gusinzira bihagije birinda uburwayi.",
      other:
        "Ibibazo byose bifite ibisubizo. Shaka ubufasha igihe wumva bibaye ngombwa.",
    },
    en: {
      pregnancy:
        "Rest well, drink plenty of water, and visit your clinic regularly. Call 114 or 112 if you feel pain.",
      postpartum:
        "Keep yourself and your baby clean. Talk to a health worker if you feel unwell or sad.",
      counselling:
        "You are not alone. Speak with someone you trust or call 112 for immediate help.",
      distress:
        "Stay calm and call 112 or 3512 for urgent assistance. Help is on the way.",
      health:
        "Eat balanced meals, stay active, and get enough sleep to protect your health.",
      other:
        "Stay hopeful and reach out for help whenever you need it.",
    },
  };

  const guidance = defaultGuidance[locale] || defaultGuidance.rw;
  return guidance[topic] || guidance.other;
};

/**
 * Emergency-specific AI response (for USSD quick guidance)
 */
export const getEmergencyGuidance = async (prompt, locale = "rw") => {
  try {
    const { data } = await axios.post(`${AI_BASE_URL}/ask`, {
      question: prompt,
      locale,
    });

    return formatForUSSD(data?.answer || "");
  } catch (error) {
    console.error("Emergency AI Error:", error?.response?.data || error.message);
    return locale === "rw"
      ? "Ntitwashoboye kugufasha ubu. Hamagara 112."
      : "We could not process your request. Please call 112.";
  }
};

const getDefaultHealthTips = (category, locale) => {
  const tips = {
    rw: {
      diet:
        "Iryoha amazi menshi, urye imboga, imbuto, ibinyampeke n'ibiribwa bifite poroteyine. Irinde isukari nyinshi n'ibiribwa byihuse.",
      mental:
        "Fata umwanya wo kuruhuka, ganiriza uwo wizeye, kandi niba agahinda karetse igihe kirekire, saba ubufasha kwa muganga.",
      child:
        "Konsa kenshi, wite ku isuku, ukurikirane ubushyuhe kandi ujye kwa muganga niba umwana atarya cyangwa afite umuriro.",
      consultations:
        "Witabire gahunda za muganga, utegure ikarita y'ubuvuzi, nimero za telefoni n'amafaranga y'urugendo mbere yo kugenda.",
      other:
        "Kurya neza, kuruhuka bihagije no gushaka ubufasha igihe bibaye ngombwa ni ingenzi ku mubyeyi n'umwana.",
    },
    en: {
      diet:
        "Drink plenty of water and eat vegetables, fruits, whole grains and proteins. Limit sugar and fast foods.",
      mental:
        "Rest, talk to someone you trust, and seek help from a health worker if sadness or stress lasts many days.",
      child:
        "Breastfeed often, keep the baby clean, watch for fever, and go to a clinic if the baby will not feed or seems very sick.",
      consultations:
        "Attend clinic visits on time and prepare your health card, contact numbers and transport before you go.",
      other:
        "Healthy eating, enough rest and asking for help when you need it protect your health and your baby's.",
    },
  };

  const byLang = tips[locale] || tips.rw;
  return byLang[category] || byLang.other;
};

export const getHealthTips = async (category, locale = "rw") => {
  try {
    const normalizedLocale = (locale || "rw").toLowerCase();
    const isRw = normalizedLocale.startsWith("rw");

    const questionsRw = {
      diet:
        "Tanga inama ngufi (amagambo 100-150) ku mafunguro y'ingenzi ku mubyeyi utwite/wabyaye n'umwana, ujya ku mibare (1-3) kuri buri funguro. Koresha amagambo yoroshye.",
      mental: 
        "Tanga inama ngufi (amagambo 100-150) zo kwita ku buzima bwo mu mutwe, ujya ku mibare (1-3). Gambura uburyo bworoshye bwo kwirinda agahinda, umutima uhagaze, n'ibindi bintu bishobora kudutera ishavu. Koresha amagambo yoroshye kandi ugaragaze umutekano.",
      child: 
        "Tanga inama ngufi (amagambo 100-150) zo kwita neza ku mwana, ujya ku mibare (1-3). Gambura ibimenyetso bikomeye bituma umwana ajyanwa kwa muganga vuba, n'uburyo bworoshye bwo kumurinda indwara. Koresha amagambo yoroshye kandi yumvikana neza.",
      consultations: 
        "Tanga inama ngufi (amagambo 100-150) ku mpera z'ingendo kwa muganga, ujya ku mibare (1-3). Gambura iby'ingenzi kwitegura mbere yo kujya kwa muganga n'ibyo agomba kuzana. Koresha amagambo yoroshye kandi yumvikana neza."
    };

    const questionsEn = {
      diet:
        "Provide brief advice (100-150 words) on essential foods for a pregnant/postpartum mother and baby, in numbered points (1-3). Include portion sizes and meal timing. Use simple language.",
      mental:
        "Share brief tips (100-150 words) for mental health, in numbered points (1-3). Explain simple ways to manage stress, anxiety, and maintain emotional well-being. Use clear, reassuring language.",
      child:
        "Give short tips (100-150 words) for baby care, in numbered points (1-3). List danger signs that require immediate medical attention and simple ways to keep the baby healthy. Use simple, clear language.",
      consultations:
        "Provide brief advice (100-150 words) about clinic visits, in numbered points (1-3). Explain what to prepare before going to the doctor and what to expect. Include what documents to bring. Use simple, clear language."
    };

    const questions = isRw ? questionsRw : questionsEn;
    const question = questions[category] || questionsRw.diet;

    const { data } = await axios.post(`${AI_BASE_URL}/ask`, {
      question,
      locale,
    });

    return {
      success: true,
      tips: formatForUSSD(data?.answer || ""),
    };
  } catch (error) {
    console.error("Health Tips AI Error:", error?.response?.data || error.message);
    return {
      success: false,
      tips: getDefaultHealthTips(category, locale),
      error: error.message,
    };
  }
};
