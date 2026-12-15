import {starter,address,roomsFor,locationOf,buildLayout,roof,scene} from "./house.js"
let currentRoom=""
import {groups,labels,names,has,matches,editorLabels,key as labelKey} from "./organize.js"
let filters={}
import {sanmin,catalogues,coverRank} from "./catalogues.js"
import {ranker,matchesISBN} from "./search.js";
import {liveShelf} from "./social.js"
import {makeWorkbook} from "./workbook.js"
import {tracker,progress,stats,recommend,activity,recordUpdate} from "./journal.js"
let live=null
import {syncShelf} from "./sync.js";
import {boundaryCat} from "./cat.js";
import img0 from "./416840704.jpg";
import img1 from "./431669987.jpg";
import img2 from "./416840675.jpg";
import img3 from "./rain.jpg";
import img4 from "./9780156012195.jpg";
import img5 from "./9780375704024.jpg";
import img6 from "./9780765382030.jpg";
import img7 from "./9781455563937.jpg";
import img8 from "./9781984822178.jpg";
import tanizakiCover from "./9789620455988.jpg";
import tongCover from "./957587045X.jpg";
import kyotoCover from "./9787513331234.jpg"
const bundled={"9787513331234.jpg":kyotoCover,"9789620455988.jpg":tanizakiCover,"957587045X.jpg":tongCover,"416840704.jpg":img0,"431669987.jpg":img1,"416840675.jpg":img2,"rain.jpg":img3,"9780156012195.jpg":img4,"9780375704024.jpg":img5,"9780765382030.jpg":img6,"9781455563937.jpg":img7,"9781984822178.jpg":img8};
import {work,works,display,product,importBook,original,japanese,jpCode} from "./imports.js";
import { chinese, normal, editions, subject, enrich } from "./chinese.js";
import { account } from "./account.js";
let prefix = "";
import { startCamera, stopCamera } from "./camera.js";
import {
  createIcons,
  BookOpen,
  Share2,
  Settings2,
  Search,
  ScanBarcode,
  Plus,
} from "lucide";
import { deflateSync, inflateSync, strToU8, strFromU8 } from "fflate";
createIcons({
  icons: { BookOpen, Share2, Settings2, Search, ScanBarcode, Plus },
});
const $ = (s) => document.querySelector(s),
  out = $("#content"),
  input = $("#search input"),
  dlg = $("dialog"),
  E = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
const statuses = ["All books", "Reading", "Want to read", "Finished", "Unread", "Abandoned"],
  data = new Proxy(
    {},
    {
      get: (_, key) => localStorage.getItem(prefix + key),
      set: (_, key, value) => {
        localStorage.setItem(prefix + key, value);
        return true;
      },
    },
  ),
  read = (k) => JSON.parse(data["lp-" + k] || "[]");
let archive=read("books").filter(b=>b._removed),cloud=null,currentUID="",statusLabel="Checking account…",page=""
let books = read("books").filter(b=>!b._removed),
  friends = read("friends"),
  tab = 0,
  seq = 0,
  photo = "";
const sample =
  "https://pic.arkread.com/cover/ebook/f/416840675.1672990667.jpg!cover_default.jpg";
