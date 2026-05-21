const views = {
  home: document.getElementById("homeView"),
  dashboard: document.getElementById("dashboardView"),
  setup: document.getElementById("setupView"),
  details: document.getElementById("detailsView"),
  gallery: document.getElementById("galleryView"),
  insights: document.getElementById("insightsView"),
  settings: document.getElementById("settingsView"),
  help: document.getElementById("helpView"),
};

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);

const backButton = document.getElementById("backButton");
const scoreText = document.getElementById("scoreText");
const progressFill = document.getElementById("progressFill");
const emptyState = document.getElementById("emptyState");
const creativeGrid = document.getElementById("creativeGrid");
const modalBackdrop = document.getElementById("modalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const projectNameInput = document.getElementById("projectName");
const projectLinkInput = document.getElementById("projectLink");
const toast = document.getElementById("toast");
const creativeDrawerBackdrop = document.getElementById("creativeDrawerBackdrop");
const creativeDrawerTitle = document.getElementById("creativeDrawerTitle");
const creativeDrawerClose = document.getElementById("creativeDrawerClose");
const drawerArtwork = document.getElementById("drawerArtwork");
const creativePrompt = document.getElementById("creativePrompt");
const promptLabel = document.getElementById("promptLabel");
const generateWithAi = document.getElementById("generateWithAi");
const reasoningToggle = document.getElementById("reasoningToggle");
const reasoningList = document.getElementById("reasoningList");
const libraryTitle = document.querySelector(".library-panel .panel-head h2");
const createNewButton = document.getElementById("createNew");
const categoryRow = document.querySelector(".category-row");
const navItems = document.querySelectorAll(".nav-item");
const themeOptions = document.querySelectorAll(".theme-option");

let currentView = "home";
let projectComplete = false;
let creativesGenerated = false;
let apiOnline = false;
let toastTimer;
let activeContentType = "creatives";
let drawerMode = "create";
let lastSelectedCard = null;
const storedTheme = localStorage.getItem("contentFoundryTheme") || "light";
document.body.dataset.theme = storedTheme;

const moduleLibrary = {
  creatives: {
    title: "Digital Creatives",
    cta: "Create Creative",
    prompt: "Create a luxury real estate launch creative with modern architecture, elegant typography, and premium feel.",
  },
  brochure: {
    title: "Digital Brochures",
    cta: "Create Brochure",
    prompt: "Create a premium brochure cover for Ekaanta with project highlights, amenities, and a calm luxury tone.",
  },
  video: {
    title: "Digital Videos",
    cta: "Create Video",
    prompt: "Create a short video concept for Ekaanta with location benefits, calm transitions, and a strong book-a-visit CTA.",
  },
  immersive: {
    title: "Immersive Experiences",
    cta: "Create Experience",
    prompt: "Create an immersive experience concept for Ekaanta with lobby, amenities, and night-view journey moments.",
    hideCategories: true,
  },
  tour: {
    title: "Virtual Tours",
    cta: "Create Tour",
    prompt: "Create a virtual tour brief for Ekaanta with room-by-room highlights and guided CTA moments.",
    hideCategories: true,
  },
};

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 1800);
}

function setDrawerPlaceholder(state = "idle") {
  drawerArtwork.className = `drawer-artwork placeholder ${state === "loading" ? "loading" : ""}`;
  drawerArtwork.innerHTML = `<span class="sparkle"></span>`;
}

function renderDrawerArtwork(card) {
  const clone = card.cloneNode(true);
  clone.querySelectorAll("button").forEach((button) => button.remove());
  clone.removeAttribute("tabindex");
  clone.classList.add("drawer-card-preview");
  drawerArtwork.className = "drawer-artwork filled";
  drawerArtwork.innerHTML = "";
  drawerArtwork.appendChild(clone);
}

