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

// После клика по пункту подсветка не пересчитывается, пока страница докручивается до раздела:
// иначе нижние разделы, которые не доходят до верха экрана, отдали бы подсветку соседу
let isJumping = false;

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

function setActiveLink(href) {
  sideLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === href));
}

// Переход по разделу: пункт подсвечиваем сразу, «Мой месяц» раскрываем, на телефоне сайдбар закрываем
function handleSideLink(event) {
  const href = event.currentTarget.getAttribute("href");
  const target = document.querySelector(href);
  setActiveLink(href);
  isJumping = true;
  setTimeout(() => {
    isJumping = false;
  }, 600);
  if (target && target.tagName === "DETAILS") {
    target.open = true;
  }
  if (!desktopQuery.matches) {
    setDrawer(false);
  }
}

// При прокрутке подсвечиваем раздел, чей верх последним прошёл верхнюю треть экрана.
// Если ни один не прошёл (самый верх страницы) — «Главная»
function highlightVisibleSection() {
  if (isJumping) {
    return;
  }
  const line = window.innerHeight / 3;
  let activeHref = sideLinks[0].getAttribute("href");
  let bestTop = -Infinity;
  for (const link of sideLinks) {
    const target = document.querySelector(link.getAttribute("href"));
    const top = target ? target.getBoundingClientRect().top : Infinity;
    if (top <= line && top > bestTop) {
      bestTop = top;
      activeHref = link.getAttribute("href");
    }
  }
  setActiveLink(activeHref);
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

  window.addEventListener("scroll", highlightVisibleSection, { passive: true });
  highlightVisibleSection();
}

initLayout();
