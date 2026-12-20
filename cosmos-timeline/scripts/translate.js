import { TRANSLATE_EMAIL } from "./config.js";

const hash = (s) => {
  let h = 5381;
  for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36);
};


const cut = (text, max) => {
  if (text.length <= max) return text;
  const part = text.slice(0, max);
  const i = Math.max(part.lastIndexOf(". "), part.lastIndexOf("! "), part.lastIndexOf("? "));
  return i > max / 3 ? part.slice(0, i + 1) : part.slice(0, part.lastIndexOf(" ")) + "…";
};

const decode = (s) => {
  const t = document.createElement("textarea");
  t.innerHTML = s;
  return t.value;
};

export async function translateVi(text, max = 400) {
  const clean = String(text || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const piece = cut(clean, max);
  const key = `tr-${hash(piece)}`;
  const cached = localStorage.getItem(key);
  if (cached) return cached;
  try {
    const email = TRANSLATE_EMAIL ? `&de=${encodeURIComponent(TRANSLATE_EMAIL)}` : "";
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(piece)}&langpair=en|vi${email}`);
    const data = await res.json();
    const out = decode(data?.responseData?.translatedText || "");
    if (Number(data.responseStatus) !== 200 || !out || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out)) return "";
    localStorage.setItem(key, out);
    return out;
  } catch (error) {
    console.error("Lỗi dịch:", error);
    return "";
  }
}
