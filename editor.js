import { categories, contentWithPagePhotos, emptyPerson, emptyUniversityProfile, maxContentBytes, maxUniversities, nextUniversityId, presentationTitleSizes, textSizeLimits, universityPageHref, validateContent } from "./model.js";
import { galleryPhotoDataUrl, portraitDataUrl } from "./portraits.js";
import { node } from "./view.js?v=aa8cb7244f";

const byId = (id) => document.getElementById(id);
const hosted = document.querySelector('meta[name="symposium-host"]')?.content === "live";
const form = byId("editor-form");
const previewFrame = byId("preview-frame");
const saveButton = byId("save-button");
const galleryUploadButton = byId("gallery-upload-button");
const galleryUploadInput = byId("gallery-upload-input");
let draft;
let revision;
let previewSchool = "";
let pendingPhotos = 0;
const photoEditors = new WeakMap();

const definitions = {
  universities: {
    label: "참여 대학",
    maximum: maxUniversities,
    fields: [
      ["대학명", "name", { max: 65, required: true }],
      ["참여 구분", "role", { max: 50 }],
    ],
  },
  program: {
    label: "프로그램",
    maximum: 45,
    item: {
      time: "", title: "", detail: "", category: "구두", presentationAlignment: "왼쪽",
      presentationTitleSize: presentationTitleSizes.default,
    },
    fields: [
      ["세션 시간", "time", { max: 45, required: true, placeholder: "10:00–10:30" }],
      ["세션 제목", "title", { max: 115, required: true }],
      ["유형", "category", { options: categories }],
      ["세션 안내", "detail", { max: 450, rows: 2 }],
    ],
  },
  notices: {
    label: "공지",
    maximum: 30,
    item: { date: "", title: "", body: "" },
    fields: [
      ["날짜", "date", { max: 55, placeholder: "2027.03.15" }],
      ["제목", "title", { max: 115, required: true }],
      ["내용", "body", { max: 1800, rows: 3 }],
    ],
  },
  gallery: {
    label: "사진",
    fields: [
      ["사진 제목", "title", { max: 100 }],
      ["사진 설명", "caption", { max: 500, rows: 3 }],
    ],
  },
};

function setStatus(text, error = false, status = byId("editor-status")) {
  status.textContent = text;
  status.dataset.error = String(error);
  status.hidden = false;
}

function updatePreview() {
  if (!draft) return;
  const content = contentWithPagePhotos(draft, previewSchool);
  previewFrame.contentWindow?.postMessage({ type: "symposium-preview", content }, location.origin);
}

function field(record, label, key, config = {}) {
  const wrapper = document.createElement("label");
  wrapper.className = config.type === "checkbox" ? "field field-check" : "field";
  const caption = document.createElement("span");
  caption.textContent = label;
  const input = document.createElement(config.options ? "select" : config.rows ? "textarea" : "input");
  if (config.options) {
    for (const choice of config.options) {
      const option = new Option(choice === "구두" ? "구두 발표" : choice, choice);
      input.add(option);
    }
  } else if (config.rows) {
    input.rows = config.rows;
  } else {
    input.type = config.type || "text";
  }
  if (config.placeholder) input.placeholder = config.placeholder;
  if (config.type === "number") {
    input.min = config.min;
    input.max = config.max;
  } else if (config.max) {
    input.maxLength = config.max;
  }
  if (config.required) input.required = true;
  if (config.type === "checkbox") {
    input.checked = record[key];
    wrapper.append(input, caption);
  } else {
    input.value = record[key] ?? "";
    wrapper.append(caption, input);
  }
  input.addEventListener("input", () => {
    if (config.type === "checkbox") record[key] = input.checked;
    else if (config.type === "number") record[key] = input.value === "" ? null : input.valueAsNumber;
    else record[key] = input.value;
    setStatus("편집 중");
    updatePreview();
  });
  return wrapper;
}

function actionButton(label, className) {
  const button = node("button", className, label);
  button.type = "button";
  return button;
}

