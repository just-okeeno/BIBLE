const PLATFORMS = ["Instagram", "TikTok", "Facebook", "WhatsApp", "X", "YouTube"];
const RATIOS = [
  { label: "1:1", w: 1, h: 1 },
  { label: "4:5", w: 4, h: 5 },
  { label: "9:16", w: 9, h: 16 },
  { label: "16:9", w: 16, h: 9 }
];

const LAUNCHERS = [
  { name: "📸 Instagram", desc: "Feed, Stories & Reels", url: "https://www.instagram.com/" },
  { name: "🎵 TikTok", desc: "Upload video", url: "https://www.tiktok.com/upload" },
  { name: "👥 Facebook", desc: "Post to profile or page", url: "https://www.facebook.com/" },
  { name: "💬 WhatsApp", desc: "Status & chats", url: "https://web.whatsapp.com/" },
  { name: "🐦 X", desc: "Compose post", url: "https://x.com/compose/post" },
  { name: "▶️ YouTube", desc: "Upload video", url: "https://www.youtube.com/upload" }
];

const $ = (id) => document.getElementById(id);
const urlCache = new Map();

let db;
let posts = [];
let media = [];
let editing = null;
let cropState = null;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("creatorhub", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("media", { keyPath: "id" });
      req.result.createObjectStore("posts", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => resolve(out && out.result);
    t.onerror = () => reject(t.error);
  });
}

const dbPut = (store, val) => tx(store, "readwrite", (s) => s.put(val));
const dbDel = (store, id) => tx(store, "readwrite", (s) => s.delete(id));
const dbAll = (store) => tx(store, "readonly", (s) => s.getAll());

function objectUrl(item) {
  if (!urlCache.has(item.id)) urlCache.set(item.id, URL.createObjectURL(item.blob));
  return urlCache.get(item.id);
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  });
  children.forEach((c) => node.appendChild(c));
  return node;
}

function makeThumb(item, cls = "thumb") {
  if (item.type.startsWith("video/")) {
    return el("video", { class: cls, src: objectUrl(item), muted: "", preload: "metadata" });
  }
  return el("img", { class: cls, src: objectUrl(item), alt: item.name });
}

function showTab(name) {
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  ["posts", "library", "launch"].forEach((t) => {
    $("tab" + t[0].toUpperCase() + t.slice(1)).classList.toggle("hidden", t !== name);
  });
  if (name === "posts") renderPosts();
  if (name === "library") renderLibrary();
}

document.querySelectorAll(".tab").forEach((t) =>
  t.addEventListener("click", () => showTab(t.dataset.tab))
);

function renderPosts() {
  const wrap = $("posts");
  wrap.innerHTML = "";
  if (!posts.length) {
    wrap.appendChild(el("p", { class: "hint", text: "No posts yet — create one, attach media, crop it for each format, and tick platforms off as you post." }));
    return;
  }
  posts.forEach((post) => {
    const done = PLATFORMS.filter((p) => post.platforms[p]).length;
    const chips = el("div", { class: "platform-row" });
    PLATFORMS.forEach((p) => {
      chips.appendChild(el("span", {
        class: "chip" + (post.platforms[p] ? " done" : ""),
        text: (post.platforms[p] ? "✅ " : "⬜ ") + p,
        onclick: async () => {
          post.platforms[p] = !post.platforms[p];
          await dbPut("posts", post);
          renderPosts();
        }
      }));
    });
    const strip = el("div", { class: "thumb-strip" });
    post.mediaIds.forEach((id) => {
      const item = media.find((m) => m.id === id);
      if (item) strip.appendChild(makeThumb(item));
    });
    (post.crops || []).forEach((c) => {
      const cropItem = { id: "crop_" + c.id, blob: c.blob, type: "image/jpeg", name: c.ratio };
      strip.appendChild(makeThumb(cropItem));
    });
    const card = el("div", { class: "post-card" },
      el("h4", { text: post.title || "Untitled post" }),
      post.caption ? el("div", { class: "post-caption", text: post.caption + (post.hashtags ? "\n\n" + post.hashtags : "") }) : "",
      el("div", { class: "progress-label", text: `Posted: ${done}/${PLATFORMS.length}` }),
      chips,
      strip,
      el("div", { class: "row" },
        el("button", { class: "btn", text: "✏️ Edit", onclick: () => openComposer(post) }),
        el("button", {
          class: "btn", text: "📋 Copy caption",
          onclick: () => copyText([post.caption, post.hashtags].filter(Boolean).join("\n\n"))
        }),
        el("button", {
          class: "btn danger", text: "🗑️ Delete",
          onclick: async () => {
            if (!confirm("Delete this post?")) return;
            await dbDel("posts", post.id);
            posts = posts.filter((p) => p.id !== post.id);
            renderPosts();
          }
        })
      )
    );
    wrap.appendChild(card);
  });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch {
    const ta = el("textarea", { style: "position:fixed;opacity:0" });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    toast("Copied to clipboard");
  }
}

