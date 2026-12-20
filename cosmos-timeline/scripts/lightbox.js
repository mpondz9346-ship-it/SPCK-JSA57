import { esc, resolveVideoUrl } from "./api.js";
import { translateVi } from "./translate.js";

let box, items = [], index = 0, milestone = null, token = 0;
const $ = (s) => box.querySelector(s);

function build() {
  if (box) return;
  box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML = /*html*/ `
    <div class="lightbox-dialog" role="dialog" aria-modal="true">
      <button class="lb-close" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
      <div class="lb-media">
        <button class="lb-nav lb-prev" aria-label="Ảnh trước"><i class="fa-solid fa-chevron-left"></i></button>
        <div class="lb-stage"></div>
        <button class="lb-nav lb-next" aria-label="Ảnh sau"><i class="fa-solid fa-chevron-right"></i></button>
      </div>
      <div class="lb-info"></div>
    </div>`;
  document.body.appendChild(box);
  box.addEventListener("click", (e) => e.target === box && close());
  $(".lb-close").onclick = close;
  $(".lb-prev").onclick = () => step(-1);
  $(".lb-next").onclick = () => step(1);
  document.addEventListener("keydown", (e) => {
    if (!box.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
}

const show = () => {
  box.classList.add("open");
  document.body.classList.add("lb-open");
};

function close() {
  token++;
  box.classList.remove("open");
  document.body.classList.remove("lb-open");
  $(".lb-stage").innerHTML = ""; // dừng video nếu đang phát
}

function step(d) {
  if (items.length < 2) return;
  index = (index + d + items.length) % items.length;
  showImage();
}

// Khung thông tin: tiêu đề + nội dung (dịch sang tiếng Việt) + ý nghĩa (từ cột mốc).
async function fillInfo(item) {
  const mine = ++token;
  const m = milestone;
  $(".lb-info").innerHTML = `<h2>${esc(m.name)} (${m.year})</h2><p class="lb-meta">Đang dịch nội dung...</p>`;
  const [title, desc] = await Promise.all([translateVi(item.title, 150), translateVi(item.desc, 350)]);
  if (mine !== token) return;
  $(".lb-info").innerHTML = /*html*/ `
    <h2>${esc(title || `${m.name} (${m.year})`)}</h2>
    <p class="lb-meta">${item.date ? `Ngày: ${esc(item.date)} · ` : ""}Nguồn: ${esc(item.source || "NASA")}</p>
    <h3>Nội dung</h3>
    <p>${desc ? `${esc(desc)} <small>(dịch tự động)</small>` : "Chưa có mô tả chi tiết bằng tiếng Việt cho tư liệu này."}</p>
    <h3>Ý nghĩa</h3>
    <p>Tư liệu liên quan đến cột mốc <strong>${esc(m.name)}</strong> (${m.year}, ${esc(m.country)}). ${esc(m.description)}</p>`;
}

function showImage() {
  const it = items[index];
  // Ảnh NASA trả về là bản thu nhỏ (~thumb), thử tải bản lớn, không có thì dùng bản nhỏ.
  const img = new Image();
  img.alt = milestone.name;
  img.src = it.url.replace("~thumb.", "~large.");
  img.onerror = () => {
    img.onerror = null;
    img.src = it.url;
  };
  $(".lb-stage").replaceChildren(img);
  box.classList.toggle("single", items.length < 2);
  fillInfo(it);
}

export function openImages(list, i, m) {
  build();
  items = list;
  index = i;
  milestone = m;
  showImage();
  show();
}

export async function openVideo(video, m) {
  build();
  items = [];
  milestone = m;
  box.classList.add("single");
  $(".lb-stage").innerHTML = `<p class="lb-loading">Đang tải video...</p>`;
  fillInfo(video);
  show();
  const mine = token;
  const src = await resolveVideoUrl(video);
  if (mine !== token) return;
  if (!src) {
    $(".lb-stage").innerHTML = `<p class="lb-loading">Không tải được video. <a style="color: var(--orange)" href="https://images.nasa.gov/details/${encodeURIComponent(video.nasaId)}" target="_blank" rel="noopener noreferrer">Xem trên trang NASA</a></p>`;
    return;
  }
  const v = document.createElement("video");
  Object.assign(v, { controls: true, autoplay: true, playsInline: true, poster: video.thumb, src });
  $(".lb-stage").replaceChildren(v);
}
