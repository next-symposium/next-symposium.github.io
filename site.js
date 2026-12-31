import { presentationTitleSize, secureLink, universityLogo, universityPageHref, validEmail, validTitleColor } from "./model.js";
import { byId, connectContent, logoImage, node, pageHref, preview } from "./view.js?v=aa8cb7244f";

let content;
let activeFilter = "전체";
let brandLogoSignature = "";

const categoryLabels = { "구두": "구두 발표", "포스터": "포스터", "교류": "교류", "운영": "행사 운영" };
const galleryDialog = byId("gallery-dialog");
const galleryFullImage = byId("gallery-full-image");

function renderBrandLogos(logos) {
  const signature = logos.join(" ");
  if (signature === brandLogoSignature) return;
  brandLogoSignature = signature;

  const marquee = byId("brand-logos");
  const track = byId("brand-logo-track");
  const moving = logos.length >= 3;
  marquee.hidden = !logos.length;
  marquee.classList.toggle("is-moving", moving);
  track.style.setProperty("--logo-scroll-duration", logos.length * 3 + "s");
  const groups = (moving ? [logos, logos] : [logos]).map((group) => {
    const strip = node("span", "brand-logo-group");
    strip.append(...group.map((logo) => logoImage(logo, "brand-logo")));
    return strip;
  });
  track.replaceChildren(...groups);
}

function renderUniversityBranding(schools) {
  const brandedSchools = new Map();
  for (const school of schools) {
    const logo = universityLogo(school.name);
    if (logo && !brandedSchools.has(logo)) brandedSchools.set(logo, school);
  }
  renderBrandLogos([...brandedSchools.keys()]);

  const footerLogos = byId("footer-logos");
  footerLogos.hidden = !brandedSchools.size;
  footerLogos.replaceChildren(...Array.from(brandedSchools, ([logo, school]) => {
    const item = node("li");
    const link = node("a", "footer-logo-link");
    link.href = universityPageHref(school.id, preview);
    const image = logoImage(logo, "footer-logo");
    image.alt = school.name + " 연구실 소개";
    link.append(image);
    item.append(link);
    return item;
  }));
}

function renderUniversities(schools) {
  byId("school-count").textContent = schools.length ? schools.length + "개 대학 참여" : "";
  const cards = schools.map(({ id, name, role }) => {
    const item = node("li");
    const card = node("a", "school-card");
    card.href = universityPageHref(id, preview);
    const logo = universityLogo(name);
    if (logo) card.append(logoImage(logo, "school-logo"));
    card.append(node("strong", "", name || "대학명"));
    if (role) card.append(node("span", "school-role", role));
    card.append(node("span", "school-profile-label", "연구실 소개"));
    item.append(card);
    return item;
  });
  const list = byId("school-list");
  list.replaceChildren(...cards);
  list.hidden = !cards.length;
  byId("schools-empty").hidden = Boolean(cards.length);
}

function sessionHeading(item, expandable) {
  const row = node(expandable ? "summary" : "div", "schedule-row");
  const copy = node("span", "schedule-copy");
  copy.append(node("strong", "schedule-title", item.title || "세션 제목"));
  if (item.detail) copy.append(node("span", "schedule-description", item.detail));
  const meta = node("span", "schedule-meta");
  meta.append(node("span", "category", categoryLabels[item.category] || ""));
  if (expandable) {
    const icon = node("span", "schedule-disclosure");
    icon.setAttribute("aria-hidden", "true");
    meta.append(icon);
  }
  row.append(node("span", "schedule-time", item.time), copy, meta);
  return row;
}

function presentationTable(presentations, session) {
  const wrapper = node("div", "schedule-presentations");
  const table = node("table", "presentation-table");
  table.classList.toggle("centered-titles", session.presentationAlignment === "가운데");
  table.style.setProperty("--presentation-title-size", presentationTitleSize(session.presentationTitleSize) / 16 + "rem");

  const columns = node("colgroup");
  columns.append(node("col"), node("col", "presentation-presenter-column"));

  const head = node("thead");
  const headings = node("tr");
  for (const label of ["발표 제목", "발표자"]) {
    const cell = node("th", "", label);
    cell.scope = "col";
    headings.append(cell);
  }
  head.append(headings);

  const body = node("tbody");
  for (const { title, presenter } of presentations) {
    const row = node("tr");
    row.append(
      node("td", "presentation-title", title.trim() || "발표 제목 추후 공지"),
      node("td", "presentation-presenter", presenter.trim()),
    );
    body.append(row);
  }
  table.append(columns, head, body);
  wrapper.append(table);
  return wrapper;
}