function toast(msg) {
  const t = el("div", {
    style: "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#7bc96f;color:#1a1a2e;font-weight:bold;padding:10px 20px;border-radius:10px;z-index:99",
    text: msg
  });
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}

function openComposer(post) {
  editing = post ? JSON.parse(JSON.stringify({ ...post })) : {
    id: null, title: "", caption: "", hashtags: "", mediaIds: [], crops: [],
    platforms: Object.fromEntries(PLATFORMS.map((p) => [p, false])), createdAt: Date.now()
  };
  $("postList").classList.add("hidden");
  $("composer").classList.remove("hidden");
  $("postTitle").value = editing.title;
  $("postCaption").value = editing.caption;
  $("postTags").value = editing.hashtags;
  renderAttached();
}

function closeComposer() {
  editing = null;
  $("composer").classList.add("hidden");
  $("postList").classList.remove("hidden");
  renderPosts();
}

$("backBtn").addEventListener("click", closeComposer);
$("newPostBtn").addEventListener("click", () => openComposer(null));

$("saveBtn").addEventListener("click", async () => {
  if (!editing) return;
  editing.title = $("postTitle").value.trim();
  editing.caption = $("postCaption").value;
  editing.hashtags = $("postTags").value.trim();
  if (!editing.id) {
    editing.id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    posts.unshift(editing);
  } else {
    const i = posts.findIndex((p) => p.id === editing.id);
    if (i >= 0) posts[i] = editing;
  }
  await dbPut("posts", editing);
  toast("Saved");
  closeComposer();
});

$("uploadInput").addEventListener("change", async (e) => {
  await addFiles(e.target.files, true);
  e.target.value = "";
});

$("libUpload").addEventListener("change", async (e) => {
  await addFiles(e.target.files, false);
  e.target.value = "";
});

async function addFiles(files, attach) {
  for (const file of files) {
    const item = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      name: file.name,
      type: file.type,
      blob: file,
      createdAt: Date.now()
    };
    await dbPut("media", item);
    media.push(item);
    if (attach && editing) editing.mediaIds.push(item.id);
  }
  if (attach && editing) renderAttached(); else renderLibrary();
}

