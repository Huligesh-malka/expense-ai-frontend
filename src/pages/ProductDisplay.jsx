import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

// ─── Static data ─────────────────────────────────────────────
const CATEGORIES = [
  ["electronics", "Electronics", "📱"], ["clothing", "Clothing", "👕"], ["food", "Food", "🍎"],
  ["medicine", "Medicine", "💊"], ["grocery", "Grocery", "🛒"], ["drinks", "Drinks", "🥤"],
  ["bakery", "Bakery", "🍞"], ["dairy", "Dairy", "🥛"], ["snacks", "Snacks", "🍪"],
  ["household", "Household", "🧹"], ["stationery", "Stationery", "✏️"], ["hardware", "Hardware", "🔧"],
  ["electrical", "Electrical", "💡"], ["personal-care", "Personal Care", "🧴"],
  ["pet-supplies", "Pet Supplies", "🐾"], ["other", "Other", "📦"],
].map(([value, label, icon]) => ({ value, label, icon }));

const UNITS = [
  ["kg", "Kilogram", "⚖️"], ["pcs", "Pieces", "📦"], ["l", "Liter", "🥤"], ["ml", "Milliliter", "🥤"],
  ["meter", "Meter", "📏"], ["feet", "Feet", "📏"], ["pack", "Pack", "📦"], ["box", "Box", "📦"],
  ["bottle", "Bottle", "🧴"], ["dozen", "Dozen", "📦"],
].map(([value, label, icon]) => ({ value, label, icon }));

const CATEGORY_UNITS = {
  electronics: ["pcs", "box", "pack"], clothing: ["pcs", "meter", "feet"], food: ["kg", "pcs", "pack"],
  medicine: ["pcs", "box", "bottle", "pack"], grocery: ["kg", "pcs", "pack"],
  drinks: ["bottle", "l", "ml", "pack"], bakery: ["pcs", "kg", "pack"],
  dairy: ["l", "ml", "bottle", "pcs", "pack"], snacks: ["pcs", "pack", "box"],
  household: ["pcs", "pack", "bottle", "box"], stationery: ["pcs", "pack", "box"],
  hardware: ["pcs", "meter", "feet", "box"], electrical: ["pcs", "box", "pack"],
  "personal-care": ["pcs", "bottle", "pack"], "pet-supplies": ["kg", "pcs", "pack"],
  other: ["pcs", "kg", "l", "pack", "box"],
};
const DEFAULT_UNIT = {
  food: "kg", grocery: "kg", drinks: "bottle", dairy: "l", "pet-supplies": "kg",
};
const getAvailableUnits = (c) => UNITS.filter((u) => (CATEGORY_UNITS[c] || ["pcs", "kg", "pack"]).includes(u.value));
const getDefaultUnit = (c) => DEFAULT_UNIT[c] || "pcs";
const STEPS = ["Item", "Price", "Stock", "Extras", "Review"];

const EMPTY = {
  category: "", product_name: "", product_code: "", barcode: "", purchase_price: "", selling_price: "",
  price_per: 1, price_unit: "kg", stock: "", stock_unit: "kg", min_stock: 5, unit: "kg", tax: "0",
  image: "", description: "", expiry_date: "",
};