function showPreview(href) {
  const url = new URL(href, location.href);
  url.searchParams.set("preview", "1");
  previewSchool = url.searchParams.get("school") ?? "";
  previewFrame.src = url.href;
}

function photoEditor(record, caption = "프로필 사진", encode = portraitDataUrl) {
  const group = node("div", "photo-editor");
  const thumbnail = node("img", "photo-editor-preview");
  thumbnail.alt = "";
  const controls = node("div", "photo-editor-controls");
  const label = node("label", "field");
  const input = node("input");
  input.type = "file";
  input.accept = "image/*";
  label.append(node("span", "", caption), input);

  const remove = actionButton("사진 삭제", "remove-button");
  const state = photoEditors.get(record) ?? { busy: false };
  photoEditors.set(record, state);
  state.isMounted = () => group.isConnected;
  state.refresh = () => {
    input.disabled = state.busy;
    remove.disabled = state.busy;
    thumbnail.hidden = !record.photo;
    remove.hidden = !record.photo;
    if (record.photo) thumbnail.src = record.photo;
    else thumbnail.removeAttribute("src");
  };

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file || state.busy) return;
    pendingPhotos++;
    state.busy = true;
    state.refresh();
    setStatus("사진을 불러오는 중");
    try {
      const photo = await encode(file);
      if (!state.isMounted()) return;
      record.photo = photo;
      updatePreview();
      setStatus("사진을 추가했습니다.");
    } catch (error) {
      if (state.isMounted()) setStatus(error.message, true);
    } finally {
      pendingPhotos--;
      state.busy = false;
      input.value = "";
      state.refresh();
    }
  });
  remove.addEventListener("click", () => {
    record.photo = "";
    state.refresh();
    updatePreview();
    setStatus("편집 중");
  });

  controls.append(label, remove);
  group.append(thumbnail, controls);
  state.refresh();
  return group;
}

function personEditor(person, label, positionLabel) {
  const item = node("fieldset", "profile-person-fields");
  item.append(
    node("legend", "", label),
    field(person, "이름", "name", { max: 65 }),
    field(person, positionLabel, "position", { max: 115 }),
    photoEditor(person),
    field(person, "소개글", "description", { max: 500, rows: 3 }),
  );
  return item;
}

function facultySectionsEditor(pi) {
  const panel = node("div", "faculty-sections-editor");
  const heading = node("div", "panel-heading");
  const list = node("div", "row-list");
  const add = actionButton("항목 추가", "button button-small");
  const sizeInput = { type: "number", ...textSizeLimits, placeholder: "기본값" };
  heading.append(node("h3", "", "교수 소개 항목"), add);

  function renderSections() {
    list.replaceChildren(...pi.sections.map((section, index) => {
      const label = "항목 " + (index + 1);
      const row = node("fieldset", "rows-item");
      const remove = actionButton("삭제", "remove-button");
      remove.setAttribute("aria-label", label + " 삭제");
      remove.addEventListener("click", () => {
        pi.sections.splice(index, 1);
        renderSections();
        (list.children[Math.min(index, pi.sections.length - 1)]?.querySelector("input") ?? add).focus();
        setStatus("편집 중");
        updatePreview();
      });
      const sizes = node("div", "faculty-size-fields");
      sizes.append(
        field(section, "항목명 글자 크기 (px)", "titleSize", sizeInput),
        field(section, "본문 글자 크기 (px)", "contentSize", sizeInput),
      );
      row.append(
        node("legend", "", label),
        field(section, "항목명", "title", { max: 75 }),
        field(section, "내용", "content", { max: 3000, rows: 3 }),
        sizes,
        remove,
      );
      return row;
    }));
  }

  add.addEventListener("click", () => {
    pi.sections.push({ title: "", content: "" });
    renderSections();
    list.lastElementChild?.querySelector("input")?.focus();
    setStatus("편집 중");
    updatePreview();
  });
  renderSections();
  panel.append(heading, list);
  return panel;
}

