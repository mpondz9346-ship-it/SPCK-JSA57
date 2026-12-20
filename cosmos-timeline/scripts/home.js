import { milestones, periods } from "./milestones.js";
import { NASA_API_KEY } from "./config.js";
import { cardHTML, loadCardImages, getImages, esc } from "./api.js";
import { translateVi } from "./translate.js";

const $ = (s) => document.querySelector(s);


const hero = milestones[new Date().getDate() % milestones.length];
$("#hero-title").innerText = `${hero.name} (${hero.year})`;
$("#hero-description").innerText = hero.description;
$("#view-info-btn").href = `./info.html?id=${hero.id}`;

$("main").innerHTML = periods
  .map(
    (p, i) =>  `
    <div class="section">
      <h2>${p.title}</h2>
      <div class="swiper-${i} swiper">
        <div class="swiper-wrapper">
          ${milestones.filter((m) => m.period === p.id).map((m) => cardHTML(m, true)).join("")}
        </div>
        <div class="swiper-button-prev"></div>
        <div class="swiper-button-next"></div>
      </div>
    </div>`
  )
  .join("");

periods.forEach((p, i) => {
  new Swiper(`.swiper-${i}`, {
    spaceBetween: 30,
    slidesPerView: "auto",
    navigation: { prevEl: `.swiper-${i} .swiper-button-prev`, nextEl: `.swiper-${i} .swiper-button-next` },
  });
});
$(".backdrop").classList.add("backdrop-hidden");


loadCardImages();
getImages(hero).then((items) => {
  if (!items[0]) return;
  $("#hero-image").src = items[0].url;
  $("#hero-preview-image").src = items[0].url;
});

(async () => {
  try {
    const res = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${NASA_API_KEY}`);
    const d = await res.json();
    if (d.media_type !== "image") return;
    const [title, text] = await Promise.all([translateVi(d.title, 120), translateVi(d.explanation, 450)]);
    $("main").insertAdjacentHTML(
      "afterbegin",
      /*html*/ `
      <div class="section">
        <h2>Ảnh thiên văn hôm nay</h2>
        <div class="apod-box">
          <img src="${esc(d.url)}" alt="Ảnh thiên văn hôm nay" />
          <div>
            <h3>${esc(title || "Ảnh thiên văn do NASA công bố hôm nay")}</h3>
            <p class="multiline-ellipsis-4">${esc(text || "Mỗi ngày NASA chọn một bức ảnh thiên văn nổi bật để giới thiệu đến công chúng.")}</p>
            ${text ? "<small>(dịch tự động)</small>" : ""}
          </div>
        </div>
      </div>`
    );
  } catch (error) {
    console.error("Lỗi APOD:", error);
  }
})();