// ─── Customer display (second monitor) page ──────────────────
// Written into the popup. Slideshow background + live product card,
// updated by postMessage from the form.
const CUSTOMER_SCREEN_HTML = `<!doctype html><html><head><meta charset="utf-8"><title>Customer display</title>
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%;font-family:'DM Sans',system-ui,sans-serif;color:#fff;overflow:hidden;background:#0f1d16}
.slide{position:fixed;inset:0;opacity:0;animation:fade 24s infinite;background-size:cover}
.s1{background:radial-gradient(circle at 20% 20%,#f2b01e55,transparent 45%),linear-gradient(135deg,#14231c,#1f4a35)}
.s2{animation-delay:6s;background:radial-gradient(circle at 80% 30%,#c8442b66,transparent 45%),linear-gradient(135deg,#2a1712,#14231c)}
.s3{animation-delay:12s;background:radial-gradient(circle at 30% 80%,#7fb99a55,transparent 50%),linear-gradient(135deg,#0f2a2e,#14231c)}
.s4{animation-delay:18s;background:radial-gradient(circle at 70% 70%,#f2b01e44,transparent 50%),linear-gradient(135deg,#1c1a0e,#14231c)}
@keyframes fade{0%{opacity:0}6%,25%{opacity:1}31%,100%{opacity:0}}
.wrap{position:relative;height:100%;display:grid;place-items:center;padding:5vw;text-align:center}
.idle h1{font-size:7vw;letter-spacing:-.03em;font-weight:700}
.idle p{margin-top:1vw;font-size:2vw;opacity:.7}
.card{display:none;max-width:70vw}
.card .ic{font-size:11vw}
.card .nm{font-size:6vw;font-weight:700;letter-spacing:-.03em;margin-top:1vw}
.card .pr{font-size:9vw;font-weight:700;color:#f2b01e;margin-top:1vw}
.card .un{font-size:2vw;opacity:.75}
.card img{max-height:34vh;max-width:50vw;border-radius:2vw;margin-bottom:2vw}
.hint{position:fixed;bottom:16px;right:20px;font-size:12px;opacity:.45}
@media (prefers-reduced-motion:reduce){.slide{animation:none}.s1{opacity:1}}
</style></head><body>
<div class="slide s1"></div><div class="slide s2"></div><div class="slide s3"></div><div class="slide s4"></div>
<div class="wrap">
 <div class="idle" id="idle"><h1>Welcome</h1><p>Fresh stock, fair prices</p></div>
 <div class="card" id="card"><div class="ic" id="ic"></div><img id="im" alt="" hidden>
  <div class="nm" id="nm"></div><div class="pr" id="pr"></div><div class="un" id="un"></div></div>
</div>
<div class="hint">Click anywhere for full screen</div>
<script>
document.body.addEventListener('click',function(){var d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen().catch(function(){});});
window.addEventListener('message',function(e){
 var d=e.data;if(!d||d.type!=='product')return;
 var has=d.name&&d.name.trim().length>0;
 document.getElementById('idle').style.display=has?'none':'block';
 document.getElementById('card').style.display=has?'block':'none';
 if(!has)return;
 document.getElementById('ic').textContent=d.icon||'📦';
 document.getElementById('nm').textContent=d.name;
 document.getElementById('pr').textContent=d.price>0?'₹'+d.price.toFixed(2):'';
 document.getElementById('un').textContent=d.price>0?'per '+d.per+' '+d.unit:'';
 var im=document.getElementById('im');
 if(d.image){im.src=d.image;im.hidden=false;document.getElementById('ic').style.display='none';}
 else{im.hidden=true;document.getElementById('ic').style.display='block';}
});
</script></body></html>`;

// ─── Check badge ─────────────────────────────────────────────
function CheckBadge({ check, newLabel, existsLabel }) {
  if (!check || check.status === "idle") return null;
  const cls = check.status === "exists" ? "warn" : check.status === "new" ? "ok" : "wait";
  const text = check.status === "checking" ? "Checking…" : check.status === "exists" ? existsLabel : newLabel;
  return <span className={`ap-badge ${cls}`}><i />{text}</span>;
}

// ─── Monitor picker ──────────────────────────────────────────
function ScreenPicker({ form, category, price }) {
  const [open, setOpen] = useState(false);
  const [screens, setScreens] = useState([]);
  const [active, setActive] = useState(false);
  const [note, setNote] = useState("");
  const win = useRef(null);

  const payload = useCallback(() => ({
    type: "product", name: form.product_name, icon: category?.icon, price,
    per: form.price_per, unit: form.price_unit, image: form.image,
  }), [form.product_name, form.price_per, form.price_unit, form.image, category, price]);

  // Keep the customer screen in sync with the form
  useEffect(() => {
    if (win.current && !win.current.closed) win.current.postMessage(payload(), "*");
  }, [payload]);

  // Detect the popup being closed
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      if (!win.current || win.current.closed) { setActive(false); clearInterval(t); }
    }, 800);
    return () => clearInterval(t);
  }, [active]);

  const openPicker = async () => {
    setOpen((o) => !o);
    if (screens.length || !("getScreenDetails" in window)) return;
    try {
      const details = await window.getScreenDetails(); // asks permission once
      setScreens(details.screens);
    } catch {
      setNote("Screen access was blocked. Opening on the current screen instead.");
    }
  };

  const launch = (s) => {
    if (win.current && !win.current.closed) win.current.close();
    const f = s
      ? `left=${s.availLeft ?? s.left},top=${s.availTop ?? s.top},width=${s.availWidth ?? s.width},height=${s.availHeight ?? s.height}`
      : "width=1000,height=640";
    const w = window.open("", "customer-display", f);
    if (!w) { setNote("Popup blocked. Allow popups for this site and try again."); return; }
    w.document.open(); w.document.write(CUSTOMER_SCREEN_HTML); w.document.close();
    win.current = w;
    setActive(true); setOpen(false); setNote("");
    setTimeout(() => w.postMessage(payload(), "*"), 150);
  };

  const stop = () => { win.current?.close(); setActive(false); };

  return (
    <div className="ap-screen">
      {active ? (
        <button type="button" className="ap-pill live" onClick={stop}><i /> Customer screen on · Stop</button>
      ) : (
        <button type="button" className="ap-pill" onClick={openPicker}>🖥️ Show on customer screen</button>
      )}
      {open && (
        <div className="ap-menu">
          <p>Choose a monitor</p>
          {screens.length > 0 ? screens.map((s, i) => (
            <button type="button" key={i} onClick={() => launch(s)}>
              <b>{s.label || `Screen ${i + 1}`}</b>
              <span>{s.width}×{s.height}{s.isPrimary ? " · this screen" : ""}</span>
            </button>
          )) : (
            <button type="button" onClick={() => launch(null)}>
              <b>Open window</b><span>Drag it to the other monitor, click once for full screen</span>
            </button>
          )}
        </div>
      )}
      {note && <small className="ap-note">{note}</small>}
    </div>
  );
}

