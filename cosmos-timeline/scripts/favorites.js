import { milestones } from "./milestones.js";
import { gridHTML, loadCardImages, getFavorites } from "./api.js";

const grid = document.querySelector("#movie-grid");

if (!localStorage.getItem("currentUser")) {
  grid.innerHTML = `<h1 style="font-size: 24px">Bạn cần <a href="./login.html" style="color: var(--orange)">đăng nhập</a> để xem danh sách yêu thích.</h1>`;
} else {
  const ids = getFavorites();
  const list = milestones.filter((m) => ids.includes(m.id));
  grid.innerHTML = gridHTML(`Đã lưu (${list.length})`, list, "Chưa có cột mốc yêu thích nào. Mở một cột mốc và bấm Yêu thích.");
  loadCardImages(grid);
}
document.querySelector(".backdrop").classList.add("backdrop-hidden");