const picks = [
  ["彩虹几度", "川端康成", "9787532785230", sample],
  ["Normal People", "Sally Rooney", "9781984822178"],
  ["The Little Prince", "Antoine de Saint-Exupéry", "9780156012195"],
  ["The Three-Body Problem", "刘慈欣", "9780765382030"],
  ["Norwegian Wood", "Haruki Murakami", "9780375704024"],
  ["Pachinko", "Min Jin Lee", "9781455563937"],
].map(([title, author, isbn, cover]) => ({ title, author, isbn, cover }));
function modal(html) {
  $("article").innerHTML = html;
  dlg.showModal();
  dlg.scrollTop = 0;
}
$("#close").onclick = () => dlg.close();
function records(){return [...books,...archive]}
function saveLocal(active,removed){
 data["lp-books"]=JSON.stringify([...active,...removed])
 books=active;archive=removed
}
function stamp(b){return {...b,_v:Math.max(Date.now(),(b._v||0)+1)}}
function persist(next,removed=archive) {
  try {
    saveLocal(next,removed)
    cloud?.schedule()
    dlg.close();
    if (!next.some((b) => onShelf(b, tab)&&matches(b,filters))) tab = 0;
    if(page==="house")showHouse(currentRoom);else home();
    return true
  } catch {
    alert("Storage full. Try a smaller cover or export your shelf.");
  }
}
const shelves = ["All books", "Owned", ...statuses.slice(1),"★ Favorites"];
function onShelf(b, i) {
  if(i===shelves.length-1)return !!b.favorite;
  return !i || (i === 1 ? b.owned === true : b.status === shelves[i]);
}
function publicCover(url) {
  if (typeof url !== "string" || url.length > 600) return "";
  try {
    const u = new URL(url);
    if (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      /^(cdnec\.sanmin\.com\.tw|im\d+\.book\.com\.tw|cdn\.weread\.qq\.com|wfqqreader-1252317822\.image\.myqcloud\.com|res1\.pubu\.tw|s[0-9]*\.eslite\.com|(?:[a-z0-9-]+\.)*books\.com\.tw|thumbnail\.image\.rakuten\.co\.jp|cover\.openbd\.jp|covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com|img\d*\.doubanio\.com|pic\.arkread\.com|cdn\.shopify\.com|is\d+(-ssl)?\.mzstatic\.com)$/.test(
        u.hostname,
      )
    )
      return u.href;
  } catch {}
  return "";
}
function knownEdition(b) {
  const code = isbn(
    String(b.isbn || "")
      .normalize("NFKC")
      .replace(/^ISBN(?:-1[03])?[: ]*/i, ""),
  );
  const title = normal(String(b.title || "")).split(/[：:（(【·—]/)[0];
  const all = [...editions, ...picks];
  return (
    all.find((x) => code && matchesISBN([x.isbn],code)) ||
    all.find(
      (x) =>
        normal(x.title) === title &&
        (code ? matchesISBN([x.isbn], code) : !b.author || !x.author || normal(b.author).includes(normal(x.author))),
    )
  );
}
function cover(b) {
  const known = knownEdition(b);
  const matchedWork = work(b);
  const asset = matchedWork?.asset && (!isbn(String(b.isbn||"")) || matchesISBN([matchedWork.isbn],isbn(String(b.isbn)))) ? matchedWork.asset : "";
  const code = isbn(String(b.isbn || "")) || known?.isbn;
  const localImage = bundled[asset] || bundled[known?.isbn+".jpg"] || bundled[code+".jpg"];
  const saved=publicCover(b.cover)
  const exactImage=sanmin(code)
  const urls = [
    ...new Set(
      [
        /^data:image\/(jpeg|png|webp);base64,/.test(b.cover) ? b.cover : null,
        (b.coverPicked || (!exactImage && b.cover !== known?.cover)) && saved,
        localImage,
        exactImage,
        saved,
        saved.includes("/t7_") && saved.replace("/t7_","/s_"),
        known?.cover,
        jpCode(code) ? "https://thumbnail.image.rakuten.co.jp/@0_mall/book/cabinet/"+jpCode(code).slice(-4)+"/"+jpCode(code)+".jpg" : null,
        code
          ? "https://covers.openlibrary.org/b/isbn/" +
            code +
            "-L.jpg?default=false"
          : null,
      ].filter(Boolean),
    ),
  ];
  if (!urls.length) return "";
  const src = urls.shift();
  return (
    '<img referrerpolicy="no-referrer" alt="" loading="eager" src="' +
    E(src) + (src===bundled["rain.jpg"]?'" data-rain="yes':"") +
    '" data-next="' +
    E(JSON.stringify(urls)) +
    '">'
  );
}
function nextCover(e) {
  const img = e.target;
  if (!img.matches?.("img[data-next]")) return;
  if (e.type === "load" && img.naturalWidth > 5) return;
  const urls = JSON.parse(img.dataset.next);
  if (!urls.length) {
    img.remove();
    return;
  }
  const next = urls.shift();
  img.dataset.next = JSON.stringify(urls);
  img.src = next;
}
document.addEventListener("error", nextCover, true);
document.addEventListener("load", nextCover, true);
function shelfTools(list, refresh) {
  const tools = document.createElement("div");
  tools.className = "shelfTools";
  tools.innerHTML =
    '<div role="group" aria-label="Shelf view"><button value="grid">▦ Grid</button><button value="list">☰ List</button><button value="wood">▥ Shelf</button></div><select aria-label="Sort books"><option value="recent">Recently edited</option><option value="author">Author A–Z</option><option value="title">Title A–Z</option><option value="started">Started · newest</option><option value="bought">Bought · newest</option><option value="date">Finished · newest</option></select>';
  out.append(tools);
  nameControls(tools, refresh);
  const select = tools.querySelector("select");
  if(page==="home")select.add(new Option("Home location","location"))
  const key = page!=="home"&&data.lpSort==="location"?"recent":data.lpSort || "recent";
  select.value = key;
  select.onchange = () => {
    data.lpSort = select.value;
    refresh();
  };
  for (const button of tools.querySelectorAll("button[value]")) {
    button.setAttribute(
      "aria-pressed",
      button.value === (data.lpView || "grid"),
    );
    button.onclick = () => {
      data.lpView = button.value;
      refresh();
    };
  }
  const collator = new Intl.Collator(navigator.language, {
    numeric: true,
    sensitivity: "base",
  });
  const text = (v) =>
    String(v || "")
      .replace(/^\s*(?:\[[^\]]+\]|【[^】]+】|[(（][^）)]+[）)])\s*/, "")
      .trim();
  if (key !== "recent")
    list.sort((a, b) => {
      if(key==="location"){
        const x=String(a.location||"").trim(),y=String(b.location||"").trim()
        return Number(!x)-Number(!y)||collator.compare(x,y)||collator.compare(a.title,b.title)
      }
      const x = text(display(a,data.lpNames||"ja")[key]),
        y = text(display(b,data.lpNames||"ja")[key]);
      return (
        Number(!x) - Number(!y) ||
        (["date", "bought", "started"].includes(key)
          ? y.localeCompare(x)
          : collator.compare(x, y)) ||
        collator.compare(a.title, b.title)
      );
    });
}
const jpCache = new Map();
let running=0
const queue=[]
function fetchOldNames(book,update){
  const n=jpCode(isbn(String(book.isbn||"")))
  if(!n||!book.id||book.jaTitle||work(book)||!/[a-z]/i.test(book.title))return
  if(!jpCache.has(n)){
    jpCache.set(n,new Promise(resolve=>{
      queue.push(async()=>{
        try{resolve((await original(n))[0])}catch{resolve(null)}
        finally{running--;runNext()}
      })
    }))
    runNext()
  }
  function runNext(){if(running<3&&queue.length){running++;queue.shift()()}}
  jpCache.get(n).then(x=>{if(x)update(x)})
}
function nameControls(container,refresh){
  const label=document.createElement("label")
  label.className="nameMode"
  label.innerHTML='Book names <select aria-label="Book names"><option value="ja">日本語</option><option value="en">English</option><option value="saved">As saved</option></select>'
  const sel=label.querySelector("select")
  sel.value=data.lpNames||"ja"
  sel.onchange=()=>{data.lpNames=sel.value;refresh()}
  container.append(label)
}
function grid(list, fn, detail = (b) => b.author) {
  if(data.lpView==="wood" && (page==="home"||page==="friends") && list.length)return bookcase(list,fn)
  let g = document.createElement("div");
  g.className = data.lpView === "list" ? "grid compact" : "grid";
  out.append(g);
  list.forEach((b, i) => {
    let btn = document.createElement("button");
    btn.className = "card";
    const shown=display(b,data.lpNames||"ja");
    btn.innerHTML =
      '<div class=cover style="--c:' +
      ["#a35e48", "#487184", "#c38b52", "#516550", "#9c504d", "#4f6e71"][
        i % 6
      ] +
      '">' +
      E(shown.title) +
      cover(b) +
      "</div><span class=bookName>" +
      E(shown.title) +
      "</span>" +
      "<em>" +
      E(detail(shown)) +
      "</em>" + (shown.title!==b.title?'<em class=original>'+E(b.title)+'</em>':"") +
      (data.lpView === "list" && b.id
        ? "<small class=dates>" +
          [
            ["bought", "Bought"],
            ["started", "Started"],
            ["date", "Finished"],
          ]
            .filter(([key]) => b[key])
            .map(([key, label]) => label + " " + E(b[key]))
            .join(" · ") +
          "</small>"
        : "");
    if(data.lpNames!=="en"&&data.lpNames!=="saved")fetchOldNames(b,x=>{
      if(!btn.isConnected)return
      const translated={...b,title:x.title,author:b.jaAuthor||x.author||b.author}
      btn.querySelector(".bookName").textContent=translated.title
      btn.querySelector("em").textContent=detail(translated)
    })
    if(progress(b)){
     const meter=document.createElement("span")
     meter.className="meter";meter.textContent=progress(b);btn.append(meter)
    }
    btn.onclick = () => fn(b);
    if(b.id&&books.includes(b)){
      const wrap=document.createElement("div"),quick=document.createElement("button")
      wrap.className="savedCard"
      if(b.location){
       const place=document.createElement("span")
       place.className="place";place.textContent="⌂ "+b.location;btn.append(place)
      }
      const tags=[...labels(b.customShelves),...labels(b.tags).map(x=>"#"+x)]
      if(tags.length){
       const meta=document.createElement("span")
       meta.className="bookLabels";meta.textContent=tags.join(" · ");btn.append(meta)
      }
      quick.className="quick";quick.textContent="Update progress"
      quick.setAttribute("aria-label","Update progress · "+shown.title)
      quick.onclick=()=>quickProgress(b)
      wrap.append(btn,quick);g.append(wrap)
    }else g.append(btn);
  });
}
function active(id) {
  live?.leave()
  page=id
  seq++;
  for (let s of ["home", "friends"])
    $("#" + s).classList.toggle("active", s === id);
}
function home() {
  active("home");
  input.value = "";
  photo = "";
  for(const field of Object.keys(groups))if(filters[field]&&!books.some(b=>has(b,field,filters[field])))delete filters[field]
  const filtered=books.filter(b=>matches(b,filters))
  let list=filtered.filter(b=>onShelf(b,tab));
  out.innerHTML =
    '<div class="tabs row">' +
    shelves
      .map(
        (s, i) =>
          '<button class="' +
          (tab === i ? "selected" : "") +
          '">' +
          s +
          " <span>" +
          filtered.filter((b) => onShelf(b, i)).length +
          "</span></button>",
      )
      .join("") +
    "</div>";
  document.querySelectorAll(".tabs button").forEach(
    (el, i) =>
      (el.onclick = () => {
        tab = i;
        home();
      }),
  );
  const bar=document.createElement("div")
  bar.className="collections"
  for(const [field,title] of Object.entries(groups)){
    const select=document.createElement("select")
    select.setAttribute("aria-label","Filter "+title)
    select.add(new Option(field==="location"?"All locations":field==="tags"?"All tags":"All shelves",""))
    for(const name of names(books,field))select.add(new Option(name,name,false,labelKey(name)===labelKey(filters[field]||"")))
    select.onchange=()=>{filters[field]=select.value;tab=0;home()}
    bar.append(select)
  }
  const manage=document.createElement("button")
  manage.textContent="Organize";manage.onclick=()=>organize()
  bar.append(manage);out.append(bar)
  shelfTools(list, home);
  if (!books.length && !tab) {
    out.insertAdjacentHTML(
      "beforeend",
      "<h2>Start your shelf</h2><p>Search above or pick a book below to add your first read.</p>",
    );
    grid(picks, (b) => edit(b));
  } else {
    out.insertAdjacentHTML("beforeend", "<h2>" + E([filters.location,filters.customShelves,filters.tags&&"#"+filters.tags,tab||!Object.values(filters).some(Boolean)?shelves[tab]:""].filter(Boolean).join(" · ")) + "</h2>");
    if (!list.length)
      out.insertAdjacentHTML(
        "beforeend",
        tab === 1
          ? "<p>Check ‘I own this book’ when adding or editing a book. You can keep any reading status.</p>"
          : "<p>No books here yet.</p>",
      );
    grid(
      list,
      (b) => edit(b),
      (b) =>
        [b.author,b.favorite&&"♥",Number(b.rating)>0&&b.rating+"/5 ★", b.status, b.owned && "Owned", b.loan && "Lent to " + b.loan]
          .filter(Boolean)
          .join(" · "),
    );
  }
}
$("#home").onclick = () => {
  filters={}
  tab = 0;
  home();
};
function esliteLinks(raw, title = "") {
  const byCode = isbn(String(raw).normalize("NFKC"));
  const query = byCode || title.trim();
  const alt = title.trim() || byCode;
  if (!query) return "";
  const link = (url,label) => '<a target="_blank" rel="noopener noreferrer" href="'+E(url)+'">'+label+' ↗</a>';
  const booksTW = term => "https://search.books.com.tw/search/query/key/"+encodeURIComponent(term)+"/cat/all";
  return '<div class="esliteLinks">'+
    link(editions.find(x=>x.isbn===byCode)?.sanminURL||"https://www.sanmin.com.tw/search?qu="+encodeURIComponent(query),"三民 Sanmin")+
    link("https://www.eslite.com/Search?keyword="+encodeURIComponent(query),"誠品 Eslite")+
    link(booksTW(query),"博客來 Books.com.tw")+
    (byCode && alt !== byCode ? link(booksTW(alt),"博客來 · Search by title") : "")+
    link("https://www.google.com/search?q="+encodeURIComponent("site:www.eslite.com/product/ "+alt),"Eslite via Google")+"</div>";
}
function importPanel(value=""){
 photo=""
 modal('<h2>Import a book</h2><p>Paste a 三民, Eslite, 博客來 or Douban product link. You can also copy the book title, author and ISBN together from the product page.</p><form id=importForm><textarea rows=5 required aria-label="Book link or details" placeholder="Paste link or book details"></textarea><p id=importStatus role=status></p><button class=green>Import details</button></form>')
 const form=$("#importForm"),box=form.querySelector("textarea"),msg=$("#importStatus"),button=form.querySelector("button")
 let clipCover=""
 box.addEventListener("paste",event=>{
  const html=event.clipboardData?.getData("text/html")||""
  clipCover=""
  const template=document.createElement("template")
  template.innerHTML=html
  for(const image of template.content.querySelectorAll("img")){
    const src=publicCover(image.getAttribute("src"))
    if(src&&!/logo|icon|avatar|badge|banner/i.test(src)){clipCover=src;break}
  }
 })
 box.value=value
 form.onsubmit=async event=>{
  event.preventDefault()
  const text=box.value.trim()
  if(isbn(text)||subject(text)){dlg.close();lookup(text);return}
  button.disabled=true
  msg.textContent="Looking up the book…"
  try{
   const b=await importBook(text)
   if(clipCover&&!b.cover)b.cover=clipCover
   if(!form.isConnected||!dlg.open)return
   if(japanese(b.isbn))try{
    const [jp]=await original(b.isbn)
    if(jp){b.jaTitle=jp.title;b.jaAuthor=jp.author}
   }catch{}
   if(form.isConnected&&dlg.open)edit(b)
  }catch(err){
   msg.textContent=err.message==="limited"?"The link service reached its daily limit. Paste the title, author and ISBN together as text, or scan the barcode.":"Couldn’t read this page. Copy the title, author and ISBN as text, or paste the ISBN alone."
   button.disabled=false;box.select()
  }
 }
 if(value)form.requestSubmit()
}
if($("#importBook"))$("#importBook").onclick=()=>importPanel()
function edit(b = {}) {
  let old = books.find((x) =>
    b.id ? x.id === b.id : b.isbn && b.isbn === x.isbn,
  );
  b = old ? {...old,cover:old.cover||b.cover} : b;
  let picked=false
  let img = (!old && photo) || b.cover || knownEdition(b)?.cover || "";
  const owned = old ? old.owned === true : true;
  const initial = b.status || (tab > 1 && tab<shelves.length-1 ? shelves[tab] : "Unread");
  modal(
    "<h2>" +
      (old ? "Edit book" : "Add book") +
      "</h2><form id=editor><div class=photoRow><div id=thumb><span>Cover</span>" +
      cover({ ...b, cover: img }) +
      '</div><label>Choose cover photo<input type=file accept="image/*" id=upload></label></div>' +
      [
        ["title", "Title"],
        ["author", "Author"],
        ["isbn", "ISBN"],
      ]
        .map(
          ([k, l]) =>
            "<label>" +
            l +
            "<input name=" +
            k +
            ' value="' +
            E(b[k]) +
            '" ' +
            (k === "title" ? "required" : "") +
            "></label>",
        )
        .join("") +
      "<label class=own><input name=owned type=checkbox " +
      (owned ? "checked" : "") +
      ">I own this book</label><label>Reading status<select name=status>" +
      statuses
        .slice(1)
        .map(
          (s) =>
            "<option " +
            (s === initial ? "selected" : "") +
            ">" +
            s +
            "</option>",
        )
        .join("") +
      '</select></label><div class="bookDates"><label>Bought on<input type=date name=bought value="' +
      E(b.bought) +
      '"></label><label>Started reading<input type=date name=started value="' +
      E(b.started) +
      '"></label><label>Finished on (optional)<input type=date name=date value="' +
      E(b.date) +
      '"></label></div><label>Lent to · clear when returned<input name=loan value="' +
      E(b.loan) +
      '"></label><label>Private notes<textarea name=notes>' +
      E(b.notes) +
      "</textarea></label><button class=green>Save book</button>" +
      (old ? "<button type=button id=del>Remove</button>" : "") +
      "</form>",
  );
  const editor = $("#editor");
  editorLabels(editor,b,books)
  const locations=document.createElement("select")
  locations.setAttribute("aria-label","Choose a shelf in My house")
  locations.add(new Option("⌂ Choose from My house…",""))
  for(const room of houseRooms()){
   for(const shelf of room.shelves){
    locations.add(new Option(room.name+" › "+shelf.name,locationOf(room.name,shelf.name)))
   }
  }
  locations.onchange=()=>{
   if(!locations.value)return
   editor.elements.location.value=locations.value
   editor.elements.location.dispatchEvent(new Event("input",{bubbles:true}))
   locations.selectedIndex=0
  }
  editor.elements.location.closest("label").after(locations)
  tracker(editor,b,E)
  if(old){
   const log=document.createElement("details")
   log.className="translations"
   log.innerHTML="<summary>Reading history</summary>"+(activity([b]).map(x=>"<p>"+E(eventLabel(x))+"</p>").join("")||"<p>Save a status or page change to start your history.</p>")
   editor.querySelector(".bookDates").after(log)
  }
  finder(editor,url=>{picked=true;img=url;$("#thumb").innerHTML=cover({cover:img})})
  const store = document.createElement("div");
  editor.querySelector(".photoRow").after(store);
  const updateStore = () => {
    store.innerHTML = esliteLinks(editor.elements.isbn.value, editor.elements.title.value);
  };
  editor.elements.isbn.addEventListener("input",updateStore);
  editor.elements.title.addEventListener("input",updateStore);
  updateStore();
  const names=document.createElement("details")
  names.className="translations"
  names.innerHTML="<summary>Japanese & English names</summary><p>These optional names change how this book appears on your shelf. Your saved title stays unchanged.</p>"
  for(const [field,label] of [["jaTitle","日本語 · Title"],["jaAuthor","日本語 · Author"],["enTitle","English title"],["enAuthor","English author"]]){
   const el=document.createElement("label")
   el.textContent=label
   const entry=document.createElement("input")
   entry.name=field;entry.value=b[field]||""
   const other=display(b,field.startsWith("ja")?"ja":"en")
   entry.placeholder=field.endsWith("Title")?other.title||"":other.author||""
   el.append(entry);names.append(el)
  }
  editor.elements.isbn.closest("label").after(names)
  editor.querySelector(".bookDates").insertAdjacentHTML("afterend",'<div class="extra"><label class="own"><input type=checkbox name=favorite '+(b.favorite||(!old&&tab===shelves.length-1)?"checked":"")+'>Favorite</label><label>Rating<select name=rating><option value="">Unrated</option>'+[1,2,3,4,5].map(i=>'<option value="'+i+'" '+(Number(b.rating)===i?"selected":"")+'>'+"★".repeat(i)+'</option>').join("")+'</select></label></div>')
  const dates = editor.elements;
  dates.started.onchange = () => {
    dates.date.min = dates.started.value;
  };
  dates.started.onchange();
  if (!old)
    enrich(b, (info) => {
      if (!editor.isConnected || !dlg.open) return;
      if (!editor.elements.isbn.value) editor.elements.isbn.value = info.isbn;
      updateStore();
      if (!editor.elements.author.value)
        editor.elements.author.value = info.author;
      if (!picked && info.cover && img === b.cover) {
        img = info.cover;
        $("#thumb").innerHTML = cover(info);
      }
    });
  $("#upload").onchange = async (e) => {
    if (e.target.files.length) {
      img = await resize(e.target.files[0], 360);
      $("#thumb").innerHTML = cover({ cover: img });
    }
  };
  if (old)
    $("#del").onclick = () => {
      if (confirm("Move this book to Recently Removed?")) {
        const now=books.find(x=>x.id===old.id)
        if(now)persist(books.filter(x=>x.id!==old.id),[stamp({...now,_removed:true}),...archive])
      }
    };
  $("#editor").onsubmit = (e) => {
    e.preventDefault();
    let item = Object.fromEntries(new FormData(e.target));
    for(const field of Object.keys(groups))item[field]=field==="location"?item[field].trim():labels(item[field])
    item.owned = e.target.elements.owned.checked;
    item.favorite=e.target.elements.favorite.checked
    if(old&&books.find(x=>x.id===old.id)?._v!==old._v || old&&!books.some(x=>x.id===old.id)){
      alert("This book changed on another device. Reopen it to see the latest version.");return
    }
    if (!item.title.trim()) return;
    persist([
      stamp({ ...old,...item, updates:recordUpdate(old,item), coverPicked:picked||!!old?.coverPicked, cover: img, id: old?.id || crypto.randomUUID() }),
      ...books.filter((x) => x.id !== old?.id),
    ]);
  };
}
$("#add").onclick = () => edit(seed(input.value));
const isbn = (q) =>
  /^(\d{9}[\dX]|97[89]\d{10})$/i.test(q.replace(/[\s-]/g, ""))
    ? q.replace(/[\s-]/g, "")
    : "";
