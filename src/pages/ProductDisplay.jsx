import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import API from "../services/api";

// ─── Customer screen (opened on the chosen monitor) ──────────
// Slideshow background + paged product grid. Data arrives via postMessage.
const CUSTOMER_HTML = `<!doctype html><html><head><meta charset="utf-8"><title>Customer display</title>
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%;font-family:'DM Sans',system-ui,sans-serif;color:#fff;overflow:hidden;background:#0f1d16}
.bg{position:fixed;inset:0;opacity:0;animation:fade 24s infinite}
.b1{background:radial-gradient(circle at 15% 15%,#f2b01e55,transparent 45%),linear-gradient(135deg,#14231c,#1f4a35)}
.b2{animation-delay:6s;background:radial-gradient(circle at 85% 25%,#c8442b66,transparent 45%),linear-gradient(135deg,#2a1712,#14231c)}
.b3{animation-delay:12s;background:radial-gradient(circle at 25% 85%,#7fb99a55,transparent 50%),linear-gradient(135deg,#0f2a2e,#14231c)}
.b4{animation-delay:18s;background:radial-gradient(circle at 75% 75%,#f2b01e44,transparent 50%),linear-gradient(135deg,#1c1a0e,#14231c)}
@keyframes fade{0%{opacity:0}6%,25%{opacity:1}31%,100%{opacity:0}}
.wrap{position:relative;height:100%;display:flex;flex-direction:column;padding:3vw 4vw}
.top{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2.2vw}
.top h1{font-size:3.4vw;letter-spacing:-.03em;font-weight:700}
.top span{font-size:1.4vw;opacity:.65}
.grid{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:1.6vw;min-height:0}
.c{background:rgba(255,255,255,.1);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.16);border-radius:1.6vw;overflow:hidden;display:flex;flex-direction:column;animation:in .6s ease both}
@keyframes in{from{opacity:0;transform:translateY(14px)}}
.im{flex:1;min-height:0;background:rgba(255,255,255,.92);display:grid;place-items:center}
.im img{width:100%;height:100%;object-fit:contain}
.im i{font-style:normal;color:#7b867f;font-size:1.2vw}
.in{padding:1.1vw 1.3vw}
.cat{font-size:1vw;opacity:.65}
.nm{font-size:1.6vw;font-weight:700;margin:.2vw 0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.pr{font-size:2.2vw;font-weight:800;color:#f2b01e}
.pr small{font-size:1.1vw;color:#fff;opacity:.7;font-weight:500}
.dots{display:flex;gap:.6vw;justify-content:center;margin-top:1.6vw}
.dots b{width:.7vw;height:.7vw;border-radius:50%;background:rgba(255,255,255,.3)}
.dots b.on{background:#f2b01e}
.empty{flex:1;display:grid;place-items:center;text-align:center}
.empty h2{font-size:6vw;letter-spacing:-.03em}.empty p{font-size:2vw;opacity:.7;margin-top:1vw}
.hint{position:fixed;bottom:12px;right:18px;font-size:12px;opacity:.4}
@media (prefers-reduced-motion:reduce){.bg{animation:none}.b1{opacity:1}.c{animation:none}}
</style></head><body>
<div class="bg b1"></div><div class="bg b2"></div><div class="bg b3"></div><div class="bg b4"></div>
<div class="wrap" id="root"></div>
<div class="hint">Click for full screen</div>
<script>
var items=[],page=0,timer=null,PER=8;
document.body.addEventListener('click',function(){var d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().catch(function(){});});
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function render(){
 var root=document.getElementById('root');root.innerHTML='';
 if(!items.length){var em=el('div','empty');var w=el('div');w.appendChild(el('h2',null,'Welcome'));w.appendChild(el('p',null,'Fresh stock, fair prices'));em.appendChild(w);root.appendChild(em);return;}
 var pages=Math.ceil(items.length/PER);if(page>=pages)page=0;
 var top=el('div','top');top.appendChild(el('h1',null,'Our Products'));top.appendChild(el('span',null,items.length+' available'));root.appendChild(top);
 var g=el('div','grid');
 items.slice(page*PER,page*PER+PER).forEach(function(p,i){
  var c=el('div','c');c.style.animationDelay=(i*70)+'ms';
  var im=el('div','im');
  if(p.image){var img=document.createElement('img');img.src=p.image;img.alt=p.name;img.onerror=function(){im.innerHTML='';im.appendChild(el('i',null,'No image'));};im.appendChild(img);}
  else im.appendChild(el('i',null,'No image'));
  var inf=el('div','in');inf.appendChild(el('div','cat',p.category));inf.appendChild(el('div','nm',p.name));
  var pr=el('div','pr','₹'+Number(p.price||0).toFixed(2));if(p.unit){pr.appendChild(el('small',null,' / '+p.unit));}
  inf.appendChild(pr);c.appendChild(im);c.appendChild(inf);g.appendChild(c);
 });
 root.appendChild(g);
 if(pages>1){var d=el('div','dots');for(var i=0;i<pages;i++){var b=el('b',i===page?'on':'');d.appendChild(b);}root.appendChild(d);}
}
function schedule(){clearInterval(timer);if(Math.ceil(items.length/PER)>1)timer=setInterval(function(){page=(page+1)%Math.ceil(items.length/PER);render();},8000);}
window.addEventListener('message',function(e){var d=e.data;if(!d||d.type!=='products')return;items=d.items||[];page=0;render();schedule();});
render();
</script></body></html>`;

