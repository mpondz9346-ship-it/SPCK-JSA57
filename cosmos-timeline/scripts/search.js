import { milestones } from "./milestones.js";
import { gridHTML, loadCardImages } from "./api.js";

const params = new URLSearchParams(location.search);
const q = (params.get("q") || "").trim().toLowerCase();
const decade = params.get("decade") || "";
const country = params.get("country") || "";

const decades = [...new Set(milestones.map((m) => Math.floor(m.year / 10) * 10))].sort();
const countries = [...new Set(milestones.flatMap((m) => m.country.split(",").map((c) => c.replace(/\s*\(.*\)/, "").trim())))].sort();

function fillSelect(id, label, values, current, format = (v) => v) {
  const select = document.getElementById(id);
  select.innerHTML =
    `<option value="">${label}</option>` +
    values.map((v) => `<option value="${v}" ${String(v) === current ? "selected" : ""}>${format(v)}</option>`).join("");
  select.addEventListener("change", () => select.form.submit());
}
fillSelect("decade", "Mọi thập niên", decades, decade, (v) => `Thập niên ${v}`);
fillSelect("country", "Mọi quốc gia", countries, country);
document.getElementById("q").value = params.get("q") || "";

const list = milestones.filter(
  (m) =>
    (!q || `${m.name} ${m.country} ${m.description}`.toLowerCase().includes(q)) &&
    (!decade || Math.floor(m.year / 10) * 10 === Number(decade)) &&
    (!country || m.country.includes(country))
);

const grid = document.querySelector("#movie-grid");
grid.innerHTML = gridHTML(`Kết quả (${list.length})`, list, "Không tìm thấy cột mốc phù hợp.");
loadCardImages(grid);
document.querySelector(".backdrop").classList.add("backdrop-hidden");