function researchProfileFields(university) {
  const profile = university.profile;
  const details = node("details", "research-editor");
  const section = node("div", "research-editor-fields");
  const previewLink = actionButton("소개 페이지 미리보기", "button button-small");
  previewLink.addEventListener("click", () => showPreview(universityPageHref(university.id)));

  const actions = node("div", "research-student-actions");
  const addStudent = actionButton("학생 추가", "button button-small");
  actions.append(node("h3", "", "참여 학생"), addStudent);
  const studentList = node("div", "research-student-list");

  function renderStudents() {
    studentList.replaceChildren(...profile.students.map((student, index) => {
      const item = personEditor(student, "학생 " + (index + 1), "소속·과정");
      const remove = actionButton("삭제", "remove-button");
      remove.setAttribute("aria-label", "학생 " + (index + 1) + " 삭제");
      remove.addEventListener("click", () => {
        profile.students.splice(index, 1);
        renderStudents();
        (studentList.children[Math.min(index, profile.students.length - 1)]?.querySelector("input") ?? addStudent).focus();
        setStatus("편집 중");
        updatePreview();
      });
      item.append(remove);
      return item;
    }));
  }

  addStudent.addEventListener("click", () => {
    profile.students.push(emptyPerson());
    renderStudents();
    studentList.lastElementChild?.querySelector("input")?.focus();
    setStatus("편집 중");
    updatePreview();
  });
  renderStudents();

  const pi = personEditor(profile.pi, "책임교수(PI)", "소속·직함");
  pi.classList.add("faculty-profile-fields");
  pi.append(facultySectionsEditor(profile.pi));
  section.append(
    previewLink,
    field(profile, "연구실 이름", "labName", { max: 100 }),
    field(profile, "연구실 소개", "description", { max: 700, rows: 3 }),
    field(profile, "연구실 홈페이지", "website", { max: 1200, type: "url", placeholder: "https://…" }),
    pi,
    actions,
    studentList,
  );
  details.append(node("summary", "", "연구실·구성원 소개"), section);
  return details;
}

function sessionPresentationsEditor(session) {
  const presentations = session.presentations ??= [];
  const details = node("details", "research-editor");
  const summary = node("summary");
  const fields = node("div", "research-editor-fields");
  const list = node("div", "row-list");
  const add = actionButton("발표 추가", "button button-small");

  function renderPresentations() {
    summary.textContent = presentations.length ? "발표 목록 (" + presentations.length + ")" : "발표 목록";
    list.replaceChildren(...presentations.map((presentation, index) => {
      const name = "발표 " + (index + 1);
      const item = node("fieldset", "rows-item");
      const remove = actionButton("삭제", "remove-button");
      remove.setAttribute("aria-label", name + " 삭제");
      remove.addEventListener("click", () => {
        presentations.splice(index, 1);
        renderPresentations();
        (list.children[Math.min(index, presentations.length - 1)]?.querySelector("input") ?? add).focus();
        setStatus("편집 중");
        updatePreview();
      });
      item.append(
        node("legend", "", name),
        field(presentation, "발표 제목", "title", { max: 180 }),
        field(presentation, "발표자", "presenter", { max: 115 }),
        remove,
      );
      return item;
    }));
  }

  add.addEventListener("click", () => {
    presentations.push({ title: "", presenter: "" });
    renderPresentations();
    list.lastElementChild?.querySelector("input")?.focus();
    setStatus("편집 중");
    updatePreview();
  });
  renderPresentations();
  fields.append(
    field(session, "발표 제목 정렬", "presentationAlignment", { options: ["왼쪽", "가운데"] }),
    field(session, "발표 제목 글자 크기 (px)", "presentationTitleSize", {
      type: "number", min: presentationTitleSizes.min, max: presentationTitleSizes.max,
      placeholder: String(presentationTitleSizes.default),
    }),
    add,
    list,
  );
  details.append(summary, fields);
  return details;
}