// ─── Monitor picker ──────────────────────────────────────────
function ScreenPicker({ items }) {
  const [open, setOpen] = useState(false);
  const [screens, setScreens] = useState([]);
  const [active, setActive] = useState(false);
  const [note, setNote] = useState("");
  const win = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const send = useCallback(() => {
    if (win.current && !win.current.closed)
      win.current.postMessage({ type: "products", items: itemsRef.current }, "*");
  }, []);

  useEffect(() => { send(); }, [items, send]); // live sync

  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      if (!win.current || win.current.closed) { setActive(false); clearInterval(t); }
    }, 800);
    return () => clearInterval(t);
  }, [active]);

  useEffect(() => () => win.current?.close(), []);

  const openMenu = async () => {
    setOpen((o) => !o);
    if (screens.length || !("getScreenDetails" in window)) return;
    try {
      const d = await window.getScreenDetails();
      setScreens(d.screens);
    } catch {
      setNote("Screen access blocked. A normal window will open instead.");
    }
  };

  const launch = (s) => {
    win.current?.close();
    const f = s
      ? `left=${s.availLeft ?? s.left},top=${s.availTop ?? s.top},width=${s.availWidth ?? s.width},height=${s.availHeight ?? s.height}`
      : "width=1100,height=680";
    const w = window.open("", "customer-display", f);
    if (!w) { setNote("Popup blocked. Allow popups for this site and try again."); return; }
    w.document.open(); w.document.write(CUSTOMER_HTML); w.document.close();
    win.current = w;
    setActive(true); setOpen(false); setNote("");
    setTimeout(send, 200);
  };

  return (
    <div className="pd-screen">
      {active ? (
        <button className="pd-btn live" onClick={() => { win.current?.close(); setActive(false); }}>
          <i /> Showing on customer screen · Stop
        </button>
      ) : (
        <button className="pd-btn dark" onClick={openMenu}>🖥️ Show on customer screen</button>
      )}
      {open && (
        <div className="pd-menu">
          <p>Choose a monitor</p>
          {screens.length ? screens.map((s, i) => (
            <button key={i} onClick={() => launch(s)}>
              <b>{s.label || `Screen ${i + 1}`}</b>
              <span>{s.width}×{s.height}{s.isPrimary ? " · this screen" : ""}</span>
            </button>
          )) : (
            <button onClick={() => launch(null)}>
              <b>Open window</b><span>Drag it to the other monitor, then click once for full screen</span>
            </button>
          )}
        </div>
      )}
      {note && <small className="pd-note">{note}</small>}
    </div>
  );
}