function renderProgram() {
  if (!content) return;
  const schedule = byId("schedule");
  const open = new Set(Array.from(schedule.querySelectorAll("details[open]"), (detail) => detail.dataset.session));
  const rows = [];

  content.program.forEach((item, index) => {
    if (activeFilter !== "전체" && item.category !== activeFilter) return;
    const entry = node("li", "schedule-entry");
    const presentations = (item.presentations ?? []).filter(({ title, presenter }) => title.trim() || presenter.trim());
    const expandable = presentations.length > 0 || item.category === "구두" || item.category === "포스터";
    if (!expandable) {
      entry.append(sessionHeading(item, false));
    } else {
      const details = node("details", "schedule-session");
      details.dataset.session = String(index);
      details.open = open.has(details.dataset.session);
      details.append(sessionHeading(item, true));
      if (presentations.length) {
        details.append(presentationTable(presentations, item));
      } else {
        details.append(node("p", "schedule-presentation-note", "발표 제목과 발표자 정보는 추후 안내합니다."));
      }
      entry.append(details);
    }
    rows.push(entry);
  });

  if (!rows.length) rows.push(node("li", "empty-list", "표시할 프로그램이 없습니다."));
  schedule.replaceChildren(...rows);
}

function registrationCard(title, action, item) {
  const card = node("article", "registration-card");
  card.append(node("h3", "", title), node("p", "", item.note));
  card.append(node("p", "deadline", item.deadline ? "마감일 " + item.deadline : "마감일 추후 공지"));
  const url = secureLink(item.url);
  if (!url) {
    card.append(node("span", "unavailable", "접수 링크 준비 중"));
    return card;
  }
  const button = node("a", "button", action);
  button.href = url;
  button.target = "_blank";
  button.rel = "noopener noreferrer";
  card.append(button);
  return card;
}

function renderNotices(notices) {
  const open = new Set(Array.from(byId("notice-list").querySelectorAll("details[open]"), (item) => item.dataset.key));
  const entries = notices.map(({ date, title, body }) => {
    const detail = node("details");
    detail.dataset.key = date + "|" + title;
    detail.open = open.has(detail.dataset.key);
    const summary = node("summary");
    summary.append(node("span", "", date), node("strong", "", title));
    detail.append(summary, node("p", "notice-body", body));
    return detail;
  });
  if (!entries.length) entries.push(node("p", "empty-list", "등록된 공지사항이 없습니다."));
  byId("notice-list").replaceChildren(...entries);
}

function renderGalleryCaption(element, title, caption) {
  element.replaceChildren();
  if (title) element.append(node("strong", "", title));
  if (caption) element.append(node("p", "", caption));
  element.hidden = !title && !caption;
}

function renderGallery(photos) {
  const entries = photos.filter(({ photo }) => photo).map(({ photo, title, caption }, index) => {
    const item = node("li");
    const figure = node("figure");
    const button = node("button", "gallery-photo");
    button.type = "button";
    const heading = title.trim();
    const description = caption.trim() ? caption : "";
    const name = heading || "활동 사진 " + (index + 1);
    button.setAttribute("aria-label", name + " 크게 보기");
    button.setAttribute("aria-haspopup", "dialog");
    const image = node("img");
    image.src = photo;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    button.append(image);

    const details = node("figcaption", "gallery-caption");
    renderGalleryCaption(details, heading, description);
    button.addEventListener("click", () => {
      galleryFullImage.alt = name;
      galleryFullImage.src = photo;
      renderGalleryCaption(byId("gallery-full-caption"), heading, description);
      galleryDialog.showModal();
    });
    figure.append(button, details);
    item.append(figure);
    return item;
  });
  const list = byId("gallery-list");
  list.replaceChildren(...entries);
  list.hidden = !entries.length;
  byId("gallery-empty").hidden = Boolean(entries.length);
}

function renderHighlightedText(element, text, highlight, boldRanges = []) {
  const searchable = text.replace(/\n/g, " ");
  const color = highlight?.color;
  const phrases = validTitleColor(color) ? (highlight.text ?? "").split(/\r?\n/) : [];
  const colorRanges = phrases.flatMap((value) => {
    const phrase = value.trim();
    const start = phrase ? searchable.indexOf(phrase) : -1;
    return start < 0 ? [] : [{ start, end: start + phrase.length }];
  });
  const ranges = [...colorRanges, ...boldRanges];
  if (!ranges.length) {
    element.textContent = text;
    return;
  }

  const boundaries = [...new Set([0, text.length, ...ranges.flatMap(({ start, end }) => [start, end])])]
    .sort((a, b) => a - b);
  const parts = boundaries.slice(1).map((end, index) => {
    const start = boundaries[index];
    const value = text.slice(start, end);
    const covers = (range) => range.start <= start && range.end >= end;
    const colored = colorRanges.some(covers);
    const bold = boldRanges.some(covers);
    if (!colored && !bold) return value;
    const piece = node(bold ? "strong" : "span", colored ? "hero-highlight" : "", value);
    if (colored) piece.style.color = color;
    return piece;
  });
  element.replaceChildren(...parts);
}

