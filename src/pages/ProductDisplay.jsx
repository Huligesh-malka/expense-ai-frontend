
import React, { useEffect, useMemo, useState } from "react";
import API from "../services/api";

export default function ProductDisplay() {
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await API.get("/products");
      const data = res.data.data || res.data.products || [];

      setProducts(data.filter(p =>
        !p.status || p.status.toLowerCase() === "active"
      ));
    } catch (err) {
      console.error(err);
      setError("Unable to load products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    "All",
    ...new Set(products.map(p => p.category).filter(Boolean))
  ];

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch =
        (p.product_name || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.product_code || "").toLowerCase().includes(search.toLowerCase()) ||
        (p.barcode || "").toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || p.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  const toggleProduct = id => {
    setSelected(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : [...prev, id]
    );
  };

  const selectedProducts = products.filter(p =>
    selected.includes(p.id)
  );

  const selectAll = () => {
    const ids = filteredProducts.map(p => p.id);
    setSelected(prev => [...new Set([...prev, ...ids])]);
  };

  const clearSelection = () => setSelected([]);

  return (
    <div className="pd-page">
      <style>{`
        .pd-page {
          min-height: 100vh;
          padding: 25px;
          background: #f4f6fb;
          color: #172033;
          font-family: Arial, sans-serif;
        }
        .pd-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }
        .pd-header h2 { margin: 0 0 6px; }
        .pd-muted { color: #778196; font-size: 13px; }
        .pd-actions { display: flex; gap: 9px; flex-wrap: wrap; }
        .pd-btn {
          border: 0;
          border-radius: 8px;
          padding: 11px 16px;
          cursor: pointer;
          font-weight: 600;
          background: #e6eaf2;
          color: #172033;
        }
        .pd-primary { background: #2563eb; color: white; }
        .pd-search-row {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }
        .pd-search, .pd-select {
          padding: 12px;
          border: 1px solid #dce1eb;
          border-radius: 9px;
          background: white;
          min-width: 190px;
          outline: none;
        }
        .pd-search { flex: 1; }
        .pd-count {
          margin-bottom: 16px;
          font-size: 14px;
          color: #647084;
        }
        .pd-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
          gap: 17px;
        }
        .pd-card {
          background: white;
          border: 2px solid transparent;
          border-radius: 13px;
          overflow: hidden;
          cursor: pointer;
          transition: .2s;
          position: relative;
        }
        .pd-card:hover { transform: translateY(-3px); }
        .pd-card.active {
          border-color: #2563eb;
          background: #eff6ff;
        }
        .pd-image {
          height: 155px;
          background: #f0f2f6;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .pd-image img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }
        .pd-no-image { color: #a0a8b7; font-size: 13px; }
        .pd-info { padding: 13px; }
        .pd-name {
          font-weight: 700;
          margin-bottom: 7px;
          overflow-wrap: anywhere;
        }
        .pd-price {
          color: #15803d;
          font-size: 18px;
          font-weight: 800;
          margin-top: 9px;
        }
        .pd-category {
          color: #647084;
          font-size: 12px;
        }
        .pd-check {
          position: absolute;
          top: 10px;
          right: 10px;
          background: white;
          border-radius: 50%;
          width: 25px;
          height: 25px;
          display: grid;
          place-items: center;
          color: #2563eb;
          font-weight: bold;
        }
        .pd-empty {
          padding: 50px 15px;
          text-align: center;
          color: #778196;
          background: white;
          border-radius: 12px;
        }
        .pd-preview {
          background: #fff;
          min-height: 100vh;
          padding: 30px;
        }
        .pd-preview-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 25px;
        }
        .pd-preview-header h1 { margin: 0; }
        .pd-preview .pd-grid {
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        }
        .pd-preview .pd-image { height: 210px; }
        .pd-preview .pd-name { font-size: 19px; }
        .pd-preview .pd-price { font-size: 24px; }
        @media(max-width:600px) {
          .pd-page, .pd-preview { padding: 15px; }
          .pd-search, .pd-select { width: 100%; }
          .pd-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .pd-image { height: 125px; }
          .pd-info { padding: 9px; }
        }
      `}</style>

      {preview ? (
        <div className="pd-preview">
          <div className="pd-preview-header">
            <div>
              <h1>Our Products</h1>
              <p className="pd-muted">
                {selectedProducts.length} products available
              </p>
            </div>
            <button className="pd-btn pd-primary" onClick={() => setPreview(false)}>
              Back to Edit
            </button>
          </div>

          {selectedProducts.length === 0 ? (
            <div className="pd-empty">No products selected.</div>
          ) : (
            <div className="pd-grid">
              {selectedProducts.map(p => (
                <div className="pd-card" key={p.id}>
                  <div className="pd-image">
                    {p.image ? (
                      <img src={p.image} alt={p.product_name} />
                    ) : (
                      <span className="pd-no-image">No Image</span>
                    )}
                  </div>
                  <div className="pd-info">
                    <div className="pd-category">{p.category || "General"}</div>
                    <div className="pd-name">{p.product_name}</div>
                    <div className="pd-price">
                      ₹{Number(p.selling_price || 0).toFixed(2)}
                      {p.price_unit ? ` / ${p.price_unit}` : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="pd-header">
            <div>
              <h2>Product Display</h2>
              <div className="pd-muted">
                Select inventory products to display to customers.
              </div>
            </div>
            <div className="pd-actions">
              <button className="pd-btn" onClick={loadProducts}>
                Refresh
              </button>
              <button className="pd-btn pd-primary" onClick={() => setPreview(true)}>
                Preview Display ({selected.length})
              </button>
            </div>
          </div>

          <div className="pd-search-row">
            <input
              className="pd-search"
              placeholder="Search product name, code or barcode..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <select
              className="pd-select"
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button className="pd-btn" onClick={selectAll}>
              Select All
            </button>
            <button className="pd-btn" onClick={clearSelection}>
              Clear
            </button>
          </div>

          <div className="pd-count">
            {selected.length} selected · {filteredProducts.length} products shown
          </div>

          {loading ? (
            <div className="pd-empty">Loading products...</div>
          ) : error ? (
            <div className="pd-empty">
              {error}
              <br /><br />
              <button className="pd-btn pd-primary" onClick={loadProducts}>
                Try Again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="pd-empty">No products found.</div>
          ) : (
            <div className="pd-grid">
              {filteredProducts.map(p => {
                const isSelected = selected.includes(p.id);
                return (
                  <div
                    key={p.id}
                    className={`pd-card ${isSelected ? "active" : ""}`}
                    onClick={() => toggleProduct(p.id)}
                  >
                    {isSelected && <div className="pd-check">✓</div>}
                    <div className="pd-image">
                      {p.image ? (
                        <img src={p.image} alt={p.product_name} />
                      ) : (
                        <span className="pd-no-image">No Image</span>
                      )}
                    </div>
                    <div className="pd-info">
                      <div className="pd-category">{p.category || "General"}</div>
                      <div className="pd-name">{p.product_name}</div>
                      <div className="pd-price">
                        ₹{Number(p.selling_price || 0).toFixed(2)}
                        {p.price_unit ? ` / ${p.price_unit}` : ""}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
