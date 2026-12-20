import { milestones, periods } from "./milestones.js";
import { getImages, getVideos, fetchWiki, placeholder, cardHTML, loadCardImages, getFavorites, toggleFavorite, esc } from "./api.js";
import { openImages, openVideo } from "./lightbox.js";

const $ = (s) => document.querySelector(s);
const id = Number(new URLSearchParams(location.search).get("id"));
const m = milestones.find((x) => x.id === id);
const avatar = (name) => `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;

function setupFavorite() {
  const btn = $("#fav-btn");
  const paint = () => {
    const on = getFavorites().includes(id);
    btn.innerHTML = `<i class="${on ? "fa-solid" : "fa-regular"} fa-heart"></i><span>${on ? "Đã yêu thích" : "Yêu thích"}</span>`;
  };
  btn.addEventListener("click", () => {
    if (!localStorage.getItem("currentUser")) return signIn();
    toggleFavorite(id);
    paint();
  });
  paint();
}

const commentKey = `comments-space-${id}`;
function renderComments() {
  const list = JSON.parse(localStorage.getItem(commentKey) || "[]");
  $("#comments").innerHTML = list
    .map(
      (c) => /*html*/ `
      <div class="comment-item">
        <img src="${avatar(c.username)}" />
        <div>
          <div><strong>${esc(c.username)}</strong><p>${esc(c.text)}</p></div>
          <p>${new Date(c.createdAt).toLocaleString("vi-VN")}</p>
        </div>
      </div>`
    )
    .join("");
}

function setupComments() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  $("#comment-box-container").innerHTML = /*html*/ `
    <form class="comment-form" autocomplete="off" ${user ? "" : 'style="cursor: pointer" onclick="signIn()"'}>
      <img src="${avatar(user ? user.username : "Guest")}" />
      <div>
        <input required type="text" id="comment" ${user ? `placeholder="Bình luận với tên ${esc(user.username)}..."` : `placeholder="Đăng nhập để bình luận" style="pointer-events: none"`} />
        <button type="submit" ${user ? "" : 'style="display: none"'}><i class="fa-solid fa-paper-plane"></i></button>
      </div>
    </form>`;
  $(".comment-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!user) return signIn();
    const text = $("#comment").value.trim();
    if (!text) return;
    const list = JSON.parse(localStorage.getItem(commentKey) || "[]");
    list.push({ text, username: user.username, createdAt: Date.now() });
    localStorage.setItem(commentKey, JSON.stringify(list));
    $("#comment").value = "";
    renderComments();
  });
  renderComments();
}

function renderSimilar() {
  const list = milestones.filter((x) => x.period === m.period && x.id !== id);
  $("#similar").innerHTML = /*html*/ `
    <div class="section">
      <h2>Cùng thời kỳ</h2>
      <div class="swiper">
        <div class="swiper-wrapper">${list.map((x) => cardHTML(x, true)).join("")}</div>
        <div class="swiper-button-prev"></div>
        <div class="swiper-button-next"></div>
      </div>
    </div>`;
  new Swiper(".swiper", { spaceBetween: 30, slidesPerView: "auto", navigation: { prevEl: ".swiper-button-prev", nextEl: ".swiper-button-next" } });
  loadCardImages($("#similar"));
}

(async () => {
  if (!m) {
    location.href = "./index.html";
    return;
  }
  try {
    const period = periods.find((p) => p.id === m.period);
    document.title = `${m.name} - Cosmos Timeline`;
    $("#movie-title").innerText = m.name;
    $("#movie-description").innerText = m.description;
    $("#release-date").innerText = `Năm: ${m.year} · Quốc gia: ${m.country}`;
    $("#genres").innerHTML = [period.title, `Thập niên ${Math.floor(m.year / 10) * 10}`, m.country].map((t) => `<span>${esc(t)}</span>`).join("");
    $("#preview-img").src = placeholder(m);
    setupFavorite();
    setupComments();
    renderSimilar();
    $(".backdrop").classList.add("backdrop-hidden");

    // Gọi 2 API cùng lúc: NASA Images + Wikipedia tiếng Việt.
    const [items, wiki] = await Promise.all([getImages(m), fetchWiki(m)]);

    if (items.length) {
      $("#preview-img").src = items[0].url;
      $(".background-img").style.backgroundImage = `url('${items[0].url}')`;
      $("#gallery").innerHTML = items
        .map((it, i) => `<div data-i="${i}"><img onload="this.style.opacity = '1'" class="fade-in" src="${esc(it.url)}" alt="${esc(m.name)}" title="Bấm để phóng to" /></div>`)
        .join("");
      $("#gallery").onclick = (e) => {
        const cell = e.target.closest("[data-i]");
        if (cell) openImages(items, Number(cell.dataset.i), m);
      };
    } else {
      $("#gallery").innerHTML = "<p>Chưa tìm thấy ảnh cho cột mốc này.</p>";
    }

    if (wiki?.extract) {
      const link = wiki.content_urls?.desktop?.page;
      $("#wiki").innerHTML = `<p><strong>Tóm tắt từ Wikipedia tiếng Việt:</strong> ${esc(wiki.extract)}</p>${
        link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Đọc thêm trên Wikipedia</a>` : ""
      }`;
    }

    // Video tư liệu (chỉ hiện nếu NASA có video cho cột mốc này).
    const videos = await getVideos(m);
    if (videos.length) {
      $("#video-section").style.display = "";
      $("#videos").innerHTML = videos
        .map(
          (v, i) => `<div class="video-card" data-i="${i}"><img src="${esc(v.thumb || placeholder(m))}" alt="${esc(m.name)}" /><span class="play"><i class="fa-solid fa-circle-play"></i></span><p style="text-align: center">Video tư liệu ${i + 1}</p></div>`
        )
        .join("");
      $("#videos").onclick = (e) => {
        const card = e.target.closest("[data-i]");
        if (card) openVideo(videos[Number(card.dataset.i)], m);
      };
    }
  } catch (error) {
    console.error("Lỗi tải chi tiết cột mốc:", error);
  } finally {
    $(".backdrop").classList.add("backdrop-hidden");
  }
})();