function seed(q) {
  return isbn(q) ? { isbn: isbn(q) } : { title: q };
}
const local = "http://127.0.0.1:8765";
async function json(url, opts = {}) {
  let r = await fetch(url, { signal: AbortSignal.timeout(12000), ...opts });
  if (!r.ok) throw Error();
  return r.json();
}
async function lookup(q) {
  q = q.trim().normalize("NFKC").replace(/^ISBN(?:-1[03])?[: ]*/i,"").replace(/[‐‑‒–—]/g,"-");
  if (!q) return;
  if(product(q)){importPanel(q);return}
  active("");
  let key = seq;
  input.value = q;
  let n = isbn(q),
    term = encodeURIComponent(n || q),
    rank = ranker(q,n),
    result = subject(q) ? [] : [...editions, ...picks,...works.slice(0,2)].filter(rank),
    mine = subject(q) ? [] : books.filter(rank);
  let count = 0;
  out.innerHTML =
    '<div class=row><h2>Search results</h2><button id=back>Back to shelf</button></div><div id=matches></div><p id=msg>Checking catalogs…</p><a target=_blank href="https://' +
    (n
      ? "book.douban.com/isbn/" + n + "/"
      : "search.douban.com/book/subject_search?search_text=" + term) +
    '">豆瓣 ↗</a><a target=_blank href="https://www.google.com/search?q=' +
    term +
    '+book">Web search ↗</a><button id=manual>Add manually</button>';
  $("#back").onclick = home;
  const importer=document.createElement("button")
  importer.textContent="Import from link or text"
  importer.className="importAction"
  importer.onclick=()=>importPanel()
  $("#manual").before(importer)
  nameControls($("#matches"),draw)
  $("#manual").onclick = () => edit(seed(q));
  if (!subject(q)) $("#msg").insertAdjacentHTML("afterend",esliteLinks(n,n ? "" : q));
  function draw() {
    if (seq !== key) return;
    out.querySelectorAll(".grid").forEach((x) => x.remove());
    let seen = new Set();
    let all = [...mine, ...result].map(book=>({book,score:rank(book)}))
      .filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.book).filter((b) => {
      if (!b.title) return false;
      let k = b.isbn || (/^(三民|博客來|微信讀書)/.test(b.source) ? b.cover : b.title + b.author);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    count = all.length;
    grid(
      all.slice(0, 24),
      (b) => edit(b),
      (b) =>
        [b.id ? "On shelf" : b.source, b.author, b.isbn]
          .filter(Boolean)
          .join(" · "),
    );
    $("#matches").after($(".grid"));
    $(".grid").querySelectorAll(".card").forEach((card,i)=>{
      const hint=document.createElement("span")
      hint.className="addHint"
      hint.textContent=all[i].id?"Edit book":"＋ Import"
      card.append(hint)
    })
  }
  draw();
  const link = subject(q);
  let jobs = link
    ? []
    : [
        json(
          "https://openlibrary.org/search.json?limit=12&fields=title,author_name,isbn,cover_i&" +
            (n ? "isbn=" : "q=") +
            term,
        ).then((r) =>
          r.docs.filter(x=>!n||matchesISBN(x.isbn,n)).map((x) => ({
            source: "Open Library",
            title: x.title,
            author: x.author_name?.join(", "),
            isbn: n || x.isbn?.[0],
            cover: x.cover_i
              ? "https://covers.openlibrary.org/b/id/" + x.cover_i + "-M.jpg"
              : "",
          })),
        ),
        json(
          "https://www.googleapis.com/books/v1/volumes?q=" +
            (n ? "isbn:" : "") +
            term,
        ).then((r) =>
          (r.items || []).filter(({volumeInfo:x})=>!n||matchesISBN(x?.industryIdentifiers?.map(i=>i.identifier),n)).map(({ volumeInfo: x }) => ({
            source: "Google Books",
            title: x.title,
            author: x.authors?.join(", "),total:x.pageCount||"",genre:x.categories?.[0],language:x.language,
            isbn: n || x.industryIdentifiers?.[0]?.identifier,
            cover: x.imageLinks?.thumbnail?.replace("http:", "https:"),
          })),
        ),
      ];
  if(!link&&!(n&&result.length))jobs.push(...catalogues(n?"":q,n).map(request=>request.then(rows=>rows.filter(x=>n||coverRank(q,x.title)||normal(x.author||"").includes(normal(q))))))
  if (japanese(n))jobs.push(original(n))
  if (n && data.lpLocal === "yes")
    jobs.push(json(local + "/?isbn=" + n).then((x) => [x]));
  if (
    link ||
    (!result.length && (n || (/[\u3400-\u9fff]/.test(q) && !q.includes("://"))))
  )
    jobs.push(chinese(q, n));
  if (!n && !link)
    jobs.push(
      json(
        "https://itunes.apple.com/search?country=hk&media=ebook&limit=10&term=" +
          term,
      ).then((r) =>
        r.results.map((x) => ({
          title: x.trackName,
          author: x.artistName,
          source: "Apple Books",
          cover: x.artworkUrl100,
        })),
      ),
    );
  let done = await Promise.allSettled(
    jobs.map((j) =>
      j.then((a) => {
        if (a[0]?.source?.startsWith("豆瓣")&&!japanese(n)) result.unshift(...a);
        else result.push(...a);
        if(japanese(n)){
          const jp=result.find(b=>b.source?.startsWith("openBD"))
          if(jp){
            const en=result.find(b=>b!==jp&&/^[a-z]/i.test(b.title))
            if(en){jp.enTitle=en.title;jp.enAuthor=en.author||""}
            result=[jp,...result.filter(x=>x!==jp)]
          }
        }
        draw();
      }),
    ),
  );
  if (seq === key)
    $("#msg").textContent =
      (done.some((x) => x.status === "rejected")
        ? "Some catalogs were unavailable. "
        : "") +
      (count ? "Tap a result to review and save." : "No confirmed match. Open 三民 below and paste the product link into Import.");
}
$("#search").onsubmit = (e) => {
  e.preventDefault();
  photo = "";
  lookup(input.value);
};
async function resize(file, size) {
  let im = new Image();
  im.src = URL.createObjectURL(file);
  await im.decode();
  let c = document.createElement("canvas"),
    k = Math.min(1, size / Math.max(im.width, im.height));
  c.width = im.width * k;
  c.height = im.height * k;
  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(im.src);
  return c.toDataURL("image/jpeg", 0.8);
}
function script(src) {
  return new Promise((resolve, reject) => {
    let s = document.createElement("script");
    s.onload = resolve;
    s.onerror = reject;
    s.src = src;
    document.head.append(s);
  });
}
dlg.addEventListener("close", stopCamera);
$("#scan").onclick = () => {
  modal(
    '<h2>Scan a book</h2><p>Point the camera at the ISBN on the back cover.</p><video id=live muted autoplay playsinline hidden></video><p id=progress aria-live=polite></p><button id=retry>Restart camera</button><label>ISBN barcode<input id=bar type=file accept="image/*"></label><label>Front cover · Chinese or English<input id=front type=file accept="image/*"></label><button id=use>Enter details manually</button>',
  );
  photo = "";
  const live = () =>
    startCamera(script, (q) => {
      dlg.close();
      lookup(q);
    });
  $("#retry").onclick = live;
  live();
  $("#use").onclick = () => {
    stopCamera();
    edit();
  };
  for (let id of ["bar", "front"])
    $("#" + id).onchange = async (e) => {
      let file = e.target.files[0],
        p = $("#progress");
      if (!file) return;
      stopCamera();
      photo = "";
      try {
        let url = await resize(file, 1500);
        let q = "";
        if (id === "bar") {
          p.textContent = "Reading barcode…";
          if (!window.ZXingBrowser) await script("scanner.js");
          q = isbn(
            (
              await new ZXingBrowser.BrowserMultiFormatReader().decodeFromImageUrl(
                url,
              )
            ).getText(),
          );
          if (!q) throw Error();
        } else {
          photo = await resize(file, 360);
          p.textContent =
            "Reading cover… Language files may take a minute to download.";
          if (data.lpLocal === "yes")
            try {
              q = (
                await json(local + "/", {
                  method: "POST",
                  body: url.split(",")[1],
                  signal: AbortSignal.timeout(60000),
                })
              ).title;
            } catch {}
          if (!q) {
            if (!window.Tesseract) await script("ocr.js");
            let worker = await Tesseract.createWorker("chi_sim+chi_tra+eng");
            try {
              q =
                (await worker.recognize(url)).data.text
                  .split("\n")
                  .map((t) =>
                    t
                      .replace(/(?<=[\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g, "")
                      .trim(),
                  )
                  .find((t) => t.length > 1) || "";
            } finally {
              await worker.terminate();
            }
          }
          if (!q) throw Error();
        }
        if (!p.isConnected || !dlg.open) return;
        if (id === "front") {
          modal(
            '<h2>Check the title</h2><form id=check><input required value="' +
              E(q) +
              '"><button class=green>Search</button><button type=button id=direct>Add directly</button></form>',
          );
          $("#check").onsubmit = (e) => {
            e.preventDefault();
            dlg.close();
            lookup($("#check input").value);
          };
          $("#direct").onclick = () => edit(seed($("#check input").value));
        } else {
          dlg.close();
          lookup(q);
        }
      } catch {
        p.textContent =
          "Could not read that image. Try a closer photo or enter details manually.";
      }
      e.target.value = "";
    };
};
$("#share").onclick = () => {
  if (!books.length)
    return modal(
      "<h2>Share shelf</h2><p>Add your first book to create a share link.</p>",
    );
  modal(
    '<h2>Share shelf</h2><p>Anyone with this snapshot link can see all titles, authors, ISBNs and reading statuses. Catalog covers are included. Ownership, notes, loans and personal photos stay private. Send a new link after changes.</p><label>Display name<input id=name maxlength=40 value="' +
      E(data.lpName || "") +
      '"></label><button class=green id=copy>Copy link</button><textarea hidden id=url readonly></textarea>',
  );
  $("#copy").onclick = async () => {
    data.lpName = $("#name").value || "A friend";
    let payload = [
      data.lpName,
      books.map(({ title, author, isbn, status, cover }) => ({
        cover: publicCover(cover) || undefined,
        title,
        author,
        isbn,
        status,
      })),
    ];
    let url =
      "https://gutentag-cloud.github.io/leafpair/" +
      "#s=" +
      btoa(
        Array.from(deflateSync(strToU8(JSON.stringify(payload))), (c) =>
          String.fromCharCode(c),
        ).join(""),
      );
    $("#url").hidden = false;
    $("#url").value = url;
    try {
      await navigator.clipboard.writeText(url);
      $("#copy").textContent = "Copied!";
    } catch {
      $("#url").select();
    }
  };
};
function view([name, list], incoming = false) {
  active("friends");
  out.innerHTML =
    "<div class=row><h2>" +
    E(name) +
    "’s library</h2><button id=keep>" +
    (incoming ? "Save snapshot" : "Remove snapshot") +
    "</button></div><p>Select a book to add it to your shelf.</p>";
  const originalOrder = list;
  list = [...list];
  shelfTools(list, () => view([name, originalOrder], incoming));
  grid(
    list,
    (b) => edit(b),
    (b) => [b.author, b.status].filter(Boolean).join(" · "),
  );
  if(incoming)$("#keep").className="green"
  $("#keep").onclick = () => {
    if (!incoming && !confirm("Remove snapshot?")) return;
    friends = friends.filter((x) => x[0] !== name);
    if (incoming) friends.unshift([name, list]);
    data["lp-friends"] = JSON.stringify(friends);
    $("#friends").click();
    if(incoming){
     $("#snapshots").textContent="Saved on this device · "+name
     $("#snapshots").scrollIntoView()
    }
  };
}
$("#friends").onclick = () => {
  active("friends");
  out.innerHTML =
    '<h2 id="snapshots">Saved snapshots</h2><p>Paste a snapshot link, then tap Save snapshot. Snapshots stay on this device. A new one with the same name replaces the previous copy.</p><form id="openInvite"><input aria-label="Friend link" placeholder="Paste snapshot or live link" required><button class=green>Open link</button></form>';
  $("#openInvite").onsubmit=e=>{
   e.preventDefault()
   const hash=e.target.querySelector("input").value.trim().split("#").pop()
   if(!/^(s=[a-zA-Z0-9+/]+=*|live=[\w-]+\/[a-f0-9-]{36})$/.test(hash))return alert("Paste a Reading App link.")
   history.replaceState(null,"",location.pathname+"#"+hash)
   openLink()
   if(hash.startsWith("live=")&&live)$("#friends").click()
  }
  out.insertAdjacentHTML("afterbegin",'<div id="live"><h2>Live libraries</h2><div id="links"></div></div>')
  if(live)live.render($("#links"),edit)
  else $("#links").textContent="Sign in with Google to follow friends and share live updates."
  for (let f of friends) {
    let b = document.createElement("button");
    b.textContent = f[0] + " · " + f[1].length + " books";
    b.onclick = () => view(f);
    out.append(b);
  }
};
$("#settings").onclick = () => {
  modal(
    '<h2>Settings</h2><p>Sign in with Google to sync your library, including notes, dates and photos. Guest books stay on this device. Keep an export for extra protection.</p><button id=sheet class=green>Export Excel</button> <button id=export>Export backup</button><label>Restore backup<input id=restore type=file accept=".json"></label><label><input style="width:auto" type=checkbox id=local ' +
      (data.lpLocal === "yes" ? "checked" : "") +
      '> Use local Douban and Ollama helper</label><p>Requires the <a href="https://github.com/gutentag-cloud/leafpair#local-helper" target=_blank>desktop helper</a> on this device. Sends ISBNs and cover photos to localhost.</p>',
  );
  $("article h2").insertAdjacentHTML("afterend",'<button id="recover">Recover books</button><label class="own"><input type="checkbox" id="motion">Jumping cat</label>')
  $("#motion").checked=cat.enabled()
  $("#motion").onchange=e=>{cat.set(e.target.checked);if($(".nap"))$(".nap").hidden=!e.target.checked}
  $("#recover").onclick=recovery
  $("#local").onchange = (e) =>
    (data.lpLocal = e.target.checked ? "yes" : "no");
  $("#sheet").onclick=exportExcel
  $("#export").onclick = () => {
    let a = document.createElement("a");
    a.download = "reading-app.json";
    a.href = URL.createObjectURL(new Blob([JSON.stringify(books)]));
    a.click();
  };
  $("#restore").onchange = async (e) => {
    try {
      let list = JSON.parse(await e.target.files[0].text());
      if (
        !Array.isArray(list) ||
        !list.every(
          (b) =>
            typeof b.title === "string" &&
            typeof b.id === "string" &&
            statuses.slice(1).includes(b.status),
        )
      )
        throw Error();
      if(e.target.isConnected&&dlg.open&&confirm("Add missing books from this backup? Existing books will be kept."))mergeBooks(list);
    } catch {
      alert("Invalid backup");
    }
  };
};
function openLink() {
  home();
  if(location.hash.startsWith("#live=")){$("#friends").click();out.scrollIntoView()}
  if (location.hash.startsWith("#s=")) {
    try {
      let [name, list] = JSON.parse(
        strFromU8(
          inflateSync(
            Uint8Array.from(atob(location.hash.slice(3)), (c) =>
              c.charCodeAt(0),
            ),
            { out: new Uint8Array(500000) },
          ),
        ),
      );
      if (typeof name !== "string" || !Array.isArray(list)) throw Error();
      view(
        [
          name,
          list.map(({ title, author, isbn, status, cover }) => ({
            cover: publicCover(cover),
            title: String(title),
            author: String(author || ""),
            isbn: String(isbn || ""),
            status: String(status),
          })),
        ],
        true,
      );
      out.scrollIntoView();
    } catch {
      alert("Invalid or incomplete shelf link");
    }
    history.replaceState(null, "", location.pathname);
  }
}
window.onhashchange = openLink;
openLink();


const cat=boundaryCat()
const indicator=$("#syncState")
function paintStatus(label){
 live?.sync(label==="Synced ✓")
 statusLabel=label
 indicator.textContent=label
 $("#guestCopy").hidden=!(currentUID&&guestBooks().length)
}
function guestBooks(){return JSON.parse(localStorage.getItem("lp-books")||"[]").filter(b=>!b._removed)}
function mergeBooks(list){
 const added=[]
 for(const b of list){
  if([...books,...added].some(x=>x.id===b.id||(x.isbn&&isbn(x.isbn)&&isbn(x.isbn)===isbn(b.isbn||""))||(!b.isbn&&x.title===b.title&&x.author===b.author)))continue
  added.push(stamp({...b,id:crypto.randomUUID(),_removed:false,_v:0}))
 }
 if(!added.length){alert("All these books are already on your shelf.");return}
 tab=0
 persist([...added,...books])
}
function recovery(){
 const guest=guestBooks()
 modal('<h2>Recover books</h2><p id="recoveryInfo"></p><button class=green id=copyGuest>Copy guest books</button><button id=backupOptions>Backups & settings</button><h3>Recently Removed</h3><div id=bin></div>')
 $("#recoveryInfo").textContent=currentUID?guest.length+" guest books on this device. Copying keeps the originals. Check Safari and your Home Screen app separately.":"Guest library · "+books.length+" books. Sign in with the same Google account you used before. Check Safari and the Home Screen app separately."
 $("#copyGuest").hidden=!currentUID||!guest.length
 $("#copyGuest").onclick=()=>{if(confirm("Copy guest books, including notes and photos, to your signed-in library?"))mergeBooks(guest)}
 $("#backupOptions").onclick=()=>$("#settings").click()
 if(!archive.length)$("#bin").textContent="No removed books here."
 for(const b of archive){
  const button=document.createElement("button")
  button.textContent="Restore · "+b.title
  button.onclick=()=>{
    const entry=archive.find(x=>x.id===b.id)
    if(entry){tab=0;persist([stamp({...entry,_removed:false}),...books],archive.filter(x=>x.id!==b.id))}
  }
  $("#bin").append(button)
 }
}
function connect(){
 cloud?.stop();cloud=null
 if(!currentUID){paintStatus("Guest · saved on this device");return}
 paintStatus("Connecting…")
 cloud=syncShelf(currentUID,records,list=>{
  saveLocal(list.filter(b=>!b._removed),list.filter(b=>b._removed))
  if(page==="home")home()
  if(page==="house")showHouse(currentRoom)
 },paintStatus)
}
indicator.onclick=()=>{if(statusLabel.includes("failed"))connect();else $("#account").click()}
$("#guestCopy").onclick=recovery
$("#findBooks").onclick=recovery
account(modal,(uid)=>{
 const next=uid?"reading-"+uid+"-":""
 live?.stop();live=null
 currentUID=uid
 if(prefix!==next){
  cloud?.stop();prefix=next
  const list=read("books")
  books=list.filter(b=>!b._removed);archive=list.filter(b=>b._removed)
  friends=read("friends");tab=0;filters={};dlg.close()
  if(page!=="friends"||!$("#keep"))home()
 }
 const refresh=()=>{if($("#links"))$("#friends").click()}
 if(uid)live=liveShelf(uid,()=>books,refresh,receiveHouse)
 if(location.hash.startsWith("#live="))$("#friends").click()
 else refresh()
 connect()
})

function eventLabel(x){
 const when=x.kind==="Update"?new Date(x.at).toLocaleString():x.at
 return [when,x.kind==="Update"?x.status:x.kind,x.current!==undefined&&x.current!==""?"p. "+x.current+(x.total?" / "+x.total:""):""].filter(Boolean).join(" · ")
}
function showStats(period="all"){
 modal(stats(books,E,period))
 $("#sheet").onclick=exportExcel
 $("#period").onchange=e=>{const y=dlg.scrollTop;showStats(e.target.value);dlg.scrollTop=y}
 $("#history").onclick=()=>{
  modal('<h2>Reading history</h2><button class=green id=backStats>Back to stats</button><p>Includes your saved start and finish dates and new status and page updates. Update times show when you saved.</p><label>Filter by status<select id=events>'+statuses.map(s=>'<option>'+E(s)+'</option>').join("")+'</select></label><div id=timeline></div>')
  $("#backStats").onclick=()=>showStats(period)
  const events=activity(books)
  function draw(){
   const list=$("#timeline")
   list.replaceChildren()
   for(const event of events){
    if($("#events").selectedIndex&&event.status!==$("#events").value)continue
    const button=document.createElement("button")
    button.innerHTML="<b>"+E(event.book.title)+"</b><span>"+E(eventLabel(event))+"</span>"
    button.onclick=()=>edit(event.book)
    list.append(button)
   }
   if(!list.children.length)list.textContent="No recorded updates yet."
  }
  $("#events").onchange=draw
  draw()
 }
}
$("#stats").onclick=()=>showStats()
async function exportExcel(e){
 const button=e.currentTarget,owner=prefix
 button.disabled=true;button.textContent="Preparing workbook…"
 try{
  if(!window.ExcelJS)await script("exceljs.min.js?v=4.4.0")
  if(owner!==prefix||!button.isConnected)return
  const blob=await makeWorkbook(books,b=>{
   const node=document.createElement("template")
   node.innerHTML=cover(b)
   return node.content.firstElementChild?.getAttribute("src")
  })
  if(owner!==prefix||!button.isConnected||!dlg.open)return
  const a=document.createElement("a")
  a.download="Reading-App.xlsx"
  a.href=URL.createObjectURL(blob)
  a.className="downloadSheet"
  a.textContent="Download Reading-App.xlsx"
  button.after(a)
  button.remove()
  a.click()
  dlg.addEventListener("close",()=>setTimeout(()=>URL.revokeObjectURL(a.href),60000),{once:true})
 }catch(err){
  console.warn(err)
  button.disabled=false;button.textContent="Retry Excel export"
  alert("Could not create the spreadsheet. Check your connection and try again.")
 }
}
$("#picks").onclick=()=>{
 active("picks")
 out.innerHTML="<h2>Cat’s picks</h2><p>Ranked on this device using your authors, languages, genres, stars and favourites. Tap a book to add it.</p>"
 const result=recommend(books,display,[...works,...picks])
 if(!result.length)out.insertAdjacentHTML("beforeend","<p>You’ve collected the whole selection!</p>")
 grid(result,b=>edit({...b,status:"Want to read"}),b=>b.author+" · "+b.why)
 out.scrollIntoView()
}
function finder(form,choose){
 const button=document.createElement("button"),panel=document.createElement("div")
 button.type="button";button.textContent="Find covers"
 button.className="findCover";panel.className="choices"
 const more=document.createElement("button"),hint=document.createElement("p")
 more.type="button";more.textContent="Search more covers";more.className="findCover"
 form.querySelector(".photoRow").after(button,more,hint,panel)
 more.onclick=()=>search(true)
 button.onclick=()=>search(false)
 async function search(wide){
  const b=Object.fromEntries(new FormData(form)),code=isbn(b.isbn),title=b.title.trim()
  if(!code&&!title){panel.textContent="Enter a title or ISBN first.";return}
  button.disabled=more.disabled=true;button.textContent="Finding covers…";panel.replaceChildren()
  hint.textContent="Tap a cover to preview it, then save the book. Other editions may differ."
  const seen=new Set()
  async function add(url,label,edition){
   if(!url||seen.has(url)||seen.size>=90)return
   seen.add(url)
   const image=new Image()
   image.referrerPolicy="no-referrer";image.src=url
   try{
    await Promise.race([image.decode(),new Promise((_,reject)=>setTimeout(reject,10000))])
   }catch{
    if(url.includes("/t7_"))return add(url.replace("/t7_","/s_"),label,edition)
    return
   }
   if(image.naturalWidth<30)return
   const option=document.createElement("button")
   option.type="button";option.append(image,label)
   option.onclick=()=>{
    choose(url)
    if(edition?.isbn && isbn(String(edition.isbn)) && isbn(form.elements.isbn.value)!==isbn(String(edition.isbn)) && confirm("Use ISBN "+edition.isbn+" for this edition too?")){
     form.elements.isbn.value=edition.isbn
     form.elements.isbn.dispatchEvent(new Event("input",{bubbles:true}))
    }
    panel.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===option))
    button.textContent="Cover selected ✓ · Search again"
   }
   const exact=code && matchesISBN([edition?.isbn],code)
   const authorOK=edition?.author&&b.author&&normal(edition.author).includes(normal(b.author))
   const titleScore=edition?.title&&title?coverRank(title,edition.title):0
   option.dataset.score=exact?100:(authorOK?40:0)+10*titleScore+Math.min(image.naturalWidth/100,6)
   if(exact)option.className="isbnMatch"
   if(exact)option.prepend("ISBN match")
   hint.textContent="Tap to preview. Title matches may be different editions."
   panel.insertBefore(option,[...panel.children].find(x=>+x.dataset.score<+option.dataset.score)||null)
  }
  const terms=[...new Set([title,...(wide?[normal(title),b.jaTitle,b.enTitle,work(b)?.ja,work(b)?.en,title.split(/[：:（(【]/)[0]]:[])].filter(Boolean))]
  const matches=terms.map(t=>ranker(t,""))
  const batch=items=>Promise.allSettled(items.filter(x=>{
    if(!x.title)return false
    if(code&&matchesISBN([x.isbn],code))return true
    if(!matches.length)return false
    if(/[一-龥]/.test(title))return terms.some(term=>coverRank(term,x.title))
    return matches.some(rank=>rank(x)>=3)
  }).slice(0,16).map(x=>
    add(publicCover(x.cover),[x.title,x.author,x.source,x.isbn].filter(Boolean).join(" · "),x)))
  const jobs=[]
  const sm=sanmin(code)
  if(sm)jobs.push(add(sm,"三民 · "+code,{isbn:code}))
  for(const request of catalogues(title,title?"":code))jobs.push(request.then(batch))
  if(wide&&title&&/^[一-龥]/.test(title)&&b.author) {
   const query=encodeURIComponent(normal(b.author)+" "+normal(title))
   jobs.push(json("https://itunes.apple.com/search?country=tw&media=ebook&limit=12&term="+query).then(r=>batch(r.results.map(x=>({source:"Apple TW",title:x.trackName,author:x.artistName,cover:x.artworkUrl100?.replace("100x100","600x600")})))))
  }
  const local=knownEdition(b)
  for(const x of [...editions,...picks,...works]){
   if(x!==local&&!(wide&&matches.some(rank=>rank(x)===5)))continue
   jobs.push(add(bundled[x.isbn+".jpg"]||bundled[x.asset],[x.title,x.author,x.isbn].join(" · "),x))
  }
  if(code){
    jobs.push(add("https://covers.openlibrary.org/b/isbn/"+code+"-L.jpg?default=false","Open Library · "+code,{isbn:code}))
    if(japanese(code)){
     jobs.push(original(code).then(batch))
     const jp=jpCode(code)
     jobs.push(add("https://thumbnail.image.rakuten.co.jp/@0_mall/book/cabinet/"+jp.slice(-4)+"/"+jp+".jpg","Rakuten · "+code,{isbn:code}))
    }
    jobs.push(chinese(code,code).then(batch))
  }
  const google=q=>json("https://www.googleapis.com/books/v1/volumes?maxResults=16&q="+q).then(r=>batch((r.items||[]).map(({volumeInfo:x})=>({source:"Google Books",title:x.title,author:x.authors?.join(", "),isbn:x.industryIdentifiers?.find(i=>i.type.startsWith("ISBN"))?.identifier,cover:x.imageLinks?.thumbnail?.replace("http:","https:")}))))
  if(code)jobs.push(google("isbn:"+code))
  for(const t of terms.slice(0,4)){
   const query=encodeURIComponent(t)
   jobs.push(json("https://openlibrary.org/search.json?limit=12&fields=title,author_name,cover_i&title="+query).then(r=>batch(r.docs.map(x=>({source:"Open Library",title:x.title,author:x.author_name?.join(", "),cover:x.cover_i&&"https://covers.openlibrary.org/b/id/"+x.cover_i+"-L.jpg"})))))
   if(!code||wide)jobs.push(google("intitle:"+query))
   if((!code||wide)&&/[一-龥]/.test(t))jobs.push(chinese(t,"").then(batch))
   const regions=wide&&t===title?["hk","tw","jp","us"]:[/[ぁ-ヿ]/.test(t)?"jp":"hk"]
   for(const region of regions)jobs.push(json("https://itunes.apple.com/search?country="+region+"&media=ebook&limit=12&term="+query).then(r=>batch(r.results.map(x=>({source:"Apple "+region.toUpperCase(),title:x.trackName,author:x.artistName,cover:x.artworkUrl100?.replace("100x100","600x600")})))))
  }
  await Promise.allSettled(jobs)
  button.disabled=more.disabled=false
  hint.textContent=panel.children.length?panel.children.length+" covers · Tap to preview, then save the book.":""
  if(!panel.children.length)panel.textContent="No covers loaded. Try a title or choose a photo."
  if(button.textContent.startsWith("Finding"))button.textContent="Find covers"
 }
}
function bookcase(list,fn){
 const box=document.createElement("div")
 box.className="case"
 box.innerHTML='<div class="nap" aria-hidden="true"><svg viewBox="0 0 100 60" fill="#ffb057" stroke="#483149" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><path d="M27 54Q19 27 60 24Q92 20 90 53Z"/><path d="M57 25l4 10 5-11M73 25l3 9 3-7" fill="#ba5940"/><path d="M79 39Q108 59 59 53" fill="none" stroke-width="10"/><path d="M79 39Q108 59 59 53" fill="none" stroke="#ffb057" stroke-width="5"/><path d="M9 33L8 16 22 25Q28 23 34 25L47 16 46 34Q56 55 27 55Q1 55 9 33Z"/><path d="M15 37q4 5 8 0m9 0q4 5 8 0m-14 6h3M3 42l8 1m33 0 8-2" fill="none"/><ellipse cx="22" cy="53" rx="8" ry="4"/><ellipse cx="40" cy="53" rx="8" ry="4"/></svg>z Z</div>'
 const colors=["#bc4157","#356494","#27796e","#845296","#b35323","#3c507c","#a43565","#367052"]
 list.forEach((b,i)=>{
  const spine=document.createElement("button"),shown=display(b,data.lpNames||"ja")
  spine.title=[shown.title,shown.author,b.location].filter(Boolean).join(" · ")
  spine.setAttribute("aria-label",spine.title)
  spine.style.setProperty("--ink",colors[i%colors.length])
  spine.style.height=(150+(i*29+shown.title.length*7)%41)+"px";spine.style.setProperty("--h",spine.style.height)
  spine.innerHTML='<span>'+E(shown.title)+'</span><b>'+(b.favorite?"♥":"✦")+'</b>'
  spine.onclick=()=>fn(b)
  if(page==="home"&&b.id){
   const shortcut=spine.querySelector("b")
   shortcut.textContent="＋";shortcut.title="Update progress"
   shortcut.onclick=e=>{e.stopPropagation();quickProgress(b)}
  }
  box.append(spine)
 })
 out.append(box)
 box.firstChild.hidden=localStorage.getItem("reading-cat")==="off"
 box.firstChild.insertAdjacentHTML("beforeend",'<svg class="climber" viewBox="0 0 64 96" fill="#ffb057" stroke="#483149" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M37 69Q60 92 55 65" fill="none" stroke-width="8"/><path d="M37 69Q60 92 55 65" fill="none" stroke="#ffb057" stroke-width="4"/><path d="M18 37Q8 74 25 75L23 83Q31 88 34 74Q54 73 43 36Z"/><path d="M21 45Q6 42 13 14Q20 9 21 18L22 30M44 47Q55 47 53 24Q49 18 45 26L44 34"/><path d="M15 25L14 8 26 17H36L47 7 48 27Q53 43 31 43Q10 43 15 25Z"/><path d="M23 27v3m15-3v3m-9 4h3m-15 18 9 3-10 2m25 3-8 3 8 2" fill="none"/></svg>')
}

function organize(field="customShelves",previous=""){
 const initial=books.slice(),locationMode=field==="location"
 modal('<h2>Organize books</h2><form id=organizer><div class="kind"><button type=button value=customShelves>Bookshelves</button><button type=button value=tags>Tags</button><button type=button value=location>Locations</button></div><label>Choose or create<select name=existing></select></label><label>'+(locationMode?"Location":field==="tags"?"Tag":"Shelf")+' name<input name=labelName required value="'+E(previous)+'" placeholder="'+(locationMode?"Study, shelf 2":field==="tags"?"Japanese fiction":"Book club")+'"></label><label>Choose books<input type=search placeholder="Filter by title or author" name=query></label><div class=chooseBooks></div><p id=chosen></p><button class=green>Save changes</button>'+(previous?'<button type=button id=dropLabel>Remove '+(locationMode?"location":field==="tags"?"tag":"shelf")+'</button>':"")+'</form>')
 const form=$("#organizer"),f=form.elements
 for(const button of form.querySelectorAll(".kind button")){
  button.setAttribute("aria-pressed",button.value===field)
  button.onclick=()=>organize(button.value)
 }
 f.existing.add(new Option(locationMode?"＋ New location":field==="tags"?"＋ New tag":"＋ New shelf",""))
 for(const name of names(initial,field))f.existing.add(new Option(name,name,false,previous===name))
 f.existing.onchange=()=>organize(field,f.existing.value)
 const chosen=new Set(previous?initial.filter(b=>has(b,field,previous)).map(b=>b.id):[])
 function count(){$("#chosen").textContent=initial.length?chosen.size+(locationMode?" selected · Each book has one private location. Saving moves selected books here.":" selected · Removing a label keeps your books."):"Add a book to your library first."}
 for(const b of initial){
  const row=document.createElement("label"),check=document.createElement("input")
  check.type="checkbox";check.checked=chosen.has(b.id)
  check.onchange=()=>{if(check.checked)chosen.add(b.id);else chosen.delete(b.id);count()}
  row.append(check,[b.title,b.author,locationMode&&b.location].filter(Boolean).join(" · "))
  row.dataset.search=normal([b.title,b.author,b.isbn,b.jaTitle,b.enTitle,b.location].join(" "))
  $(".chooseBooks").append(row)
 }
 count()
 f.query.oninput=()=>{for(const row of $(".chooseBooks").children)row.hidden=!row.dataset.search.includes(normal(f.query.value))}
 function save(remove){
  if(initial.length!==books.length||initial.some((b,i)=>books[i]?.id!==b.id||books[i]._v!==b._v))return alert("Your library changed. Reopen Organize to see the latest books.")
  const name=f.labelName.value.trim()
  if(!remove){
   if(!name)return alert("Enter a name.")
   if(!locationMode&&/[,，、]/.test(name))return alert("Enter one name without commas.")
   if(!chosen.size)return alert("Select at least one book.")
   if(names(books,field).some(x=>x!==previous&&labelKey(x)===labelKey(name)))return alert("Choose the existing name above to edit its books.")
  }
  const next=books.map(b=>{
   const had=previous&&has(b,field,previous)
   const want=!remove&&chosen.has(b.id)
   if(!had&&!want)return b
   if(locationMode){
    const location=want?name:""
    return b.location===location?b:stamp({...b,location})
   }
   const values=labels(b[field]).filter(x=>labelKey(x)!==labelKey(previous))
   if(want)values.push(name)
   if(had&&want&&name===previous)return b
   return stamp({...b,[field]:values})
  })
  if(remove)delete filters[field]
  else{filters={[field]:name};tab=0}
  persist(next)
 }
 form.onsubmit=e=>{e.preventDefault();save(false)}
 if(previous)$("#dropLabel").onclick=()=>{if(confirm("Remove “"+previous+"” from all books? Your books will stay in your library."))save(true)}
}
function quickProgress(b){
 const status=b.status==="Finished"?"Finished":"Reading"
 modal('<h2>Update progress</h2><b class=quickTitle>'+E(b.title)+'</b><form id=quickForm><div class=tracking><label>Current page<input type=number min=0 max=999999 inputmode=numeric name=current value="'+E(b.current)+'"></label><label>Total pages<input type=number min=1 max=999999 inputmode=numeric name=total value="'+E(b.total)+'"></label><output aria-live=polite></output></div><label>Reading status<select name=status>'+statuses.slice(1).map(s=>'<option '+(s===status?"selected":"")+'>'+s+'</option>').join("")+'</select></label><label>Finished on (optional)<input type=date name=date min="'+E(b.started)+'" value="'+E(b.date)+'"></label><button class=green>Save progress</button> <button type=button id=fullEdit>Edit book</button></form>')
 const form=$("#quickForm"),f=form.elements
 function paint(){
  const done=f.status.value==="Finished"
  f.date.closest("label").hidden=!done
  f.date.disabled=!done
  f.current.readOnly=done&&!!f.total.value
  if(f.current.readOnly)f.current.value=f.total.value
  const item={...b,...Object.fromEntries(new FormData(form))}
  f.current.setCustomValidity(+item.total&&+item.current>+item.total?"Current page exceeds total pages.":"")
  const output=form.querySelector("output")
  output.textContent=progress(item)||"Add a page count to track your progress."
  if(+item.total){
   const bar=document.createElement("progress");bar.max=+item.total;bar.value=+item.current||0;output.append(bar)
  }
 }
 form.oninput=paint;paint()
 $("#fullEdit").onclick=()=>edit(b)
 form.onsubmit=e=>{
  e.preventDefault()
  const current=books.find(book=>book.id===b.id)
  if(!current||current._v!==b._v)return alert("This book changed. Reopen it to see the latest version.")
  const updated={...b,...Object.fromEntries(new FormData(form))}
  updated.updates=recordUpdate(b,updated)
  persist([stamp(updated),...books.filter(x=>x.id!==b.id)])
 }
}

function houseRooms(){
 const layout=data.floorPlan?JSON.parse(data.floorPlan):starter
 return roomsFor(layout,books)
}
function receiveHouse(value){
 if(typeof value!=="string"||value===data.floorPlan)return
 try{
  const layout=JSON.parse(value)
  if(!Array.isArray(layout)||!layout.every(r=>Array.isArray(r)&&typeof r[0]==="string"&&Array.isArray(r[1])&&r[1].every(s=>typeof s==="string")))return
  data.floorPlan=value
  if(page==="house")showHouse(currentRoom)
 }catch{}
}
function saveHouse(rooms,next,room){
 const plan=JSON.stringify(buildLayout(rooms))
 const before=data.floorPlan
 try{data.floorPlan=plan}catch{return alert("Storage full. Your house could not be saved.")}
 currentRoom=room
 if(!persist(next)){data.floorPlan=before||"";return}
 if(live)live.saveHouse(plan).catch(()=>alert("Room layout saved on this device. Could not sync the layout."))
}
$("#house").onclick=()=>{showHouse("");out.scrollIntoView()}
function showHouse(name){
 active("house")
 input.value="";photo=""
 const rooms=houseRooms()
 const room=rooms.find(r=>labelKey(r.name)===labelKey(name))
 currentRoom=room?.name||""
 out.innerHTML='<div class="houseBar"><button id=upstairs></button><button id=addSpace></button></div><div class="floor"></div>'
 const floor=$(".floor")
 $("#upstairs").textContent=room?"‹ My house":"‹ My library"
 $("#upstairs").onclick=()=>{if(room)showHouse("");else $("#home").click()}
 $("#addSpace").textContent=room?"＋ New shelf":"＋ New room"
 $("#addSpace").onclick=()=>spaceEditor(room)
 if(!room){
  floor.innerHTML='<h2>My house</h2><p>Choose a room to see its shelves.</p><div class="cottage">'+roof+'<div class="rooms"></div></div>'
  rooms.forEach((r,i)=>{
   const tile=document.createElement("button")
   tile.className="roomTile"
   tile.innerHTML=scene(i,r.count)+'<b>'+E(r.name)+'</b><span>'+r.shelves.length+(r.shelves.length===1?" shelf":" shelves")+' · '+r.count+(r.count===1?" book":" books")+'</span>'
   tile.onclick=()=>{showHouse(r.name);out.scrollIntoView()}
   $(".rooms").append(tile)
  })
  const loose=books.filter(b=>!address(b.location)[0])
  if(loose.length){
   const details=document.createElement("details")
   details.innerHTML="<summary>Unplaced books · "+loose.length+"</summary><p>Tap a book to choose its home location.</p>"
   details.className="unplaced"
   for(const b of loose){
    const button=document.createElement("button")
    button.textContent=b.title;button.onclick=()=>edit(b);details.append(button)
   }
   floor.append(details)
  }
  return
 }
 floor.innerHTML='<div class="roomHeading"><div><h2>'+E(room.name)+'</h2><span>'+room.count+' books</span></div><button id=renameRoom>Edit room</button></div>'
 $("#renameRoom").onclick=()=>spaceEditor(room,null,true)
 if(!room.shelves.length)floor.insertAdjacentHTML("beforeend","<p>Add a shelf to start placing books here.</p>")
 for(const shelf of room.shelves){
  const area=document.createElement("div")
  area.className="houseShelf"
  area.innerHTML='<div class="roomHeading"><h3>'+E(shelf.name)+' · '+shelf.books.length+'</h3><button>Edit shelf</button></div><div class="ledge"></div><button class="placeBook">＋ Place books</button>'
  area.querySelector("button").onclick=()=>spaceEditor(room,shelf)
  area.querySelector(".placeBook").onclick=()=>spaceEditor(room,shelf,false,true)
  const ledge=area.querySelector(".ledge")
  if(!shelf.books.length)ledge.innerHTML='<span>Empty shelf</span>'
  for(const b of shelf.books){
   const card=document.createElement("button"),title=display(b,data.lpNames||"ja").title
   card.title=title;card.setAttribute("aria-label",title)
   card.innerHTML='<div class="cover">'+E(title)+cover(b)+'</div>'
   card.onclick=()=>edit(b);ledge.append(card)
  }
  floor.append(area)
 }
}
function spaceEditor(room,shelf=null,renameRoom=false,placing=false){
 const initial=books.slice(),rooms=houseRooms(),plan=data.floorPlan
 const isRoom=!room||renameRoom
 const original=isRoom?room?.name:shelf?.name
 const kind=isRoom?"room":"shelf"
 const heading=placing?"Place books":(original?"Edit ":"New ")+kind
 modal('<h2>'+heading+'</h2><form id=space><label>'+(isRoom?"Room name":E(room.name)+" · Shelf name")+'<input name=spaceName maxlength=80 required placeholder="'+(isRoom?"Bedroom":"Top shelf")+'" value="'+E(original||"")+'"></label><div id=placement></div><button class=green>Save changes</button> '+(original&&!placing?'<button type=button id=dropSpace>Remove '+kind+'</button>':"")+'</form>')
 const form=$("#space"),chosen=new Set((shelf?.books||[]).map(b=>b.id))
 if(isRoom&&!room)$("#placement").innerHTML='<label>First shelf<input name=first required maxlength=80 value="Main shelf"></label>'
 if(!isRoom){
  $("#placement").innerHTML='<label>Move books here<input type=search placeholder="Filter by title, author or ISBN"></label><div class=chooseBooks></div><p id=placeCount></p>'
  const count=()=>$("#placeCount").textContent=chosen.size+" selected. Unchecked books on this shelf become unplaced."
  for(const b of initial){
   const row=document.createElement("label"),check=document.createElement("input")
   check.type="checkbox";check.checked=chosen.has(b.id)
   check.onchange=()=>{if(check.checked)chosen.add(b.id);else chosen.delete(b.id);count()}
   row.append(check,[b.title,b.author,b.location].filter(Boolean).join(" · "))
   row.dataset.search=normal([b.title,b.author,b.isbn].join(" "))
   $(".chooseBooks").append(row)
  }
  count()
  $("#placement input").oninput=e=>{for(const r of $(".chooseBooks").children)r.hidden=!r.dataset.search.includes(normal(e.target.value))}
 }
 function save(remove){
  if(plan!==data.floorPlan||books.length!==initial.length||books.some((b,i)=>b.id!==initial[i].id||b._v!==initial[i]._v))return alert("Your library changed. Reopen this room to see the latest books.")
  const name=form.elements.spaceName.value.trim()
  const first=form.elements.first?.value.trim()
  const target=room&&rooms.find(r=>r.name===room.name)
  const list=isRoom?rooms:target.shelves
  if(!remove){
   if(!name||(!room&&!first)||/[,，›]/.test(name+(first||"")))return alert("Use a name without commas or ›.")
   if(list.some(x=>x.name!==original&&labelKey(x.name)===labelKey(name)))return alert("That name is already in use.")
  }
  if(original){
   const index=list.findIndex(x=>x.name===original)
   if(remove)list.splice(index,1)
   else list[index].name=name
  }else list.push(isRoom?{name,shelves:[{name:first}]}:{name})
  const next=books.map(b=>{
   const [oldRoom,oldShelf]=address(b.location)
   const inside=room&&labelKey(room.name)===labelKey(oldRoom)
   let location
   if(isRoom){
    if(!inside)return b
    location=remove?"":locationOf(name,oldShelf)
   }else if(!remove&&chosen.has(b.id))location=locationOf(room.name,name)
   else if(inside&&shelf&&labelKey(oldShelf)===labelKey(shelf.name))location=""
   else return b
   return location===b.location?b:stamp({...b,location})
  })
  saveHouse(rooms,next,isRoom?(remove?"":name):room.name)
 }
 form.onsubmit=e=>{e.preventDefault();save(false)}
 if($("#dropSpace"))$("#dropSpace").onclick=()=>{if(confirm("Remove this "+kind+"? Its books will stay in your library as unplaced."))save(true)}
}