function renderAttached() {
  const wrap = $("attachedMedia");
  wrap.innerHTML = "";
  if (!editing.mediaIds.length) {
    wrap.appendChild(el("p", { class: "hint", text: "No media attached yet." }));
    return;
  }
  editing.mediaIds.forEach((id) => {
    const item = media.find((m) => m.id === id);
    if (!item) return;
    const crops = (editing.crops || []).filter((c) => c.mediaId === id);
    const chipRow = el("div", { class: "crop-chips" });
    crops.forEach((c) => {
      chipRow.appendChild(el("span", {
        class: "chip done",
        text: "✂️ " + c.ratio + " ✕",
        title: "Remove this crop",
        onclick: () => {
          editing.crops = editing.crops.filter((x) => x.id !== c.id);
          chipRow.remove();
        }
      }));
    });
    const head = el("div", { class: "media-head" },
      makeThumb(item),
      el("span", { class: "media-name", text: item.name }),
      item.type.startsWith("image/") ? el("button", { class: "btn", text: "✂️ Crop", onclick: () => openCropper(id) }) : "",
      el("button", {
        class: "btn danger", text: "Remove",
        onclick: () => {
          editing.mediaIds = editing.mediaIds.filter((x) => x !== id);
          editing.crops = (editing.crops || []).filter((c) => c.mediaId !== id);
          renderAttached();
        }
      })
    );
    const box = el("div", { class: "media-item" }, head);
    if (crops.length) box.appendChild(chipRow);
    wrap.appendChild(box);
  });
}

$("pickBtn").addEventListener("click", () => {
  const box = $("modalBox");
  box.innerHTML = "";
  box.appendChild(el("h3", { text: "Pick from library" }));
  const grid = el("div", { class: "pick-grid" });
  if (!media.length) grid.appendChild(el("p", { class: "hint", text: "Library is empty — upload files first." }));
  media.forEach((item) => {
    const t = makeThumb(item);
    t.title = item.name;
    t.addEventListener("click", () => {
      if (!editing.mediaIds.includes(item.id)) editing.mediaIds.push(item.id);
      closeModal();
      renderAttached();
    });
    grid.appendChild(t);
  });
  box.appendChild(grid);
  box.appendChild(el("div", { class: "row" },
    el("button", { class: "btn", text: "Cancel", onclick: closeModal })
  ));
  openModal();
});

function openModal() { $("modal").classList.remove("hidden"); }
function closeModal() { $("modal").classList.add("hidden"); cropState = null; }
$("modal").addEventListener("click", (e) => { if (e.target === $("modal")) closeModal(); });

function renderLibrary() {
  const grid = $("libraryGrid");
  grid.innerHTML = "";
  if (!media.length) {
    grid.appendChild(el("p", { class: "hint", text: "Library is empty. Upload photos and videos — they stay on this device." }));
    return;
  }
  media.forEach((item) => {
    const box = el("div", { class: "lib-item" }, makeThumb(item));
    box.appendChild(el("button", {
      class: "lib-del", text: "✕",
      title: "Delete from library",
      onclick: async () => {
        if (!confirm("Delete " + item.name + " from the library?")) return;
        if (urlCache.has(item.id)) { URL.revokeObjectURL(urlCache.get(item.id)); urlCache.delete(item.id); }
        await dbDel("media", item.id);
        media = media.filter((m) => m.id !== item.id);
        renderLibrary();
      }
    }));
    grid.appendChild(box);
  });
}

