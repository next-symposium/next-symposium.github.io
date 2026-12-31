import { secureLink, textSizeOrNull, universityLogo } from "./model.js";
import { byId, connectContent, logoImage, node, pageHref } from "./view.js?v=aa8cb7244f";

const schoolId = new URLSearchParams(window.location.search).get("school");
const universityList = pageHref("./universities.html");
byId("profile-home").href = pageHref("./");
byId("profile-back").href = universityList;
byId("profile-missing-back").href = universityList;

function personDetails(person, fallback, sections = []) {
  const details = node("article", person.photo ? "profile-person has-portrait" : "profile-person");
  if (person.photo) {
    const photo = node("img", "person-photo");
    photo.src = person.photo;
    photo.alt = "";
    photo.loading = "lazy";
    photo.decoding = "async";
    details.append(photo);
  }
  const text = node("div", "person-text");
  text.append(node("h3", "", person.name || fallback));
  if (person.position) text.append(node("p", "person-position", person.position));
  if (person.description.trim()) text.append(node("p", "person-description", person.description));
  if (sections.length) {
    const topics = node("div", "faculty-sections");
    topics.append(...sections.map(({ title, content, titleSize, contentSize }) => {
      const section = node("section", "faculty-section");
      const headingSize = textSizeOrNull(titleSize);
      const bodySize = textSizeOrNull(contentSize);
      if (headingSize !== null) section.style.setProperty("--faculty-title-size", headingSize / 16 + "rem");
      if (bodySize !== null) section.style.setProperty("--faculty-content-size", bodySize / 16 + "rem");
      section.append(node("h4", "", title || "소개"), node("p", "person-description", content));
      return section;
    }));
    text.append(topics);
  }
  details.append(text);
  return details;
}

function render(data) {
  const university = data.universities.find(({ id }) => id === schoolId);
  const home = byId("profile-home");
  home.textContent = data.title || "NEXT";
  home.hidden = false;
  byId("profile-content").hidden = !university;
  byId("profile-missing").hidden = Boolean(university);
  if (!university) {
    document.title = "연구실 소개 | " + data.title;
    return;
  }

  const schoolName = university.name || "대학명";
  const profile = university.profile;
  const logo = universityLogo(schoolName);
  document.title = schoolName + " 연구실 소개 | " + data.title;
  byId("profile-school").textContent = schoolName;
  byId("profile-emblem").hidden = !logo;
  byId("profile-emblem").replaceChildren(...(logo ? [logoImage(logo, "profile-school-logo")] : []));
  byId("profile-lab").textContent = profile.labName;
  byId("profile-lab").hidden = !profile.labName;

  const website = byId("profile-website");
  const address = secureLink(profile.website);
  website.hidden = !address;
  if (address) website.href = address;
  else website.removeAttribute("href");

  byId("profile-lab-overview").hidden = !profile.description.trim();
  byId("profile-lab-description").textContent = profile.description;
  const { pi, students } = profile;
  const sections = (pi.sections ?? []).filter(({ content }) => content.trim());
  byId("profile-pi").replaceChildren(pi.name || pi.position || pi.description.trim() || pi.photo || sections.length
    ? personDetails(pi, "책임교수", sections)
    : node("p", "profile-empty", "책임교수 소개를 준비 중입니다."));

  const studentCards = students.filter(({ name, position, description, photo }) => name || position || description.trim() || photo).map((person) => {
    const item = node("li");
    item.append(personDetails(person, "참여 학생"));
    return item;
  });
  byId("profile-students").replaceChildren(...(studentCards.length
    ? studentCards : [node("li", "profile-empty", "참여 학생 소개를 준비 중입니다.")]));
}

connectContent(render, schoolId ?? "");