export default function ProductDisplay() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { loadProducts(); }, []);

  const loadProducts = async () => {
    try {
      setLoading(true); setError("");
      const res = await API.get("/products");
      const data = res.data.data || res.data.products || [];
      setProducts(data.filter((p) => !p.status || p.status.toLowerCase() === "active"));
    } catch (err) {
      console.error(err);
      setError("Unable to load products. Check your connection and try again.");
    } finally { setLoading(false); }
  };

  const categories = useMemo(
    () => ["All", ...new Set(products.map((p) => p.category).filter(Boolean))], [products]);

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) =>
      ((p.product_name || "").toLowerCase().includes(q) ||
        (p.product_code || "").toLowerCase().includes(q) ||
        (p.barcode || "").toLowerCase().includes(q)) &&
      (category === "All" || p.category === category));
  }, [products, search, category]);

  const toggleProduct = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const selectedProducts = useMemo(() => products.filter((p) => selected.includes(p.id)), [products, selected]);

  // Plain data sent to the customer screen
  const screenItems = useMemo(() => selectedProducts.map((p) => ({
    id: p.id, name: p.product_name || "", category: p.category || "General",
    price: Number(p.selling_price || 0), unit: p.price_unit || "", image: p.image || "",
  })), [selectedProducts]);

  const selectAll = () => {
    const ids = filteredProducts.map((p) => p.id);
    setSelected((prev) => [...new Set([...prev, ...ids])]);
  };
  const clearSelection = () => setSelected([]);

  const Card = ({ p, pick }) => {
    const on = pick && selected.includes(p.id);
    return (
      <div className={`pd-card ${on ? "active" : ""} ${pick ? "pick" : ""}`}
        onClick={pick ? () => toggleProduct(p.id) : undefined}
        role={pick ? "button" : undefined} tabIndex={pick ? 0 : undefined} aria-pressed={pick ? on : undefined}
        onKeyDown={pick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggleProduct(p.id)) : undefined}>
        {pick && <span className="pd-check">{on ? "✓" : ""}</span>}
        <div className="pd-image">
          {p.image ? <img src={p.image} alt={p.product_name} loading="lazy" /> : <span className="pd-no-image">No image</span>}
        </div>
        <div className="pd-info">
          <div className="pd-category">{p.category || "General"}</div>
          <div className="pd-name">{p.product_name}</div>
          <div className="pd-price">
            ₹{Number(p.selling_price || 0).toFixed(2)}
            {p.price_unit && <small> / {p.price_unit}</small>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="pd-page">
      <style>{CSS}</style>

      {preview ? (
        <div className="pd-preview">
          <div className="pd-preview-header">
            <div>
              <h1>Our Products</h1>
              <p className="pd-muted">{selectedProducts.length} products available</p>
            </div>
            <button className="pd-btn dark" onClick={() => setPreview(false)}>Back to edit</button>
          </div>
          {selectedProducts.length === 0 ? (
            <div className="pd-empty">No products selected.</div>
          ) : (
            <div className="pd-grid">{selectedProducts.map((p) => <Card key={p.id} p={p} />)}</div>
          )}
        </div>
      ) : (
        <>
          <header className="pd-header">
            <div>
              <h2>Product display</h2>
              <p className="pd-muted">Pick the products customers should see, then send them to a second screen.</p>
            </div>
            <div className="pd-actions">
              <button className="pd-btn" onClick={loadProducts}>Refresh</button>
              <button className="pd-btn" onClick={() => setPreview(true)} disabled={!selected.length}>
                Preview ({selected.length})
              </button>
            </div>
          </header>

          <div className="pd-tools">
            <input className="pd-search" placeholder="Search name, code or barcode" value={search}
              onChange={(e) => setSearch(e.target.value)} />
            <div className="pd-chips" role="tablist" aria-label="Category">
              {categories.map((c) => (
                <button key={c} className={category === c ? "on" : ""} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
          </div>

          <div className="pd-count">
            <span>{filteredProducts.length} shown · {selected.length} selected</span>
            <span>
              <button className="pd-link" onClick={selectAll}>Select all shown</button>
              <button className="pd-link" onClick={clearSelection}>Clear</button>
            </span>
          </div>

          {loading ? (
            <div className="pd-grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="pd-skel" />)}</div>
          ) : error ? (
            <div className="pd-empty">
              <p>{error}</p>
              <button className="pd-btn dark" onClick={loadProducts}>Try again</button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="pd-empty">No products match your search.</div>
          ) : (
            <div className="pd-grid">{filteredProducts.map((p) => <Card key={p.id} p={p} pick />)}</div>
          )}

          {/* Sticky bar: monitor connection */}
          <div className="pd-bar">
            <div className="pd-bar-info">
              <b>{selected.length}</b> product{selected.length === 1 ? "" : "s"} ready
              <small>Changes appear on the customer screen instantly.</small>
            </div>
            <ScreenPicker items={screenItems} />
          </div>
        </>
      )}
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=DM+Sans:wght@400;500;600;700&display=swap');
.pd-page{--ink:#14231c;--ink2:#1f4a35;--chalk:#f3f5f0;--line:#dde3da;--mute:#68766d;--gold:#f2b01e;--leaf:#2f7a4f;
 min-height:100vh;padding:28px 28px 110px;background:var(--chalk);color:var(--ink);font-family:'DM Sans',system-ui,sans-serif}
.pd-page *{box-sizing:border-box}
.pd-page button{font-family:inherit;cursor:pointer}
.pd-page :focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.pd-header{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:22px}
.pd-header h2{margin:0;font:800 30px 'Bricolage Grotesque',sans-serif;letter-spacing:-.03em}
.pd-muted{margin:5px 0 0;color:var(--mute);font-size:14px}
.pd-actions{display:flex;gap:8px}
.pd-btn{border:1.5px solid var(--line);background:#fff;color:var(--ink);font-weight:600;font-size:14px;padding:11px 16px;border-radius:12px}
.pd-btn:hover:not(:disabled){border-color:#a9d1b9}
.pd-btn:disabled{opacity:.45;cursor:not-allowed}
.pd-btn.dark{background:var(--ink);border-color:var(--ink);color:#fff}
.pd-btn.dark:hover{background:var(--ink2)}
.pd-btn.live{background:var(--gold);border-color:var(--gold);color:var(--ink);display:flex;align-items:center;gap:8px}
.pd-btn.live i{width:8px;height:8px;border-radius:50%;background:var(--ink);animation:pd-pulse 1.4s infinite}
@keyframes pd-pulse{50%{opacity:.25}}

.pd-tools{display:flex;flex-direction:column;gap:12px;margin-bottom:14px}
.pd-search{width:100%;padding:14px 16px;font-size:15px;border:2px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font-family:inherit}
.pd-chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
.pd-chips button{white-space:nowrap;padding:8px 15px;border-radius:999px;border:1.5px solid var(--line);background:#fff;font-size:13px;font-weight:600;color:var(--ink)}
.pd-chips button.on{background:var(--ink2);border-color:var(--ink2);color:#fff}
.pd-count{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;font-size:13.5px;color:var(--mute)}
.pd-link{border:0;background:none;color:var(--ink2);font-weight:700;font-size:13px;margin-left:14px;text-decoration:underline}

.pd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px}
.pd-card{position:relative;background:#fff;border:2px solid transparent;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(20,35,28,.06)}
.pd-card.pick{cursor:pointer;transition:border-color .15s,box-shadow .15s}
.pd-card.pick:hover{box-shadow:0 8px 22px rgba(20,35,28,.1)}
.pd-card.active{border-color:var(--ink2);background:#f2f8f4}
.pd-image{height:160px;background:#eef1ec;display:grid;place-items:center}
.pd-image img{width:100%;height:100%;object-fit:contain}
.pd-no-image{color:#9aa69f;font-size:13px}
.pd-info{padding:13px 14px 15px}
.pd-category{color:var(--mute);font-size:12px}
.pd-name{font-weight:700;margin:3px 0 8px;overflow-wrap:anywhere}
.pd-price{font:800 20px 'Bricolage Grotesque',sans-serif;color:var(--leaf)}
.pd-price small{font:500 12px 'DM Sans',sans-serif;color:var(--mute)}
.pd-check{position:absolute;top:10px;right:10px;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:rgba(20,35,28,.25);color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px;z-index:1}
.pd-card.active .pd-check{background:var(--ink2)}
.pd-skel{height:260px;border-radius:16px;background:linear-gradient(90deg,#e8ece6,#f5f7f3,#e8ece6);background-size:200% 100%;animation:pd-sk 1.3s infinite}
@keyframes pd-sk{to{background-position:-200% 0}}
.pd-empty{padding:56px 16px;text-align:center;color:var(--mute);background:#fff;border-radius:16px;display:flex;flex-direction:column;gap:14px;align-items:center}
.pd-empty p{margin:0}

.pd-bar{position:fixed;left:0;right:0;bottom:0;z-index:20;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:14px 28px;background:linear-gradient(135deg,var(--ink),var(--ink2));color:#fff;box-shadow:0 -10px 30px rgba(20,35,28,.2)}
.pd-bar-info{font-size:15px}.pd-bar-info b{font:800 24px 'Bricolage Grotesque',sans-serif;margin-right:4px}
.pd-bar-info small{display:block;font-size:12px;opacity:.65;margin-top:2px}
.pd-screen{position:relative}
.pd-bar .pd-btn.dark{background:var(--gold);border-color:var(--gold);color:var(--ink);padding:13px 20px}
.pd-menu{position:absolute;right:0;bottom:calc(100% + 10px);min-width:270px;background:#fff;color:var(--ink);border-radius:14px;padding:8px;box-shadow:0 16px 40px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:3px}
.pd-menu p{margin:6px 8px 2px;font-size:12px;font-weight:600;color:var(--mute)}
.pd-menu button{text-align:left;background:none;border:0;padding:10px;border-radius:10px;display:flex;flex-direction:column;gap:2px;color:var(--ink)}
.pd-menu button:hover{background:var(--chalk)}
.pd-menu b{font-size:14px}.pd-menu span{font-size:12px;color:var(--mute)}
.pd-note{position:absolute;right:0;bottom:calc(100% + 6px);width:260px;background:#fbe4de;color:#a3321c;padding:8px 10px;border-radius:10px;font-size:12px}

.pd-preview{min-height:100vh;margin:-28px -28px -110px;padding:34px;background:#fff}
.pd-preview-header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:26px}
.pd-preview-header h1{margin:0;font:800 38px 'Bricolage Grotesque',sans-serif;letter-spacing:-.03em}
.pd-preview .pd-grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
.pd-preview .pd-card{border-color:var(--line)}
.pd-preview .pd-image{height:210px}.pd-preview .pd-name{font-size:18px}.pd-preview .pd-price{font-size:26px}

@media (max-width:600px){
 .pd-page{padding:16px 14px 130px}
 .pd-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .pd-image{height:120px}.pd-info{padding:10px}
 .pd-bar{flex-direction:column;align-items:stretch;padding:12px 14px}
 .pd-screen .pd-btn{width:100%;justify-content:center}
 .pd-menu{right:0;left:0}
 .pd-preview{margin:-16px -14px -130px;padding:18px}
}
@media (prefers-reduced-motion:reduce){.pd-btn.live i,.pd-skel{animation:none}}
`;