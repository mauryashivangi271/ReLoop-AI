import MLPrice from "../components/MLPrice";

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Package, ArrowLeft, Leaf } from "lucide-react";
import api from "../services/api";

export default function Sell() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Electronics",
    condition: "Like New",
    original_price: "",
    selling_price: "",
    image: "",
    listing_type: "sell"
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ageMonths, setAgeMonths] = useState(12);
  const categoryDecay = {Electronics: 0.30, Laptops: 0.27, Fashion: 0.35, Furniture: 0.18, Books: 0.20, Other: 0.25};
  const conditionFactor = {"Like New": 0.90, Excellent: 0.80, Good: 0.65, Fair: 0.45};
  const originalAmount = Number(form.original_price);
  const estimate = originalAmount > 0 && Number.isFinite(originalAmount) && ageMonths !== "" && Number(ageMonths) >= 0 && Number(ageMonths) <= 600
    ? Math.max(1, Math.round(originalAmount * Math.pow(1 - (categoryDecay[form.category] || 0.25), Number(ageMonths) / 12) * (conditionFactor[form.condition] || 0.65)))
    : 0;
  const [uploading, setUploading] = useState(false);
  const handleImageUpload = async e => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (! ["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Choose a JPG, PNG or WebP image under 5 MB.");
      return;
    }
    const token = localStorage.getItem("reloop_token");
    if (!token) { navigate("/login"); return; }
    const body = new FormData();
    body.append("file", file);
    setUploading(true);
    try {
      const response = await fetch("/api/upload", {method: "POST", headers: {Authorization: `Bearer ${token}`}, body});
      const data = await response.json();
      if (response.status === 401) { localStorage.removeItem("reloop_token"); navigate("/login"); return; }
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Upload failed");
      setForm(prev => ({...prev, image: data.image_url}));
    } catch (err) { setError(err.message || "Upload failed"); }
    finally { setUploading(false); }
  };

  const handleChange = e => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");

    if (!localStorage.getItem("reloop_token")) {
      navigate("/login");
      return;
    }

    setLoading(true);

    try {
      await api.post("/products/", {
        ...form,
        original_price: Number(form.original_price),
        selling_price: Number(form.selling_price),
        image: form.image.trim() || null
      });

      alert("Product listed successfully!");
      navigate("/");

    } catch (err) {
      const detail = err.response?.data?.detail;

      if (err.response?.status === 401) {
        localStorage.removeItem("reloop_token");
        navigate("/login");
        return;
      }

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to list product. Check all fields."
      );

    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-gray-200 rounded-xl p-3 mt-2 outline-none focus:border-emerald-600";

  return (
    <div className="min-h-screen bg-[#f8faf9]">

      <header className="bg-emerald-950 text-white p-6">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold">
            ReLoop AI
          </Link>
          <Link to="/" className="flex items-center gap-2">
            <ArrowLeft size={18} /> Marketplace
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">

        <h1 className="text-4xl font-bold mt-6">
          Sell your product
        </h1>

        <p className="text-gray-500 mt-3 mb-8">
          Give your unused items a second life.
        </p>

        <div className="grid lg:grid-cols-3 gap-8">

          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 bg-white rounded-3xl p-8 space-y-5 border border-gray-100"
          >

            <div className="flex items-center gap-3">
              <Package className="text-emerald-700" />
              <h2 className="text-2xl font-bold">
                Product details
              </h2>
            </div>

            {error && (
              <p className="bg-red-50 text-red-700 p-3 rounded-xl">
                {error}
              </p>
            )}

            <label className="block">
              Product Name
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={150}
                placeholder="Example: Samsung Galaxy S23"
                className={inputClass}
              />
            </label>

            <label className="block">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                maxLength={3000}
                rows={4}
                placeholder="Describe your product..."
                className={inputClass}
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-4">

              <label>
                Category
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {[
                    "Electronics", "Fashion",
                    "Furniture", "Laptops",
                    "Books", "Other"
                  ].map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label>
                Product Condition
                <select
                  name="condition"
                  value={form.condition}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {[
                    "Like New", "Excellent",
                    "Good", "Fair"
                  ].map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>

            </div>

            <div className="grid sm:grid-cols-2 gap-4">

              <label>
                Original Price (₹)
                <input
                  type="number"
                  name="original_price"
                  value={form.original_price}
                  onChange={handleChange}
                  required
                  min="0.01"
                  step="0.01"
                  className={inputClass}
                />
              </label>

              <label>
                {form.listing_type === "rent" ? "Rental rate per day (₹)" : form.listing_type === "exchange" ? "Indicative item value (₹)" : "Selling Price (₹)"}
                <input
                  type="number"
                  name="selling_price"
                  value={form.selling_price}
                  onChange={handleChange}
                  required
                  min="0.01"
                  step="0.01"
                  className={inputClass}
                />
              </label>

            </div>

            {form.listing_type === "sell" && (
  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3">
    <h3 className="font-bold text-emerald-900">Baseline Resale Price Estimator</h3>
    <label className="block">Product age (months)
      <input type="number" min="0" max="600" step="1" value={ageMonths} onChange={e => setAgeMonths(e.target.value)} className="w-full bg-white border rounded-xl p-3 mt-2" />
    </label>
    <p className="text-sm text-gray-600">Estimated from original price, age, category and condition.</p>
    {estimate > 0 ? (
      <>
        <p className="text-2xl font-bold text-emerald-800">{new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:0}).format(estimate)}</p>
        <button type="button" onClick={() => setForm(prev => ({...prev, selling_price: String(estimate)}))} className="bg-emerald-800 text-white rounded-xl px-4 py-2">Use Suggested Price</button>
      </>
    ) : <p>Enter a valid original price and age.</p>}
    <p className="text-xs text-gray-600">Rule-based estimate only, not a trained ML model or verified market price.</p>
  </div>
)}
{form.listing_type === "sell" && <MLPrice form={form} age={ageMonths} onApply={value => setForm(prev => ({...prev, selling_price:String(value)}))} />}
<label className="block">
              Listing Type
              <select
                name="listing_type"
                value={form.listing_type}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="sell">Sell Product</option>
                <option value="rent">Rent Product</option>
                <option value="exchange">Exchange Product</option>
              </select>
            </label>

            <div className="space-y-3">
  <p className="font-semibold">Product Photo</p>
  <label className="border-2 border-dashed border-emerald-300 bg-emerald-50 rounded-2xl p-8 flex flex-col items-center cursor-pointer">
    <Camera size={40} className="text-emerald-700 mb-3" />
    <span>{uploading ? "Uploading..." : "Choose Product Photo"}</span>
    <span className="text-sm text-gray-500">JPG, PNG, WebP - Max 5 MB</span>
    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} disabled={uploading || loading} className="hidden" />
  </label>
  {form.image && <button type="button" disabled={uploading || loading} onClick={() => setForm(prev => ({...prev, image: ""}))} className="text-red-600">Remove Photo</button>}
