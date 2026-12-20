import { milestones } from "./milestones.js";

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Ảnh tạm (SVG) hiển thị khi chưa có ảnh thật.
export const placeholder = (m) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="100%" height="100%" fill="#1a2238"/><text x="50%" y="45%" fill="#4f8cff" font-size="40" font-family="Arial" text-anchor="middle">${m.year}</text><text x="50%" y="58%" fill="#fff" font-size="14" font-family="Arial" text-anchor="middle">${esc(m.name)}</text></svg>`
  );

// Gọi API trả về JSON, lỗi thì trả về null.
const getJSON = async (url) => {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch (error) {
    console.error("Lỗi gọi API:", error);
    return null;
  }
};

const toDate = (d) => {
  const t = new Date(d);
  return isNaN(t) ? "" : t.toLocaleDateString("vi-VN");
};

// Wikipedia tiếng Việt: tìm tên bài tiếng Việt qua liên kết ngôn ngữ rồi lấy tóm tắt. Không có bài thì trả về null.
export async function fetchWiki(m) {
  const link = await getJSON(
    `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(m.wikiTitle)}&prop=langlinks&lllang=vi&redirects=1&formatversion=2&format=json&origin=*`
  );
  const viTitle = link?.query?.pages?.[0]?.langlinks?.[0]?.title;
  return viTitle ? getJSON(`https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(viTitle)}`) : null;
}

// Ảnh: NASA Images (kèm tiêu đề, mô tả, ngày). Không có thì lấy ảnh Wikipedia. Lưu vào localStorage.
export async function getImages(m) {
  const key = `space-media-${m.id}`;
  const cached = JSON.parse(localStorage.getItem(key) || "[]");
  if (cached.length) return cached;

  const data = await getJSON(`https://images-api.nasa.gov/search?q=${encodeURIComponent(m.nasaQuery)}&media_type=image`);
  let items = (data?.collection?.items || [])
    .filter((i) => i.links?.[0] && i.data?.[0])
    .slice(0, 12)
    .map((i) => ({
      url: i.links[0].href,
      title: i.data[0].title || "",
      desc: i.data[0].description || "",
      date: toDate(i.data[0].date_created),
      source: "NASA",
    }));
  if (!items.length) {
    const wiki = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(m.wikiTitle)}`);
    const img = wiki?.thumbnail?.source || wiki?.originalimage?.source;
    if (img) items = [{ url: img, title: "", desc: "", date: "", source: "Wikipedia" }];
  }
  if (items.length) localStorage.setItem(key, JSON.stringify(items));
  return items;
}

// Video: NASA Images (tối đa 4 video, chỉ lấy thông tin, link mp4 lấy khi bấm xem).
export async function getVideos(m) {
  const key = `space-video-${m.id}`;
  const cached = JSON.parse(localStorage.getItem(key) || "null");
  if (cached) return cached;

  const data = await getJSON(`https://images-api.nasa.gov/search?q=${encodeURIComponent(m.nasaQuery)}&media_type=video`);
  if (!data) return [];
  const items = (data.collection?.items || [])
    .filter((i) => i.href && i.data?.[0])
    .slice(0, 4)
    .map((i) => ({
      thumb: i.links?.[0]?.href || "",
      manifest: i.href,
      nasaId: i.data[0].nasa_id,
      title: i.data[0].title || "",
      desc: i.data[0].description || "",
      date: toDate(i.data[0].date_created),
      source: "NASA",
    }));
  localStorage.setItem(key, JSON.stringify(items));
  return items;
}

// Lấy link file mp4 của một video (ưu tiên bản medium để tải nhanh).
export async function resolveVideoUrl(video) {
  const files = await getJSON(video.manifest);
  if (!Array.isArray(files)) return "";
  const mp4 = files.filter((f) => /\.mp4$/i.test(f));
  const pick =
    ["~medium.mp4", "~small.mp4", "~mobile.mp4", "~large.mp4"].map((s) => mp4.find((f) => f.endsWith(s))).find(Boolean) || mp4[0];
  return pick ? pick.replace(/^http:/, "https:") : "";
}

export const cardHTML = (m, slide = false) => /*html*/ `
  <a href="./info.html?id=${m.id}" ${slide ? 'class="swiper-slide" style="width: 200px !important"' : ""}>
    <div class="movie-card">
      <img data-id="${m.id}" class="fade-in" onload="this.style.opacity = '1'" src="${placeholder(m)}" alt="${esc(m.name)}" />
      <p class="multiline-ellipsis-2">${esc(m.name)}</p>
      <span class="card-meta">${m.year} · ${esc(m.country)}</span>
    </div>
  </a>`;

export const gridHTML = (title, list, emptyText) =>
  list.length
    ? `<h1>${title}</h1><div>${list.map((m) => cardHTML(m)).join("")}</div>`
    : `<h1 style="font-size: 24px">${emptyText}</h1>`;

// Thay ảnh tạm trong các card bằng ảnh thật.
export function loadCardImages(root = document) {
  root.querySelectorAll("img[data-id]").forEach(async (img) => {
    const m = milestones.find((x) => x.id === Number(img.dataset.id));
    const items = await getImages(m);
    if (items[0]) img.src = items[0].url;
  });
}

// Yêu thích: lưu theo email của người dùng hiện tại.
const favKey = () => {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  return user ? `favorites-${user.email}` : null;
};
export const getFavorites = () => (favKey() ? JSON.parse(localStorage.getItem(favKey()) || "[]") : []);
export function toggleFavorite(id) {
  const favs = getFavorites();
  const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
  localStorage.setItem(favKey(), JSON.stringify(next));
}
