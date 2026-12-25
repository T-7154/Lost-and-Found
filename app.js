const CATEGORIES = ["Electronics", "ID / cards", "Books", "Keys", "Clothing", "Other"];
const $ = (id) => document.getElementById(id);
const form = $("form");
let items = [];
let user = null;
let db = null;

for (const c of CATEGORIES) {
  form.category.add(new Option(c, c));
  $("fCat").add(new Option(c, c));
}

// ---------- Data ----------
function loadLocal() {
  try { return JSON.parse(localStorage.getItem("items")) || []; }
  catch { return []; }
}
function saveLocal(list) {
  localStorage.setItem("items", JSON.stringify(list));
  items = list;
  render();
}

if (FIREBASE_CONFIG) {
  firebase.initializeApp(FIREBASE_CONFIG);
  db = firebase.firestore();
  let stop = null;
  $("authBtn").hidden = false;
  $("authBtn").onclick = () =>
    user ? firebase.auth().signOut()
         : firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider())
             .catch((e) => ($("mode").textContent = e.message));
  firebase.auth().onAuthStateChanged((u) => {
    user = u;
    $("authBtn").textContent = u ? "Sign out" : "Sign in with Google";
    $("mode").textContent = u ? u.displayName : "Sign in to view and post";
    if (stop) stop();
    stop = null;
    items = [];
    render();
    if (u) {
      stop = db.collection("items").orderBy("created", "desc").onSnapshot(
        (snap) => { items = snap.docs.map((d) => ({ id: d.id, ...d.data() })); render(); },
        (e) => ($("mode").textContent = e.message)
      );
    }
  });
} else {
  $("mode").textContent = "Demo mode: saved in this browser only";
  items = loadLocal();
}

// ---------- Photo: shrink it so it stays small enough to store ----------
async function shrink(file) {
  if (!file) return "";
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

form.onsubmit = async (event) => {
  event.preventDefault();
  if (db && !user) return ($("msg").textContent = "Please sign in first.");
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(form));
    data.photo = await shrink(form.photo.files[0]);
    data.created = Date.now();
    data.owner = user ? user.uid : "demo";
    if (db) await db.collection("items").add(data);
    else saveLocal([{ id: String(data.created), ...data }, ...items]);
    form.reset();
    $("msg").textContent = "Item posted.";
  } catch (e) {
    $("msg").textContent = "Could not post: " + e.message;
  }
  button.disabled = false;
};

async function remove(id) {
  if (!confirm("Remove this post?")) return;
  if (db) await db.collection("items").doc(id).delete();
  else saveLocal(items.filter((i) => i.id !== id));
}

// ---------- Smart match: compare keywords using Sets ----------
const words = (i) =>
  new Set(`${i.title} ${i.details} ${i.place}`.toLowerCase().split(/\W+/).filter((w) => w.length > 2));

function bestMatch(item) {
  const mine = words(item);
  let best = null, bestScore = 1; // need at least 2 shared words
  for (const other of items) {
    if (other.type === item.type || other.category !== item.category) continue;
    const score = [...words(other)].filter((w) => mine.has(w)).length;
    if (score > bestScore) { best = other; bestScore = score; }
  }
  return best;
}

// ---------- Screen ----------
// textContent (not innerHTML) stops users from injecting code into the page.
function el(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}

function render() {
  const q = $("q").value.toLowerCase();
  const shown = items.filter((i) =>
    (!$("fType").value || i.type === $("fType").value) &&
    (!$("fCat").value || i.category === $("fCat").value) &&
    `${i.title} ${i.details} ${i.place}`.toLowerCase().includes(q));

  $("list").replaceChildren();
  if (!shown.length) el("p", "No items to show yet.", $("list"));

  for (const i of shown) {
    const card = el("article", "", $("list"));
    card.className = i.type;
    if (i.photo) { const img = el("img", "", card); img.src = i.photo; img.alt = i.title; }
    el("h3", `${i.type === "lost" ? "Lost" : "Found"}: ${i.title}`, card);
    el("p", `${i.category}, ${i.place}, ${i.date}`, card);
    el("p", i.details, card);
    el("p", "Contact: " + i.contact, card);
    const m = bestMatch(i);
    if (m) el("p", `Possible match: ${m.title} (${m.place}), contact ${m.contact}`, card).className = "match";
    if (!db || (user && i.owner === user.uid)) el("button", "Remove post", card).onclick = () => remove(i.id);
  }
}

for (const id of ["q", "fType", "fCat"]) $(id).oninput = render;
render();