function editorRow(key, record, index) {
  const definition = definitions[key];
  const item = node("fieldset", "rows-item");
  const name = node("legend", "", definition.label + " " + (index + 1));
  item.append(name);
  if (key === "gallery") item.append(photoEditor(record, "활동 사진", galleryPhotoDataUrl));
  item.append(...definition.fields.map(([label, key, config]) => field(record, label, key, config)));
  if (key === "universities") item.append(researchProfileFields(record));
  if (key === "program") item.append(sessionPresentationsEditor(record));
  const remove = actionButton(key === "gallery" ? "항목 삭제" : "삭제", "remove-button");
  remove.setAttribute("aria-label", name.textContent + " 삭제");
  remove.addEventListener("click", () => {
    draft[key].splice(index, 1);
    renderRows(key, Math.min(index, draft[key].length - 1));
    setStatus("편집 중");
    updatePreview();
  });
  item.append(remove);
  return item;
}

function renderRows(key, focusIndex) {
  const group = byId(key + "-fields");
  group.replaceChildren(...draft[key].map((record, index) => editorRow(key, record, index)));
  if (focusIndex !== undefined) {
    const nextField = group.children[focusIndex]?.querySelector("input");
    (nextField ?? document.querySelector('[data-add="' + key + '"]'))?.focus();
  }
}

function highlightFields(value, area, options) {
  const fields = document.createElement("div");
  fields.className = "highlight-fields";
  fields.append(
    field(value, area + "에서 강조할 글자", "text", options),
    field(value, area + " 강조 색상", "color", { type: "color" }),
  );
  return fields;
}

function renderForm() {
  byId("event-fields").replaceChildren(
    field(draft, "행사명", "title", { max: 85, required: true }),
    field(draft, "첫 화면 큰 제목", "heroTitle", { max: 85, placeholder: "NEXT" }),
    highlightFields(draft.titleHighlight, "큰 제목", { max: 85, placeholder: "EX" }),
    field(draft, "첫 화면 부제", "heroSubtitle", { max: 180 }),
    highlightFields(draft.subtitleHighlight, "부제", { max: 180, rows: 2, placeholder: "N\nEx\nT" }),
    field(draft, "행사 회차", "edition", { max: 45, placeholder: "제1회 · 2027" }),
    field(draft, "행사 소개", "description", { max: 550, rows: 3 }),
    highlightFields(draft.descriptionHighlight, "행사 소개", { max: 550, rows: 2, placeholder: "동물 연구\n사람 연구" }),
    field(draft, "행사 일정", "date", { max: 90, required: true }),
    field(draft, "행사 장소", "venue", { max: 120, required: true }),
  );
  byId("registration-fields").replaceChildren(
    field(draft.registration, "참가 등록 마감일", "deadline", { max: 90 }),
    field(draft.registration, "참가 등록 링크", "url", { max: 1200, type: "url", placeholder: "https://…" }),
    field(draft.registration, "참가 등록 안내", "note", { max: 450, rows: 2 }),
    field(draft.abstract, "초록 제출 마감일", "deadline", { max: 90 }),
    field(draft.abstract, "초록 제출 링크", "url", { max: 1200, type: "url", placeholder: "https://…" }),
    field(draft.abstract, "초록 제출 안내", "note", { max: 450, rows: 2 }),
  );
  byId("contact-fields").replaceChildren(
    field(draft.contact, "운영진 이름", "name", { max: 100 }),
    field(draft.contact, "문의 이메일", "email", { max: 160, type: "email" }),
  );
  Object.keys(definitions).forEach((key) => renderRows(key));
}

function validatedDraft() {
  if (pendingPhotos) throw new Error("사진을 불러오는 중입니다. 완료되면 다시 시도해주세요.");
  return validateContent(draft);
}

function saveBody(content) {
  return JSON.stringify({ revision, content });
}

