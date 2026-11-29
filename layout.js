// Каркас страницы UniTenge: левый сайдбар с разделами.
// На компьютере кнопка ☰ сворачивает и разворачивает сайдбар (выбор запоминается),
// на телефоне сайдбар выдвигается слева поверх страницы и закрывается тапом по фону,
// по ссылке или клавишей Esc. Логики учёта здесь нет — только навигация.

const SIDEBAR_KEY = "sidebar_argin_amanzhol";
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const sideLinks = [...document.querySelectorAll(".side-link")];
const desktopQuery = window.matchMedia("(min-width: 1100px)");

// Телефон: сайдбар выдвигается слева (класс sidebar-open на body)
function setDrawer(isOpen) {
  document.body.classList.toggle("sidebar-open", isOpen);
  sidebarBackdrop.hidden = !isOpen;
  sidebarToggle.setAttribute("aria-expanded", String(isOpen));
}

// Компьютер: сайдбар свёрнут или развёрнут (класс sidebar-collapsed на body)
function setCollapsed(isCollapsed) {
  document.body.classList.toggle("sidebar-collapsed", isCollapsed);
  sidebarToggle.setAttribute("aria-expanded", String(!isCollapsed));
  localStorage.setItem(SIDEBAR_KEY, isCollapsed ? "collapsed" : "open");
}

function toggleSidebar() {
  if (desktopQuery.matches) {
    setCollapsed(!document.body.classList.contains("sidebar-collapsed"));
  } else {
    setDrawer(!document.body.classList.contains("sidebar-open"));
  }
}

// Переход по разделу: «Мой месяц» сразу раскрываем, на телефоне сайдбар закрываем
function handleSideLink(event) {
  const target = document.querySelector(event.currentTarget.getAttribute("href"));
  if (target && target.tagName === "DETAILS") {
    target.open = true;
  }
  if (!desktopQuery.matches) {
    setDrawer(false);
  }
}

// Подсвечиваем раздел, который сейчас на экране
function highlightVisibleSection(entries) {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      const id = "#" + entry.target.id;
      sideLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === id));
    }
  }
}

function initLayout() {
  sidebarToggle.addEventListener("click", toggleSidebar);
  sidebarBackdrop.addEventListener("click", () => setDrawer(false));
  sideLinks.forEach((link) => link.addEventListener("click", handleSideLink));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("sidebar-open")) {
      setDrawer(false);
      sidebarToggle.focus();
    }
  });
  // При повороте или растягивании окна до компьютерной ширины выдвинутый сайдбар убираем
  desktopQuery.addEventListener("change", () => setDrawer(false));

  if (desktopQuery.matches) {
    setCollapsed(localStorage.getItem(SIDEBAR_KEY) === "collapsed");
  }

  const observer = new IntersectionObserver(highlightVisibleSection, { rootMargin: "-40% 0px -55% 0px" });
  sideLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (target) {
      observer.observe(target);
    }
  });
}

initLayout();