function openCreativeDrawer({ mode = "create", card = null, title = "" } = {}) {
  drawerMode = mode;
  lastSelectedCard = card;
  const module = moduleLibrary[activeContentType] || moduleLibrary.creatives;
  creativeDrawerTitle.textContent = mode === "edit" ? "Edit Creative" : module.cta;
  promptLabel.textContent = mode === "edit" ? "Regenerate Creative" : "Describe what you want";
  creativePrompt.value = mode === "edit"
    ? `Create a variant of ${title || "this creative"} with richer architecture, elegant typography, and premium feel.`
    : module.prompt;
  generateWithAi.disabled = false;
  generateWithAi.innerHTML = `<span class="wand"></span> Generate with AI`;
  if (card) renderDrawerArtwork(card);
  else setDrawerPlaceholder();
  creativeDrawerBackdrop.classList.remove("hidden");
  document.querySelector(".creative-drawer")?.scrollTo({ top: 0, left: 0, behavior: "instant" });
  showToast(mode === "edit" ? `${title} opened for editing.` : `${module.cta} opened.`);
}

function closeCreativeDrawer() {
  creativeDrawerBackdrop.classList.add("hidden");
}

async function generateDrawerCreative() {
  generateWithAi.disabled = true;
  generateWithAi.innerHTML = `<span class="mini-loader"></span> Generating`;
  setDrawerPlaceholder("loading");
  await new Promise((resolve) => setTimeout(resolve, 850));
  creativesGenerated = true;
  updateDashboard();
  const resultCard = lastSelectedCard || document.querySelector(".creative-card.elite-card") || document.querySelector(".creative-card");
  if (resultCard) renderDrawerArtwork(resultCard);
  generateWithAi.disabled = false;
  generateWithAi.innerHTML = `<span class="wand"></span> Generate with AI`;
  showToast("Creative generated and ready to edit.");
}

function selectModule(type) {
  activeContentType = type || "creatives";
  const module = moduleLibrary[activeContentType] || moduleLibrary.creatives;
  if (libraryTitle) libraryTitle.textContent = module.title;
  if (createNewButton) createNewButton.textContent = module.cta;
  categoryRow?.classList.toggle("hidden", Boolean(module.hideCategories));
}

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json();
}

async function loadBackendState() {
  try {
    const [project, creativeResponse] = await Promise.all([
      apiRequest("/api/project"),
      apiRequest("/api/creatives"),
    ]);
    apiOnline = true;
    projectComplete = project.completion_score === 100 || project.status === "ready";
    creativesGenerated = creativeResponse.count > 0;
    if (projectNameInput) projectNameInput.value = project.name || "";
    if (projectLinkInput) projectLinkInput.value = project.link || "";
    updateDashboard();
  } catch (error) {
    apiOnline = false;
    updateDashboard();
  }
}

function showView(name) {
  if (!views[name]) return;
  currentView = name;
  Object.entries(views).forEach(([key, node]) => {
    if (!node) return;
    node.classList.toggle("active", key === name);
  });
  document.body.dataset.view = name;
  backButton?.classList.toggle("hidden", ["home", "dashboard", "gallery", "insights", "settings", "help"].includes(name));
  navItems.forEach((item) => {
    const target = item.dataset.viewTarget;
    item.classList.toggle("active", target === name);
  });
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
}

function setTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem("contentFoundryTheme", theme);
  themeOptions.forEach((button) => {
    button.classList.toggle("active", button.dataset.themeOption === theme);
  });
  showToast(`${theme === "dark" ? "Dark" : "Light"} theme applied.`);
}

function updateDashboard() {
  const score = projectComplete ? 100 : 0;
  scoreText.innerHTML = `${score}<span>/100</span>`;
  progressFill.style.width = projectComplete ? "100%" : "1%";
  emptyState.classList.toggle("hidden", creativesGenerated);
  creativeGrid.classList.toggle("hidden", !creativesGenerated);
}

function completeProject() {
  projectComplete = true;
  creativesGenerated = true;
  updateDashboard();
  showView("dashboard");
  showToast("Project DNA saved. Creative library is ready.");
}

async function completeProjectFromForm() {
  const payload = {
    projectName: projectNameInput?.value.trim(),
    projectLink: projectLinkInput?.value.trim(),
  };
  if (!apiOnline) {
    completeProject();
    return;
  }
  await apiRequest("/api/project/setup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  await apiRequest("/api/creatives/generate", {
    method: "POST",
    body: JSON.stringify({ category: "Awareness" }),
  });
  completeProject();
}

async function generateCreatives() {
  if (apiOnline) {
    await apiRequest("/api/creatives/generate", {
      method: "POST",
      body: JSON.stringify({ category: document.querySelector(".category.active")?.textContent.trim() }),
    });
  }
  creativesGenerated = true;
  updateDashboard();
  showToast("Generated awareness creatives from your project DNA.");
}