function galleryPhotoFits(record) {
  const candidate = { ...draft, gallery: [...draft.gallery, record] };
  let content;
  try {
    content = validateContent(candidate);
  } catch {
    // Photo selection is available while other form fields are incomplete.
    content = candidate;
  }
  return new Blob([saveBody(content)]).size <= maxContentBytes;
}

function getJson() {
  return JSON.stringify(validatedDraft(), null, 2) + "\n";
}

function exportContent() {
  try {
    const url = URL.createObjectURL(new Blob([getJson()], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "content.json";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("content.json 파일을 다운로드했습니다.");
  } catch (error) {
    setStatus(error.message, true);
  }
}

function githubEditorUrl() {
  const host = location.hostname.match(/^([a-z0-9][a-z0-9-]*)\.github\.io$/i);
  if (!host) return "";
  const owner = host[1];
  const sitePath = location.pathname.split("/").filter(Boolean);
  const isProject = sitePath.length > 1;
  const repository = isProject ? decodeURIComponent(sitePath[0]) : owner + ".github.io";
  if (!/^[a-z0-9_.-]+$/i.test(repository)) return "";
  return "https://github.com/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repository) + "/edit/main/content.json";
}

async function loadContent() {
  try {
    const next = await fetch(hosted ? "./content.json?editing=1" : "./content.json", { cache: "no-store" });
    if (!next.ok) throw new Error("행사 정보를 불러오지 못했습니다. 페이지를 새로고침해주세요.");
    const data = await next.json();
    if (hosted && typeof data.revision !== "string") throw new Error("저장 정보를 불러오지 못했습니다. 페이지를 새로고침해주세요.");
    draft = validateContent(hosted ? data.content : data);
    revision = hosted ? data.revision : undefined;
    renderForm();
    form.hidden = false;
    byId("editor-actions").hidden = false;
    if (hosted) {
      byId("mode-note").textContent = "입력하면 미리보기에서 확인할 수 있고, 저장하면 방문 화면에 적용됩니다.";
      saveButton.hidden = false;
    } else {
      const githubUrl = githubEditorUrl();
      byId("mode-note").textContent = githubUrl
        ? "편집한 JSON을 복사해 GitHub 편집 창에 붙여넣고 Commit changes를 누르세요."
        : "미리보기를 확인한 뒤 content.json을 내려받아 저장소에 업로드하세요.";
      if (githubUrl) {
        const link = byId("github-link");
        link.href = githubUrl;
        link.hidden = false;
        byId("copy-button").hidden = !navigator.clipboard;
      }
    }
    updatePreview();
  } catch (error) {
    byId("mode-note").textContent = "홈페이지 데이터를 열 수 없습니다.";
    setStatus(error.message, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!hosted || !draft || saveButton.disabled) return;
  let body;
  try {
    body = saveBody(validatedDraft());
    if (new Blob([body]).size > maxContentBytes) {
      throw new Error("사진을 포함한 전체 파일 크기가 저장 한도를 초과했습니다.");
    }
  } catch (error) {
    setStatus(error.message, true);
    return;
  }
  const snapshot = JSON.stringify(draft);
  saveButton.disabled = true;
  setStatus("저장 중");
  try {
    const response = await fetch("./content.json", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "저장에 실패했습니다.");
    revision = result.revision;
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("symposium-content");
      channel.postMessage("updated");
      channel.close();
    }
    setStatus(JSON.stringify(draft) === snapshot
      ? "저장했습니다. 방문 화면에 적용되었습니다."
      : "저장했습니다. 저장 중에 추가로 편집한 부분이 남아 있습니다.");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    saveButton.disabled = false;
  }
});

document.querySelectorAll("[data-add]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!draft) return;
    const key = button.dataset.add;
    if (key === "gallery") {
      galleryUploadInput.click();
      return;
    }
    const definition = definitions[key];
    if (definition.maximum !== undefined && draft[key].length >= definition.maximum) {
      setStatus("최대 " + definition.maximum + "개까지 추가할 수 있습니다.", true);
      return;
    }
    if (key === "universities") {
      const used = new Set(draft.universities.map(({ id }) => id));
      draft.universities.push({
        id: nextUniversityId("university", used),
        name: "",
        role: "",
        profile: emptyUniversityProfile(),
      });
    } else {
      draft[key].push({ ...definition.item });
    }
    renderRows(key, draft[key].length - 1);
    setStatus("편집 중");
    updatePreview();
  });
});