function renderHeroSubtitle(subtitle, highlight) {
  const line = byId("event-subtitle");
  line.hidden = !subtitle;
  const boldRanges = /^Neuroscience · Exercise · Translation$/i.test(subtitle)
    ? [...subtitle.matchAll(/(^| · )(N|Ex|T)/gi)].map((match) => {
        const start = match.index + match[1].length;
        return { start, end: start + match[2].length };
      })
    : [];
  renderHighlightedText(line, subtitle, highlight, boldRanges);
}

function renderHome(data, title) {
  const displayTitle = (data.heroTitle?.trim() || title).replace(/^(.+?) 연합 학술회$/, "$1\n연합 학술회");
  renderHighlightedText(byId("event-title"), displayTitle, data.titleHighlight);
  renderHeroSubtitle(data.heroSubtitle?.trim() || "", data.subtitleHighlight);
  byId("event-edition").textContent = data.edition;
  byId("event-edition-row").hidden = !data.edition;
  const description = byId("event-description");
  renderHighlightedText(description, data.description, data.descriptionHighlight);
  description.hidden = !data.description.trim();
  byId("event-date").textContent = data.date;
  byId("event-venue").textContent = data.venue;
  byId("hero-copy").hidden = false;
  byId("event-facts").hidden = false;
  byId("registration-grid").replaceChildren(
    registrationCard("참가 등록", "참가 등록하기", data.registration),
    registrationCard("발표 초록 제출", "초록 제출하기", data.abstract),
  );
}

function render(data) {
  content = data;
  const title = data.title || "NEXT";
  const pageTitle = byId("page-title")?.textContent;
  document.title = pageTitle ? pageTitle + " | " + title : title;
  const brand = byId("brand-title");
  brand.textContent = title;
  brand.hidden = false;
  const footerTitle = byId("footer-title");
  footerTitle.textContent = title;
  footerTitle.hidden = false;
  const subtitle = data.heroSubtitle?.trim() || "";
  const footerSubtitle = byId("footer-subtitle");
  footerSubtitle.textContent = subtitle;
  footerSubtitle.hidden = !subtitle;
  byId("contact-name").textContent = data.contact.name;
  const email = byId("contact-email");
  email.hidden = !validEmail(data.contact.email);
  email.textContent = email.hidden ? "" : data.contact.email;
  if (email.hidden) email.removeAttribute("href");
  else email.href = "mailto:" + data.contact.email;
  const schools = [...data.universities].sort((a, b) => a.name.localeCompare(b.name, "ko-KR"));
  renderUniversityBranding(schools);

  if (byId("event-title")) renderHome(data, title);
  if (byId("school-list")) renderUniversities(schools);
  if (byId("schedule")) {
    byId("program-date").textContent = data.date;
    renderProgram();
  }
  if (byId("notice-list")) renderNotices(data.notices);
  if (byId("gallery-list")) renderGallery(data.gallery ?? []);
}

galleryDialog?.addEventListener("close", () => {
  if (!galleryDialog.open) galleryFullImage.removeAttribute("src");
});

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    renderProgram();
  });
});

const menuButton = document.querySelector(".menu-toggle");
const nav = byId("site-nav");

function closeMenu() {
  nav.classList.remove("is-open");
  menuButton.setAttribute("aria-expanded", "false");
}

menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  menuButton.setAttribute("aria-expanded", String(open));
});
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
byId("brand-title").addEventListener("click", closeMenu);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    closeMenu();
    menuButton.focus();
  }
});

if (preview) {
  document.querySelectorAll("[data-page-link]").forEach((link) => {
    link.href = pageHref(link.getAttribute("href"));
  });
}

if (byId("event-title")) {
  const sections = new Set(["universities", "program", "notices", "gallery"]);
  function followSectionLink() {
    const section = window.location.hash.slice(1);
    if (sections.has(section)) window.location.replace(pageHref("./" + section + ".html"));
  }
  followSectionLink();
  window.addEventListener("hashchange", followSectionLink);
}

connectContent(render);