export default function AddProduct() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [touched, setTouched] = useState({});
  const [nameCheck, setNameCheck] = useState({ status: "idle" });
  const [barcodeCheck, setBarcodeCheck] = useState({ status: "idle" });

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));
  const getUnitLabel = (u) => UNITS.find((x) => x.value === u)?.label || u;
  const clearError = () => { if (message && messageType === "error") { setMessage(""); setMessageType(""); } };

  // ─── Live checks ───────────────────────────────────────────
  useEffect(() => {
    const name = form.product_name.trim();
    if (name.length < 2) { setNameCheck({ status: "idle" }); return; }
    setNameCheck({ status: "checking" });
    let cancelled = false;
    const h = setTimeout(async () => {
      try {
        const res = await API.get("/products", { params: { search: name, limit: 20 } });
        if (!cancelled && res.data?.success) {
          const list = Array.isArray(res.data.data) ? res.data.data : [];
          const n = name.toLowerCase();
          setNameCheck({ status: list.some((p) => p.product_name?.trim().toLowerCase() === n) ? "exists" : "new" });
        }
      } catch { if (!cancelled) setNameCheck({ status: "idle" }); }
    }, 450);
    return () => { cancelled = true; clearTimeout(h); };
  }, [form.product_name]);

  useEffect(() => {
    const code = form.barcode.trim();
    if (!code) { setBarcodeCheck({ status: "idle" }); return; }
    setBarcodeCheck({ status: "checking" });
    let cancelled = false;
    const h = setTimeout(async () => {
      try {
        const res = await API.get(`/products/barcode/${encodeURIComponent(code)}`);
        if (!cancelled) setBarcodeCheck({ status: res.data?.success && res.data?.data ? "exists" : "new" });
      } catch (err) {
        if (!cancelled) setBarcodeCheck({ status: err.response?.status === 404 ? "new" : "idle" });
      }
    }, 450);
    return () => { cancelled = true; clearTimeout(h); };
  }, [form.barcode]);

  // ─── Computed ──────────────────────────────────────────────
  const purchaseNum = parseFloat(form.purchase_price) || 0;
  const sellingNum = parseFloat(form.selling_price) || 0;
  const stockNum = parseFloat(form.stock) || 0;
  const minStockNum = parseFloat(form.min_stock) || 0;
  const profit = sellingNum - purchaseNum;
  const profitMargin = purchaseNum > 0 ? (profit / purchaseNum) * 100 : 0;
  const totalValue = stockNum * purchaseNum;
  const isProfitPositive = profit >= 0;
  const isLowStock = stockNum > 0 && stockNum <= minStockNum;
  const isOutOfStock = stockNum === 0;
  const category = CATEGORIES.find((c) => c.value === form.category);

  const expiryStatus = (() => {
    if (!form.expiry_date) return null;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const e = new Date(form.expiry_date); e.setHours(0, 0, 0, 0);
    const d = Math.ceil((e - t) / 86400000);
    if (d < 0) return { label: "Expired", detail: `${Math.abs(d)}d ago`, tone: "bad" };
    if (d <= 7) return { label: "Expiring soon", detail: `${d}d left`, tone: "warn" };
    if (d <= 30) return { label: "Watch", detail: `${d}d left`, tone: "warn" };
    return { label: "Fresh", detail: `${d}d left`, tone: "ok" };
  })();

  // ─── Handlers ──────────────────────────────────────────────
  const bump = (field, delta) =>
    setForm((p) => ({ ...p, [field]: Math.max(0, (parseFloat(p[field]) || 0) + delta) }));

  const selectCategory = (value) => {
    const u = getDefaultUnit(value);
    setForm((p) => ({ ...p, category: value, price_unit: u, stock_unit: u, unit: u }));
  };
  const selectUnit = (value) => setForm((p) => ({ ...p, price_unit: value, stock_unit: value }));

  const resetForm = () => {
    setForm(EMPTY); setTouched({}); setStep(0);
    setNameCheck({ status: "idle" }); setBarcodeCheck({ status: "idle" });
  };

  const nextDisabled = (i) =>
    i === 0 ? !form.product_name.trim() || form.product_name.trim().length < 2 || !form.category ||
      nameCheck.status === "exists" || nameCheck.status === "checking"
    : i === 1 ? purchaseNum <= 0 || sellingNum <= 0 || parseFloat(form.price_per) <= 0
    : i === 2 ? form.stock === "" || stockNum < 0 || minStockNum < 0
    : false;

  const goNext = () => {
    setTouched((p) => ({ ...p, [`step${step}`]: true }));
    if (step === 0 && (nameCheck.status === "exists" || nameCheck.status === "checking")) {
      setMessage(nameCheck.status === "checking"
        ? "Checking product name. Please wait a moment."
        : "This product name already exists in your shop. Please use a different name.");
      setMessageType("error");
      return;
    }
    if (nextDisabled(step)) return;
    setMessage(""); setMessageType("");
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const fail = (msg, s) => { setMessage(msg); setMessageType("error"); setLoading(false); setStep(s); };

  const handleSubmit = async () => {
    if (loading) return;
    setLoading(true); setMessage(""); setMessageType("");
    const productName = form.product_name.trim();
    const pricePer = Number(form.price_per);
    const stock = Number(form.stock);
    const minStock = Number(form.min_stock);

    if (productName.length < 2) return fail("Product name must contain at least 2 characters.", 0);
    if (!form.category) return fail("Please select a product category.", 0);
    if (purchaseNum <= 0 || sellingNum <= 0) return fail("Purchase and selling prices must be greater than 0.", 1);
    if (!Number.isFinite(pricePer) || pricePer <= 0) return fail("Price quantity must be greater than 0.", 1);
    if (form.stock === "" || !Number.isFinite(stock) || stock < 0) return fail("Stock must be 0 or greater.", 2);
    if (!Number.isFinite(minStock) || minStock < 0) return fail("Minimum stock cannot be negative.", 2);
    if (nameCheck.status === "checking") return fail("Still checking the product name. Please wait.", 0);
    if (nameCheck.status === "exists") return fail("This product name already exists in your shop. Please use a different name.", 0);
    if (barcodeCheck.status === "checking") return fail("Still checking the barcode. Please wait.", 3);
    if (form.barcode.trim() && barcodeCheck.status === "exists") return fail("This barcode is already used in your shop.", 3);

    const submitData = {
      ...form,
      product_name: productName,
      product_code: form.product_code.trim(),
      barcode: form.barcode.trim(),
      purchase_price: purchaseNum,
      selling_price: sellingNum,
      price_per: pricePer,
      stock,
      unit: form.stock_unit,
      min_stock: minStock,
      tax: Number(form.tax) || 0,
      image: form.image.trim(),
      description: form.description.trim(),
      expiry_date: form.expiry_date || null,
    };

    try {
      await API.post("/products/create", submitData);
      setMessage("Product added"); setMessageType("success");
      resetForm();
      setTimeout(() => { setMessage(""); setMessageType(""); }, 4000);
    } catch (err) {
      console.error("Create product response:", err.response?.data);
      setMessage(err.response?.data?.message || "Could not save. Try again.");
      setMessageType("error");
    } finally { setLoading(false); }
  };

  const submitBlocked = loading || ["checking", "exists"].includes(nameCheck.status) ||
    ["checking", "exists"].includes(barcodeCheck.status);

  // ─── Render ────────────────────────────────────────────────
  return (
    <div className="ap-page">
      <div className="ap-shell">
        {/* Left rail: live preview */}
        <aside className="ap-rail">
          <div className="ap-brand">
            <span className="ap-mark">＋</span>
            <div><h2>New product</h2><p>Ready for billing in a minute</p></div>
          </div>

          <div className="ap-tag">
            <div className="ap-tag-hole" />
            <div className="ap-tag-icon">{category?.icon || "🏷️"}</div>
            <div className="ap-tag-name">{form.product_name.trim() || "Product name"}</div>
            <div className="ap-tag-price">
              {sellingNum > 0 ? `₹${sellingNum.toFixed(2)}` : "₹ —"}
              <small> / {form.price_per} {form.price_unit}</small>
            </div>
            {purchaseNum > 0 && sellingNum > 0 && (
              <div className={`ap-tag-margin ${isProfitPositive ? "ok" : "bad"}`}>
                {isProfitPositive ? "+" : ""}{profitMargin.toFixed(0)}% margin
              </div>
            )}
          </div>

          <ScreenPicker form={form} category={category} price={sellingNum} />
        </aside>

        {/* Right: steps */}
        <section className="ap-main">
          <div className="ap-top">
            <button type="button" className="ap-x" aria-label="Go back"
              onClick={() => navigate(window.history.state?.idx > 0 ? -1 : "/products")}>✕</button>
            <ol className="ap-steps">
              {STEPS.map((label, i) => (
                <li key={label} className={i === step ? "on" : i < step ? "done" : ""}>
                  <button type="button" disabled={i >= step} onClick={() => setStep(i)}>{label}</button>
                </li>
              ))}
            </ol>
          </div>

          {message && <div className={`ap-toast ${messageType}`} role="status">{message}</div>}

          <div className="ap-body" key={step}>
            {step === 0 && (<>
              <h1>What are you adding?</h1>
              <p className="ap-sub">Start with the name and category.</p>
              <input autoFocus className={`ap-big ${nameCheck.status === "exists" ? "err" : ""}`}
                placeholder="Product name" value={form.product_name} autoComplete="off" maxLength={120}
                onChange={(e) => { set("product_name")(e); clearError(); }} />
              <CheckBadge check={nameCheck} newLabel="New product" existsLabel="Already in your shop" />
              {nameCheck.status === "exists" && <span className="ap-err">This name is taken. Use a different one.</span>}
              <div className="ap-grid">
                {CATEGORIES.map((c) => (
                  <button type="button" key={c.value} aria-pressed={form.category === c.value}
                    className={form.category === c.value ? "on" : ""} onClick={() => selectCategory(c.value)}>
                    <span>{c.icon}</span>{c.label}
                  </button>
                ))}
              </div>
              {touched.step0 && nextDisabled(0) && nameCheck.status !== "exists" &&
                <span className="ap-err">Add a name and pick a category to continue.</span>}
            </>)}

            {step === 1 && (<>
              <h1>Set the price</h1>
              <p className="ap-sub">What you pay, and what you charge.</p>
              <div className="ap-two">
                {[["purchase_price", "Purchase price"], ["selling_price", "Selling price"]].map(([k, l], i) => (
                  <label key={k} className="ap-price">
                    <span>{l}</span>
                    <div><b>₹</b>
                      <input type="number" autoFocus={i === 0} placeholder="0" min="0" step="0.01"
                        inputMode="decimal" autoComplete="off" value={form[k]} onChange={set(k)} />
                    </div>
                  </label>
                ))}
              </div>
              {purchaseNum > 0 && sellingNum > 0 && (
                <div className={`ap-margin ${isProfitPositive ? "ok" : "bad"}`}>
                  You earn <strong>₹{profit.toFixed(2)}</strong> per {form.price_unit} ({isProfitPositive ? "+" : ""}{profitMargin.toFixed(0)}% margin)
                </div>
              )}
              <span className="ap-mini">Price is for</span>
              <div className="ap-chips">
                {getAvailableUnits(form.category).map((u) => (
                  <button type="button" key={u.value} className={form.price_unit === u.value ? "on" : ""}
                    onClick={() => selectUnit(u.value)}>{u.icon} {u.label}</button>
                ))}
              </div>
              {touched.step1 && nextDisabled(1) && <span className="ap-err">Enter both prices to continue.</span>}
            </>)}

            {step === 2 && (<>
              <h1>How much do you have?</h1>
              <p className="ap-sub">Current stock, in {getUnitLabel(form.stock_unit)}.</p>
              <div className="ap-stepper">
                <button type="button" onClick={() => bump("stock", -1)} aria-label="Decrease">−</button>
                <div>{form.stock || 0}</div>
                <button type="button" onClick={() => bump("stock", 1)} aria-label="Increase">+</button>
              </div>
              <input type="number" className="ap-typed" placeholder="or type exact quantity" min="0" step="0.01"
                inputMode="decimal" autoComplete="off" value={form.stock} onChange={set("stock")} />
              <div className="ap-min">
                <span>Warn me when stock falls below</span>
                <div className="ap-small">
                  <button type="button" onClick={() => bump("min_stock", -1)}>−</button>
                  <b>{form.min_stock}</b>
                  <button type="button" onClick={() => bump("min_stock", 1)}>+</button>
                </div>
              </div>
              {touched.step2 && nextDisabled(2) && <span className="ap-err">Add a stock quantity to continue.</span>}
            </>)}

            {step === 3 && (<>
              <h1>Anything else?</h1>
              <p className="ap-sub">All optional. Skip if you're in a hurry.</p>
              <label className="ap-f"><span>Barcode</span>
                <input placeholder="Scan or type" inputMode="numeric" autoComplete="off" maxLength={64}
                  value={form.barcode} onChange={(e) => { set("barcode")(e); clearError(); }} />
                <CheckBadge check={barcodeCheck} newLabel="New barcode" existsLabel="Barcode already used" />
                {barcodeCheck.status === "exists" && <span className="ap-err">This barcode belongs to another product.</span>}
              </label>
              <label className="ap-f"><span>Product code</span>
                <input placeholder="PRD-001" autoComplete="off" maxLength={64} value={form.product_code} onChange={set("product_code")} />
              </label>
              <div className="ap-two">
                <label className="ap-f"><span>Expiry date</span>
                  <input type="date" value={form.expiry_date} onChange={set("expiry_date")} />
                  {expiryStatus && <em className={`ap-exp ${expiryStatus.tone}`}>{expiryStatus.label} · {expiryStatus.detail}</em>}
                </label>
                <label className="ap-f"><span>Or shelf life (days)</span>
                  <input type="number" placeholder="e.g. 365" min="0" max="36500" inputMode="numeric" autoComplete="off"
                    onChange={(e) => {
                      const d = parseInt(e.target.value, 10);
                      if (d > 0) {
                        const dt = new Date(); dt.setDate(dt.getDate() + d);
                        setForm((p) => ({ ...p, expiry_date: dt.toISOString().split("T")[0] }));
                      }
                    }} />
                </label>
              </div>
              <label className="ap-f"><span>Description</span>
                <textarea rows="2" maxLength={1000} placeholder="Brand, features…" value={form.description} onChange={set("description")} />
              </label>
              <label className="ap-f"><span>Image URL</span>
                <input type="url" placeholder="https://…" autoComplete="url" value={form.image} onChange={set("image")} />
              </label>
            </>)}

            {step === 4 && (<>
              <h1>Looks good?</h1>
              <p className="ap-sub">Check the details, then add it to your shop.</p>
              <div className="ap-review">
                <div className="ap-r-head">
                  <div><b>{form.product_name || "Untitled product"}</b>
                    <small>{category ? `${category.icon} ${category.label}` : "No category"}</small></div>
                  <button type="button" onClick={() => setStep(0)}>Edit</button>
                </div>
                <div className="ap-r-sec">
                  <p><span>Selling price</span><b>₹{sellingNum.toFixed(2)} <small>cost ₹{purchaseNum.toFixed(2)}</small></b></p>
                  <p><span>Margin</span><b className={isProfitPositive ? "ok" : "bad"}>{isProfitPositive ? "+" : ""}{profitMargin.toFixed(1)}%</b></p>
                  <button type="button" onClick={() => setStep(1)}>Edit price</button>
                </div>
                <div className="ap-r-sec">
                  <p><span>Stock</span><b>{stockNum} {getUnitLabel(form.stock_unit)}</b></p>
                  <p><span>Status</span><b className={isOutOfStock ? "bad" : isLowStock ? "warn" : "ok"}>
                    {isOutOfStock ? "Out of stock" : isLowStock ? "Low stock" : "In stock"}</b></p>
                  <p><span>Stock value</span><b>₹{totalValue.toFixed(2)}</b></p>
                  <button type="button" onClick={() => setStep(2)}>Edit stock</button>
                </div>
                {(form.barcode || form.expiry_date || form.description) && (
                  <div className="ap-r-sec">
                    {form.barcode && <p><span>Barcode</span><b>{form.barcode}</b></p>}
                    {expiryStatus && <p><span>Expiry</span><b className={expiryStatus.tone}>{expiryStatus.label} · {expiryStatus.detail}</b></p>}
                    <button type="button" onClick={() => setStep(3)}>Edit extras</button>
                  </div>
                )}
              </div>
            </>)}
          </div>

          <div className="ap-nav">
            {step > 0 ? <button type="button" className="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</button> : <span />}
            {step === 3 && <button type="button" className="ghost" onClick={() => setStep(4)}>Skip</button>}
            {step < 4 ? (
              <button type="button" className="go" disabled={nextDisabled(step)} onClick={goNext}>
                {step === 3 ? "Continue" : "Next"}
              </button>
            ) : (
              <button type="button" className="go" disabled={submitBlocked} onClick={handleSubmit}>
                {loading ? "Saving…" : "Add product"}
              </button>
            )}
          </div>
        </section>
      </div>

      <style>{CSS}</style>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────
// Ink green + turmeric: shop-ledger feel. Rail is dark, form side is chalk.
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&family=DM+Sans:wght@400;500;600;700&display=swap');
.ap-page{--ink:#14231c;--ink2:#1f4a35;--chalk:#f3f5f0;--paper:#fff;--line:#dde3da;--mute:#68766d;--gold:#f2b01e;--chili:#c8442b;--leaf:#2f7a4f;
 min-height:100vh;display:grid;place-items:start center;padding:32px 20px;background:var(--chalk);font-family:'DM Sans',system-ui,sans-serif;color:var(--ink)}
.ap-page *{box-sizing:border-box}
.ap-page button{font-family:inherit;cursor:pointer}
.ap-page button:focus-visible,.ap-page input:focus-visible,.ap-page textarea:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.ap-shell{width:100%;max-width:1040px;display:grid;grid-template-columns:320px 1fr;background:var(--paper);border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(20,35,28,.12);min-height:640px}

.ap-rail{background:linear-gradient(170deg,var(--ink),var(--ink2));color:#fff;padding:28px 24px;display:flex;flex-direction:column;gap:28px}
.ap-brand{display:flex;gap:12px;align-items:center}
.ap-mark{width:42px;height:42px;border-radius:12px;background:var(--gold);color:var(--ink);display:grid;place-items:center;font-size:24px;font-weight:700}
.ap-brand h2{margin:0;font:700 19px 'Bricolage Grotesque',sans-serif;letter-spacing:-.02em}
.ap-brand p{margin:2px 0 0;font-size:12.5px;opacity:.65}

.ap-tag{position:relative;background:#fbf8ee;color:var(--ink);border-radius:6px 22px 22px 6px;padding:34px 22px 22px 40px;box-shadow:0 14px 30px rgba(0,0,0,.28);transform:rotate(-1.5deg)}
.ap-tag-hole{position:absolute;left:14px;top:50%;width:12px;height:12px;border-radius:50%;background:var(--ink2);box-shadow:inset 0 1px 3px rgba(0,0,0,.5);transform:translateY(-50%)}
.ap-tag-icon{font-size:38px}
.ap-tag-name{font:700 22px/1.15 'Bricolage Grotesque',sans-serif;letter-spacing:-.02em;margin-top:6px;word-break:break-word}
.ap-tag-price{font:800 34px 'Bricolage Grotesque',sans-serif;margin-top:10px;letter-spacing:-.03em}
.ap-tag-price small{font:500 13px 'DM Sans',sans-serif;color:var(--mute);letter-spacing:0}
.ap-tag-margin{display:inline-block;margin-top:10px;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;background:#e3f1e8;color:var(--leaf)}
.ap-tag-margin.bad{background:#fbe4de;color:var(--chili)}

.ap-screen{position:relative;margin-top:auto}
.ap-pill{width:100%;display:flex;gap:8px;align-items:center;justify-content:center;padding:13px 14px;border-radius:14px;border:1.5px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font-weight:600;font-size:13.5px}
.ap-pill:hover{background:rgba(255,255,255,.16)}
.ap-pill.live{background:var(--gold);border-color:var(--gold);color:var(--ink)}
.ap-pill i{width:8px;height:8px;border-radius:50%;background:var(--ink);animation:ap-pulse 1.4s infinite}
@keyframes ap-pulse{50%{opacity:.25}}
.ap-menu{position:absolute;left:0;right:0;bottom:calc(100% + 8px);background:#fff;color:var(--ink);border-radius:14px;padding:8px;box-shadow:0 16px 40px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:4px}
.ap-menu p{margin:6px 8px 2px;font-size:12px;color:var(--mute);font-weight:600}
.ap-menu button{text-align:left;background:none;border:0;padding:10px;border-radius:10px;display:flex;flex-direction:column;gap:2px}
.ap-menu button:hover{background:var(--chalk)}
.ap-menu b{font-size:13.5px}.ap-menu span{font-size:12px;color:var(--mute)}
.ap-note{display:block;margin-top:8px;font-size:12px;color:#ffd9d0}

.ap-main{padding:26px 34px;display:flex;flex-direction:column;min-width:0}
.ap-top{display:flex;align-items:center;gap:14px;margin-bottom:26px}
.ap-x{border:0;background:none;font-size:16px;color:var(--mute);width:32px;height:32px;border-radius:8px}
.ap-x:hover{background:var(--chalk)}
.ap-steps{flex:1;display:flex;gap:6px;list-style:none;margin:0;padding:0}
.ap-steps li{flex:1}
.ap-steps button{width:100%;border:0;background:none;padding:0;text-align:left;font-size:12.5px;font-weight:600;color:#9aa69f}
.ap-steps button::before{content:"";display:block;height:5px;border-radius:3px;background:var(--line);margin-bottom:7px}
.ap-steps .done button{color:var(--mute)}.ap-steps .done button::before{background:#a9d1b9}
.ap-steps .on button{color:var(--ink)}.ap-steps .on button::before{background:var(--ink2)}
.ap-steps button:disabled{cursor:default}

.ap-toast{padding:11px 14px;border-radius:10px;font-size:13.5px;font-weight:600;margin-bottom:14px}
.ap-toast.success{background:#e3f1e8;color:var(--leaf)}.ap-toast.error{background:#fbe4de;color:#a3321c}

.ap-body{flex:1;display:flex;flex-direction:column;gap:14px;animation:ap-in .22s ease-out}
@keyframes ap-in{from{opacity:0;transform:translateX(10px)}}
.ap-body h1{margin:0;font:800 clamp(26px,3vw,34px) 'Bricolage Grotesque',sans-serif;letter-spacing:-.03em}
.ap-sub{margin:-8px 0 4px;color:var(--mute);font-size:14.5px}
.ap-err{font-size:13px;color:#a3321c;font-weight:600}
.ap-mini{font-size:13px;font-weight:600;color:var(--mute);margin-top:4px}

.ap-big{width:100%;padding:16px 18px;font-size:19px;font-weight:600;border:2px solid var(--line);border-radius:14px;background:#fafbf9;color:var(--ink);font-family:inherit}
.ap-big.err{border-color:var(--chili);background:#fdf3f0}
.ap-badge{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600}
.ap-badge i{width:7px;height:7px;border-radius:50%;background:currentColor}
.ap-badge.wait{color:#8b9790}.ap-badge.ok{color:var(--leaf)}.ap-badge.warn{color:#b3691e}

.ap-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ap-grid button{display:flex;flex-direction:column;align-items:center;gap:5px;padding:16px 8px;border-radius:14px;border:1.5px solid var(--line);background:#fff;font-size:13px;font-weight:600;color:var(--ink)}
.ap-grid button span{font-size:26px}
.ap-grid button:hover{border-color:#a9d1b9}
.ap-grid button.on{border-color:var(--ink2);background:#eaf3ed;box-shadow:inset 0 0 0 1px var(--ink2)}

.ap-two{display:flex;gap:12px}.ap-two>*{flex:1;min-width:0}
.ap-price span{display:block;font-size:13px;font-weight:600;color:var(--mute);margin-bottom:6px}
.ap-price div{position:relative}
.ap-price b{position:absolute;left:16px;top:50%;transform:translateY(-50%);font-size:19px;color:#9aa69f}
.ap-price input{width:100%;padding:16px 14px 16px 34px;font:700 22px 'Bricolage Grotesque',sans-serif;border:2px solid var(--line);border-radius:14px;background:#fafbf9;color:var(--ink)}
.ap-margin{padding:11px 14px;border-radius:10px;font-size:14px;border:1.5px solid var(--leaf);background:#f3faf5}
.ap-margin.bad{border-color:var(--chili);background:#fdf3f0}

.ap-chips{display:flex;flex-wrap:wrap;gap:8px}
.ap-chips button{padding:8px 14px;border-radius:999px;border:1.5px solid var(--line);background:#fafbf9;font-size:13px;font-weight:600;color:var(--ink)}
.ap-chips button.on{border-color:var(--ink2);background:var(--ink2);color:#fff}

.ap-stepper{display:flex;justify-content:center;align-items:center;gap:24px;padding:10px 0}
.ap-stepper button{width:56px;height:56px;border-radius:50%;border:2px solid var(--line);background:#fafbf9;font-size:26px;font-weight:700;color:var(--ink2)}
.ap-stepper div{font:800 48px 'Bricolage Grotesque',sans-serif;min-width:100px;text-align:center}
.ap-typed{padding:12px 14px;font-size:14.5px;border:1.5px solid var(--line);border-radius:10px;background:#fafbf9;text-align:center}
.ap-min{display:flex;align-items:center;justify-content:space-between;margin-top:6px;font-size:13.5px;font-weight:600;color:var(--mute);gap:10px}
.ap-small{display:flex;align-items:center;gap:10px;color:var(--ink)}
.ap-small button{width:32px;height:32px;border-radius:8px;border:1.5px solid var(--line);background:#fafbf9;font-weight:700;color:var(--ink2)}

.ap-f{display:flex;flex-direction:column;gap:5px}
.ap-f>span{font-size:13px;font-weight:600}
.ap-f input,.ap-f textarea{padding:11px 13px;font-size:14.5px;border:1.5px solid var(--line);border-radius:10px;background:#fafbf9;color:var(--ink);font-family:inherit;resize:vertical}
.ap-exp{font-style:normal;font-size:12px;font-weight:700;align-self:flex-start;padding:3px 9px;border-radius:8px;border:1.5px dashed currentColor}
.ap-exp.ok,.ok{color:var(--leaf)}.ap-exp.warn,.warn{color:#b3691e}.ap-exp.bad,.bad{color:var(--chili)}

.ap-review{border:1.5px solid var(--line);border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:14px}
.ap-r-head{display:flex;justify-content:space-between;align-items:flex-start}
.ap-r-head b{font:700 19px 'Bricolage Grotesque',sans-serif;display:block}
.ap-r-head small{font-size:13px;color:var(--mute)}
.ap-r-sec{border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:5px}
.ap-r-sec p{margin:0;display:flex;justify-content:space-between;font-size:14px;color:var(--mute)}
.ap-r-sec p b{color:var(--ink);font-weight:700}
.ap-r-sec p b.ok{color:var(--leaf)}.ap-r-sec p b.warn{color:#b3691e}.ap-r-sec p b.bad{color:var(--chili)}
.ap-r-sec small{font-weight:400;color:#9aa69f;font-size:12px}
.ap-r-head button,.ap-r-sec>button{border:0;background:none;color:var(--ink2);font-weight:700;font-size:12.5px;padding:0;align-self:flex-start;text-decoration:underline}

.ap-nav{display:flex;align-items:center;gap:10px;margin-top:22px}
.ap-nav .ghost{border:0;background:none;color:var(--mute);font-weight:600;font-size:14px;padding:13px 16px;border-radius:12px}
.ap-nav .ghost:hover{background:var(--chalk)}
.ap-nav .go{margin-left:auto;border:0;background:var(--ink);color:#fff;font-weight:700;font-size:15px;padding:15px 32px;border-radius:14px;box-shadow:0 8px 20px rgba(20,35,28,.25)}
.ap-nav .go:hover:not(:disabled){background:var(--ink2)}
.ap-nav .go:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}

@media (max-width:860px){
 .ap-shell{grid-template-columns:1fr}
 .ap-rail{padding:20px;gap:18px}.ap-tag{transform:none}.ap-screen{margin-top:0}
 .ap-menu{bottom:auto;top:calc(100% + 8px)}
}
@media (max-width:560px){
 .ap-page{padding:0}.ap-shell{border-radius:0}.ap-main{padding:20px 16px}
 .ap-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.ap-two{flex-direction:column}
}
@media (prefers-reduced-motion:reduce){.ap-body,.ap-pill i{animation:none}}
`;