document.getElementById("startSetup").addEventListener("click", () => showView("setup"));
document.getElementById("heroStartSetup")?.addEventListener("click", () => showView("setup"));
document.getElementById("emptyGo").addEventListener("click", () => showView(projectComplete ? "dashboard" : "setup"));
createNewButton.addEventListener("click", () => openCreativeDrawer({ mode: "create" }));
document.getElementById("homeStartCreating").addEventListener("click", () => showView("dashboard"));
document.getElementById("homeExploreCampaigns").addEventListener("click", () => showView("gallery"));
document.getElementById("homeWatchDemo").addEventListener("click", () => showToast("AI demo preview is coming soon."));
document.getElementById("galleryBack").addEventListener("click", () => showView("dashboard"));
document.getElementById("uploadImages").addEventListener("click", () => showToast("Upload images panel opened."));

navItems.forEach((item) => {
  item.addEventListener("click", () => {
    const target = item.dataset.viewTarget;
    if (views[target]) showView(target);
  });
});

themeOptions.forEach((button) => {
  button.classList.toggle("active", button.dataset.themeOption === storedTheme);
  button.addEventListener("click", () => setTheme(button.dataset.themeOption));
});

document.getElementById("cancelSetup").addEventListener("click", () => showView("dashboard"));
document.getElementById("fetchButton").addEventListener("click", async () => {
  if (apiOnline) {
    await apiRequest("/api/project/setup", {
      method: "POST",
      body: JSON.stringify({
        projectName: projectNameInput?.value.trim(),
        projectLink: projectLinkInput?.value.trim(),
      }),
    });
  }
  showView("details");
  showToast("Fetched project details for review.");
});
document.getElementById("cancelDetails").addEventListener("click", () => showView("setup"));
document.getElementById("saveNext").addEventListener("click", completeProjectFromForm);

backButton.addEventListener("click", () => {
  if (currentView === "details") showView("setup");
  else showView("dashboard");
});

document.querySelectorAll(".inline-edit").forEach((button) => {
  button.addEventListener("click", () => {
    const titles = {
      rera: "RERA Number",
      qr: "OR Code",
      tagline: "Tagline",
      address: "Address",
      brief: "Project Brief",
      logo: "Logo",
      font: "Brand Font",
      values: "Brand Values",
      colors: "Project Brand Colors",
      aesthetic: "Brand Aesthetic",
    };
    modalTitle.textContent = titles[button.dataset.modal] || "Logo";
    modalBackdrop.classList.remove("hidden");
    showToast(`${modalTitle.textContent} editor opened.`);
  });
});

document.getElementById("closeModal").addEventListener("click", () => modalBackdrop.classList.add("hidden"));
document.getElementById("modalSave").addEventListener("click", () => {
  modalBackdrop.classList.add("hidden");
  showToast("Brand asset saved.");
});
modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) modalBackdrop.classList.add("hidden");
});

creativeDrawerClose.addEventListener("click", closeCreativeDrawer);
creativeDrawerBackdrop.addEventListener("click", (event) => {
  if (event.target === creativeDrawerBackdrop) closeCreativeDrawer();
});
generateWithAi.addEventListener("click", generateDrawerCreative);
reasoningToggle.addEventListener("click", () => {
  const collapsed = reasoningList.classList.toggle("hidden");
  reasoningToggle.setAttribute("aria-expanded", String(!collapsed));
});

document.querySelectorAll(".creative-card").forEach((card) => {
  card.addEventListener("click", () => {
    openCreativeDrawer({ mode: "edit", card, title: card.dataset.title });
  });
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter") openCreativeDrawer({ mode: "edit", card, title: card.dataset.title });
  });
});

document.querySelectorAll(".category").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    showToast(`${button.textContent.trim()} selected.`);
  });
});

document.querySelectorAll(".module-tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".module-tab").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    selectModule(button.dataset.contentType);
    showToast(`${button.textContent.trim()} selected.`);
  });
});

document.querySelectorAll(".quick-actions button").forEach((button) => {
  button.addEventListener("click", () => showToast(`${button.textContent.trim()} added to creative setup.`));
});

loadBackendState();