function openCropper(mediaId) {
  const item = media.find((m) => m.id === mediaId);
  if (!item) return;
  const box = $("modalBox");
  box.innerHTML = "";

  const canvas = el("canvas", { id: "cropCanvas", width: "300", height: "300" });
  const slider = el("input", { type: "range", min: "1", max: "4", step: "0.02", value: "1" });
  const img = new Image();
  img.src = objectUrl(item);

  cropState = { item, img, scale: 1, panX: 0, panY: 0, ratio: RATIOS[0], dragging: false, lastX: 0, lastY: 0, canvas };

  const ratioRow = el("div", { class: "ratio-row" });
  RATIOS.forEach((r) => {
    const btn = el("button", {
      class: "ratio-btn" + (r.label === RATIOS[0].label ? " active" : ""),
      text: r.label,
      onclick: () => {
        cropState.ratio = r;
        ratioRow.querySelectorAll(".ratio-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        resizeCropCanvas();
      }
    });
    ratioRow.appendChild(btn);
  });

  function resizeCropCanvas() {
    const { ratio } = cropState;
    const w = 300;
    const h = Math.round((300 * ratio.h) / ratio.w);
    canvas.width = w;
    canvas.height = h;
    draw();
  }

  function draw() {
    const ctx = canvas.getContext("2d");
    const cw = canvas.width, ch = canvas.height;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cw, ch);
    if (!img.complete || !img.naturalWidth) return;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const cover = Math.max(cw / iw, ch / ih);
    const ds = cover * cropState.scale;
    let dx = (cw - iw * ds) / 2 + cropState.panX;
    let dy = (ch - ih * ds) / 2 + cropState.panY;
    if (dx > 0) { cropState.panX -= dx; dx = 0; }
    if (dy > 0) { cropState.panY -= dy; dy = 0; }
    if (dx + iw * ds < cw) { cropState.panX += cw - (dx + iw * ds); dx = cw - iw * ds; }
    if (dy + ih * ds < ch) { cropState.panY += ch - (dy + ih * ds); dy = ch - ih * ds; }
    ctx.drawImage(img, dx, dy, iw * ds, ih * ds);
  }

  img.onload = resizeCropCanvas;

  slider.addEventListener("input", () => {
    cropState.scale = parseFloat(slider.value);
    draw();
  });

  canvas.addEventListener("pointerdown", (e) => {
    cropState.dragging = true;
    cropState.lastX = e.clientX;
    cropState.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!cropState.dragging) return;
    cropState.panX += e.clientX - cropState.lastX;
    cropState.panY += e.clientY - cropState.lastY;
    cropState.lastX = e.clientX;
    cropState.lastY = e.clientY;
    draw();
  });
  canvas.addEventListener("pointerup", () => {
    cropState.dragging = false;
    canvas.style.cursor = "grab";
  });

  box.appendChild(el("h3", { text: "Crop — " + item.name }));
  box.appendChild(ratioRow);
  box.appendChild(canvas);
  box.appendChild(el("div", { class: "crop-controls" }, el("p", { class: "hint", text: "Zoom" }), slider));
  box.appendChild(el("p", { class: "hint", text: "Drag the image to reposition." }));
  box.appendChild(el("div", { class: "row" },
    el("button", {
      class: "btn primary", text: "✅ Save crop",
      onclick: () => saveCrop()
    }),
    el("button", { class: "btn", text: "Cancel", onclick: closeModal })
  ));

  async function saveCrop() {
    const { ratio } = cropState;
    const cw = canvas.width, ch = canvas.height;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw) return;
    const cover = Math.max(cw / iw, ch / ih);
    const ds = cover * cropState.scale;
    const dx = (cw - iw * ds) / 2 + cropState.panX;
    const dy = (ch - ih * ds) / 2 + cropState.panY;
    const outW = Math.min(1080, Math.round(iw * ds));
    const outH = Math.round((outW * ch) / cw);
    const out = document.createElement("canvas");
    out.width = outW;
    out.height = outH;
    out.getContext("2d").drawImage(img, -dx * (outW / cw), -dy * (outW / cw), iw * ds * (outW / cw), ih * ds * (outW / cw));
    const blob = await new Promise((res) => out.toBlob(res, "image/jpeg", 0.9));
    if (!editing.crops) editing.crops = [];
    editing.crops.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      mediaId: mediaId,
      ratio: ratio.label,
      blob
    });
    closeModal();
    renderAttached();
  }

  openModal();
}

function renderLaunch() {
  const wrap = $("launchers");
  wrap.innerHTML = "";
  LAUNCHERS.forEach((l) => {
    wrap.appendChild(el("a", { class: "launcher", href: l.url, target: "_blank", rel: "noopener" },
      el("span", { text: l.name }),
      el("small", { text: l.desc })
    ));
  });
}

async function init() {
  db = await openDB();
  media = (await dbAll("media")).sort((a, b) => b.createdAt - a.createdAt);
  posts = (await dbAll("posts")).sort((a, b) => b.createdAt - a.createdAt);
  renderLaunch();
  renderPosts();
  renderLibrary();
}

init();
