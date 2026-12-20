
export const NASA_API_KEY = "rmBgBdF7k7Jg8WDMTMdK7hRg8c88RkhdPBJFQKTG";


export const TRANSLATE_EMAIL = "";


addEventListener("scroll", () => {
  const navbar = document.querySelector(".navbar");
  if (!navbar) return;

  if (window.scrollY === 0) {
    navbar.classList.remove("navbar-background-visible");
  } else {
    navbar.classList.add("navbar-background-visible");
  }
});


window.handleSignOut = () => {
  localStorage.removeItem("currentUser");
  location.reload();
};


window.signIn = () => {
  location.href = "./login.html";
};


const avatarContainer = document.querySelector("#avatar-action-container");

if (avatarContainer) {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (currentUser) {
    avatarContainer.innerHTML += /*html*/ `
      <div tabindex="0" class="avatar-action">
        <img src="https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
          currentUser.username
        )}" />
        <div class="popup">
          <button class="action-button" onclick="handleSignOut()">
            <i class="fa-solid fa-right-from-bracket"></i>
            <span> Đăng xuất</span>
          </button>
        </div>
      </div>
    `;
  } else {
    avatarContainer.innerHTML += /*html*/ `
      <a style="font-size: 25px" href="./login.html">
        <i class="fa-solid fa-right-to-bracket"></i>
      </a>
    `;
  }
}