galleryUploadInput.addEventListener("change", async () => {
  const files = Array.from(galleryUploadInput.files ?? []);
  galleryUploadInput.value = "";
  if (!draft || !files.length || galleryUploadButton.disabled) return;

  const gallery = draft.gallery;
  const fields = byId("gallery-fields");
  const status = byId("gallery-upload-status");
  let added = 0;
  let unreadable = 0;
  let overLimit = 0;
  pendingPhotos++;
  galleryUploadButton.disabled = true;
  setStatus("사진 " + files.length + "장을 불러오는 중입니다.", false, status);
  try {
    for (const file of files) {
      if (draft.gallery !== gallery) return;
      let photo;
      try {
        photo = await galleryPhotoDataUrl(file);
      } catch {
        unreadable++;
        continue;
      }
      if (draft.gallery !== gallery) return;
      const record = { photo, title: "", caption: "" };
      if (hosted && !galleryPhotoFits(record)) {
        overLimit++;
        continue;
      }
      fields.append(editorRow("gallery", record, gallery.length));
      gallery.push(record);
      added++;
    }
    if (draft.gallery !== gallery) return;
    if (added) updatePreview();
    const messages = [added ? "사진 " + added + "장을 추가했습니다." : "추가된 사진이 없습니다."];
    if (unreadable) messages.push("처리하지 못한 파일이 " + unreadable + "개 있습니다.");
    if (overLimit) messages.push("저장 한도를 넘어 " + overLimit + "장을 추가하지 못했습니다.");
    setStatus(messages.join(" "), Boolean(unreadable || overLimit), status);
  } finally {
    pendingPhotos--;
    galleryUploadButton.disabled = false;
    if (draft.gallery !== gallery) status.hidden = true;
    if (document.activeElement === document.body) galleryUploadButton.focus();
  }
});

document.querySelectorAll("[data-size]").forEach((button) => {
  button.addEventListener("click", () => {
    byId("preview-stage").dataset.size = button.dataset.size;
    document.querySelectorAll("[data-size]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  });
});

byId("preview-home").addEventListener("click", () => showPreview("./"));
const importInput = byId("import-input");
byId("import-button").addEventListener("click", () => importInput.click());
importInput.addEventListener("change", async () => {
  const file = importInput.files?.[0];
  if (!file) return;
  try {
    draft = validateContent(JSON.parse(await file.text()));
    renderForm();
    updatePreview();
    setStatus(hosted ? "파일을 불러왔습니다. 저장하고 적용을 눌러주세요." : "파일을 불러왔습니다.");
  } catch (error) {
    setStatus(error instanceof SyntaxError ? "content.json 파일의 형식을 확인해주세요." : error.message, true);
  } finally {
    importInput.value = "";
  }
});
byId("export-button").addEventListener("click", exportContent);
byId("copy-button").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(getJson());
    setStatus("JSON을 복사했습니다. GitHub 편집 창에서 기존 내용을 교체해주세요.");
  } catch (error) {
    setStatus(error.message || "복사할 수 없습니다. 다운로드를 사용해주세요.", true);
  }
});
previewFrame.addEventListener("load", updatePreview);
window.addEventListener("message", (event) => {
  if (event.origin !== location.origin || event.source !== previewFrame.contentWindow || event.data?.type !== "symposium-preview-ready") return;
  previewSchool = typeof event.data.schoolId === "string" ? event.data.schoolId : "";
  updatePreview();
});

loadContent();
