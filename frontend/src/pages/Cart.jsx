import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
function readCart() {
  try { const ids = JSON.parse(localStorage.getItem("reloop_cart") || "[]"); return Array.isArray(ids) ? ids : []; } catch { return []; }
}
const money = n => Number(n).toLocaleString("en-IN", {style:"currency",currency:"INR"});
export default function Cart() {
  const navigate = useNavigate();
  const [ids,setIds] = useState(readCart);
  const [products,setProducts] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  useEffect(() => {
    if (!localStorage.getItem("reloop_token")) { navigate("/login", {replace:true}); return; }
    let active = true;
    api.get("/products/").then(res => { if(active) setProducts(res.data); })
      .catch(() => { if(active) setError("Unable to load products. Check backend and refresh."); })
      .finally(() => { if(active) setLoading(false); });
    return () => {active=false;};
  },[navigate]);
  const items = products.filter(p => ids.includes(p.id) && p.listing_type === "sell");
  const unavailable = ids.filter(id => !items.some(p => p.id === id));
  const remove = id => { const next = ids.filter(x => x !== id); setIds(next); localStorage.setItem("reloop_cart",JSON.stringify(next)); };
  const total = items.reduce((sum,p) => sum + Number(p.selling_price),0);
  return <div className="min-h-screen bg-[#f8faf9]">
    <header className="bg-emerald-950 text-white p-6"><div className="max-w-6xl mx-auto flex justify-between"><Link to="/" className="text-2xl font-bold">ReLoop AI</Link><Link to="/">Continue shopping</Link></div></header>
    <main className="max-w-6xl mx-auto p-6"><h1 className="text-4xl font-bold my-8">Shopping Cart</h1>
    {loading ? <p>Loading cart...</p> : error ? <p className="text-red-700">{error}</p> : <div className="grid lg:grid-cols-3 gap-6">
      <section className="lg:col-span-2 space-y-4">
      {items.length === 0 && <p className="bg-white rounded-2xl p-6">Your cart is empty. <Link to="/" className="underline text-emerald-800">Browse products</Link></p>}
      {items.map(p => <article key={p.id} className="bg-white rounded-2xl border border-gray-100 p-5 flex gap-4 items-center">
        {p.image && <img src={p.image} alt={p.name} className="w-24 h-24 object-contain bg-gray-50 rounded-xl" />}
        <div className="flex-1"><h2 className="font-bold text-lg">{p.name}</h2><p className="text-gray-500">{p.condition}</p><p className="text-emerald-800 font-bold">{money(p.selling_price)}</p></div>
        <button onClick={() => remove(p.id)} className="text-red-700">Remove</button>
      </article>)}
      {unavailable.map(id => <div key={id} className="bg-white rounded-xl p-4 flex justify-between"><span>Listing #{id} is no longer available.</span><button onClick={() => remove(id)} className="text-red-700">Remove</button></div>)}
      </section>
      <aside className="bg-white rounded-2xl border border-gray-100 p-6 h-fit space-y-4"><h2 className="text-xl font-bold">Order Summary</h2><p>{items.length} item(s)</p><div className="border-t pt-4 flex justify-between font-bold"><span>Subtotal</span><span>{money(total)}</span></div>{items.length > 0 && unavailable.length === 0 ? <Link to="/checkout" className="block text-center bg-emerald-900 text-white font-bold p-4 rounded-xl">Proceed to Checkout</Link> : <p className="text-sm text-gray-500">Add available items and remove unavailable ones to continue.</p>}<p className="text-xs text-gray-500">Demo cash on delivery. No real payment.</p></aside>
    </div>}
    </main></div>;
}