</div>

            <button
              disabled={loading || uploading}
              className="w-full bg-emerald-900 text-white p-4 rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "Publishing..." : "Publish Listing"}
            </button>

          </form>

          <aside className="space-y-6">

            <div className="bg-white rounded-3xl p-6 border border-gray-100">

              <h2 className="font-bold text-xl mb-4">
                Live Preview
              </h2>

              {form.image ? (
                <img
                  src={form.image}
                  alt="Product preview"
                  className="w-full h-56 object-contain rounded-xl bg-gray-100"
                />
              ) : (
                <div className="h-56 bg-gray-100 rounded-xl flex items-center justify-center">
                  <Camera size={48} className="text-gray-400" />
                </div>
              )}

              <p className="text-emerald-700 text-sm mt-4">
                {form.condition}
              </p>

              <h3 className="text-xl font-bold mt-2">
                {form.name || "Your product name"}
              </h3>

              <p className="text-gray-500 mt-2">
                {form.category}
              </p>

              <p className="text-2xl font-bold text-emerald-800 mt-4">
                ₹{Number(form.selling_price || 0).toLocaleString("en-IN")}
              </p>

            </div>

            <div className="bg-emerald-100 rounded-2xl p-6">
              <Leaf className="text-emerald-800" />
              <h3 className="font-bold mt-3">
                Make a positive impact
              </h3>
              <p className="text-sm text-emerald-900 mt-2">
                Reusing products helps reduce waste
                and encourages sustainable shopping.
              </p>
            </div>

          </aside>

        </div>
      </main>
    </div>
  );
}
