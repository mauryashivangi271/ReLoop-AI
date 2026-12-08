import "../components/ProductGridFix.css";
import "../components/Marketplace.css";
import RelatedProducts from "../components/RelatedProducts";

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

import {
  Search, ShoppingBag, Heart, User,
  ArrowRight, Leaf, ShieldCheck, RefreshCw,
  Smartphone, Shirt, Armchair, Laptop,
  BookOpen, Package, LogOut
} from "lucide-react";

const categories = [
  { name: "Electronics", icon: Smartphone },
  { name: "Fashion", icon: Shirt },
  { name: "Furniture", icon: Armchair },
  { name: "Laptops", icon: Laptop },
  { name: "Books", icon: BookOpen },
  { name: "Other", icon: Package }
];

export default function Home() {

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
const [sortOrder,setSortOrder]=useState("latest");
const [listingFilter,setListingFilter]=useState("all");
  const [category, setCategory] = useState("All");
  const [wishlist, setWishlist] = useState([]);
  const [showWishlist, setShowWishlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [isLoggedIn, setIsLoggedIn] = useState(
    Boolean(localStorage.getItem("reloop_token"))
  );

  // Load products from backend database

  const loadProducts = async () => {
    setLoading(true);
    setProductError("");

    try {
      const response = await api.get("/products/");

      const items = response.data.map(p => ({
        ...p,
        price: Number(p.selling_price),
        original: Number(p.original_price),
        image: p.image || ""
      }));

      setProducts(items);

    } catch (error) {
      setProductError(
        "Unable to load products. Please check the backend server."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Search and category filtering

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) &&
    (category === "All" || p.category === category) &&
    (!showWishlist || wishlist.includes(p.id)) &&
(listingFilter === "all" || (p.listing_type || "sell") === listingFilter)
  ).sort((a,b)=>sortOrder==="low"?a.price-b.price:sortOrder==="high"?b.price-a.price:Number(b.id)-Number(a.id));

  // Wishlist

  const toggleWishlist = id => {
    setWishlist(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  // Logout

  const handleLogout = () => {
    localStorage.removeItem("reloop_token"); window.dispatchEvent(new Event("reloop-auth"));
    setIsLoggedIn(false);
    setWishlist([]);
    setShowWishlist(false);
  };

  // reloop-cart-update
  const addToCart = (product, buyNow = false) => {
    if (!localStorage.getItem("reloop_token")) { window.location.assign("/login"); return; }
    let ids = [];
    try { const saved = JSON.parse(localStorage.getItem("reloop_cart") || "[]"); if (Array.isArray(saved)) ids = saved; } catch {}
    localStorage.setItem("reloop_cart", JSON.stringify([...new Set([...ids, product.id])]));
    if (buyNow) window.location.assign("/cart");
    else { setSelectedProduct(null); window.alert("Added to cart"); }
  };
  const formatPrice = value =>
    Number(value).toLocaleString("en-IN");

  return (
    <div className="rl-home rl-market-v1 min-h-screen">

      {/* Navbar */}

      <nav className="rl-market-nav" aria-label="Marketplace navigation">
  <div className="rl-market-nav-inner">
    <Link to="/" className="rl-market-brand"><RefreshCw size={25}/><span>ReLoop<span className="rl-accent"> AI</span><small>THE CIRCULAR MARKETPLACE</small></span></Link>
    <form className="rl-market-search" role="search" onSubmit={e=>{e.preventDefault();setShowWishlist(false);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}>
      <Search size={20}/><input aria-label="Search marketplace" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search phones, furniture, fashion..."/><button type="submit">Search</button>
    </form>
    <div className="rl-market-actions">
      <button type="button" aria-label="Wishlist" title="Wishlist" className={showWishlist?"rl-icon-action rl-selected":"rl-icon-action"} onClick={()=>{setShowWishlist(!showWishlist);setSearch("");setCategory("All");setListingFilter("all");document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><Heart size={21}/><small>{wishlist.length}</small></button>
      <Link to="/cart" className="rl-icon-action" aria-label="Shopping cart" title="Cart"><ShoppingBag size={21}/></Link>
      {isLoggedIn?<details className="rl-market-account"><summary title="Account"><User size={21}/><span>Account</span></summary><div className="rl-account-menu"><Link to="/my-listings">My listings</Link><Link to="/orders">My orders</Link><Link to="/workspace">Rent & swap</Link><Link to="/analytics">Business analytics</Link><Link to="/account">Profile & security</Link><Link to="/activity">Activity center</Link><button type="button" onClick={handleLogout}><LogOut size={17}/> Sign out</button></div></details>:<Link to="/login" className="rl-icon-action" title="Sign in"><User size={21}/><span>Sign in</span></Link>}
      <Link to={isLoggedIn?"/sell":"/login"} className="rl-market-sell">+ Sell an item</Link>
    </div>
  </div>
</nav>

      <main className="max-w-7xl mx-auto px-5">

        {/* Hero Section */}

        <section className="rl-market-hero">
  <div className="rl-hero-copy">
    <p className="rl-hero-eyebrow"><Leaf size={15}/> SHOP SMART. LIVE CIRCULAR.</p>
    <h1>Great finds.<br/><span>Better for everyone.</span></h1>
    <p>Buy pre-loved essentials, rent what you need, or exchange what you no longer use.</p>
    <div className="rl-hero-buttons"><a href="#products" onClick={()=>{setShowWishlist(false);setListingFilter("all");setCategory("All");setSearch("");}}>Explore marketplace <ArrowRight size={18}/></a><Link to={isLoggedIn?"/sell":"/login"}>List an item</Link></div>
  </div>
  <div className="rl-hero-visual" aria-label="Circular shopping options">
    <div className="rl-orbit rl-orbit-one"/><div className="rl-orbit rl-orbit-two"/>
    <div className="rl-hero-center"><RefreshCw size={62} strokeWidth={1.35}/><span>REUSE. REPEAT.</span></div>
    <button className="rl-hero-tile rl-tile-buy" type="button" onClick={()=>{setListingFilter("sell");setCategory("All");setSearch("");setShowWishlist(false);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><ShoppingBag size={24}/><span>Buy pre-loved<small>Find your next favorite</small></span></button>
    <button className="rl-hero-tile rl-tile-rent" type="button" onClick={()=>{setListingFilter("rent");setCategory("All");setSearch("");setShowWishlist(false);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><Package size={24}/><span>Rent essentials<small>Use it when you need it</small></span></button>
    <button className="rl-hero-tile rl-tile-swap" type="button" onClick={()=>{setListingFilter("exchange");setCategory("All");setSearch("");setShowWishlist(false);document.getElementById("products")?.scrollIntoView({behavior:"smooth"});}}><RefreshCw size={24}/><span>Swap &amp; reuse<small>Give items a second life</small></span></button>
  </div>
</section>

        {/* Benefits */}

        <section className="grid sm:grid-cols-3 gap-4 my-10">

          {[
            { icon: Leaf, title: "Shop Sustainably" },
            { icon: ShieldCheck, title: "Account-based Listings" },
            { icon: RefreshCw, title: "Reuse & Recycle" }
          ].map(item => (

            <div
              key={item.title}
              className="bg-white rounded-2xl p-6 flex items-center gap-4 border border-gray-100"
            >
              <item.icon className="text-emerald-700" />

              <span className="font-semibold">
                {item.title}
              </span>
            </div>

          ))}

        </section>

        {/* Categories */}

        <section className="my-12">

          <h2 className="text-3xl font-bold mb-6">
            Shop by Category
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-4">

            <button
              onClick={() => setCategory("All")}
              className={`p-6 rounded-2xl border ${
                category === "All"
                  ? "bg-emerald-800 text-white"
                  : "bg-white border-gray-100"
              }`}
            >
              All Products
            </button>

            {categories.map(item => (

              <button
                key={item.name}
                onClick={() => setCategory(item.name)}
                className={`p-6 rounded-2xl border flex flex-col items-center gap-3 transition ${
                  category === item.name
                    ? "bg-emerald-800 text-white"
                    : "bg-white border-gray-100 hover:border-emerald-500"
                }`}
              >

                <item.icon size={30} />
                <span>{item.name}</span>

              </button>

            ))}

          </div>

        </section>

        {/* Products */}

        <section id="products" className="my-12 scroll-mt-28">
<div className="flex flex-wrap gap-3 mb-6 items-end bg-white border border-gray-100 rounded-2xl p-4">
<label className="text-sm font-semibold">Listing type<select value={listingFilter} onChange={e=>setListingFilter(e.target.value)} className="block border rounded-xl p-2 mt-1"><option value="all">All types</option><option value="sell">Buy</option><option value="rent">Rent</option><option value="exchange">Exchange</option></select></label>
<label className="text-sm font-semibold">Sort products<select value={sortOrder} onChange={e=>setSortOrder(e.target.value)} className="block border rounded-xl p-2 mt-1"><option value="latest">Newest first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
<button className="rl-tab" onClick={()=>{setSearch("");setCategory("All");setListingFilter("all");setSortOrder("latest");setShowWishlist(false)}}>Reset filters</button></div>

          <div className="flex justify-between items-center flex-wrap gap-4">

            <div>

              <h2 className="text-3xl font-bold">
                {showWishlist
                  ? "My Wishlist"
                  : "Latest Products"}
              </h2>

              <p className="text-gray-500 mt-2 mb-6">
                {filtered.length} products available
              </p>

            </div>

            <button
              onClick={loadProducts}
              className="flex items-center gap-2 border border-gray-200 bg-white px-4 py-2 rounded-xl"
            >
              <RefreshCw size={18} />
              Refresh
            </button>

          </div>

          {/* Loading */}

          {loading && (
            <div className="py-16 text-center text-emerald-800">
              <RefreshCw
                size={35}
                className="animate-spin mx-auto mb-4"
              />
              Loading products...
            </div>
          )}

          {/* Error Message */}

          {productError && (
            <div className="bg-red-50 text-red-700 p-5 rounded-xl mb-6">

              {productError}

              <button
                onClick={loadProducts}
                className="ml-3 underline"
              >
                Retry
              </button>

            </div>
          )}

          {/* Product Cards */}

          {!loading && !productError && (

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">

              {filtered.map(product => (

                <article
                  key={product.id}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg transition"
                >

                  <div className="relative">

                    {product.image ? (

                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-56 w-full object-contain bg-gray-100"
                        onError={e => {
                          e.currentTarget.style.display = "none";
                        }}
                      />

                    ) : (

                      <div className="h-56 bg-gray-100 flex items-center justify-center">

                        <Package
                          size={60}
                          className="text-gray-400"
                        />

                      </div>

                    )}

                    <span className="absolute top-3 left-3 bg-emerald-100 text-emerald-800 px-3 py-1 text-xs rounded-full">
                      {product.condition}
                    </span>

                    <button
                      aria-label="Toggle wishlist"
                      onClick={() => toggleWishlist(product.id)}
                      className="absolute top-3 right-3 bg-white rounded-full p-2"
                    >

                      <Heart
                        size={20}
                        fill={wishlist.includes(product.id) ? "red" : "none"}
                        color={wishlist.includes(product.id) ? "red" : "black"}
                      />

                    </button>

                  </div>

                  <div className="p-5">

                    <div className="flex justify-between items-center">

                      <p className="text-xs text-gray-500">
                        {product.category}
                      </p>

                      <span className="text-xs uppercase bg-emerald-50 text-emerald-700 px-2 py-1 rounded">
                        {product.listing_type || "sell"}
                      </span>

                    </div>

                    <h3 className="font-semibold text-lg mt-2">
                      {product.name}
                    </h3>

                    <div className="flex items-center gap-3 my-3">

                      <span className="font-bold text-emerald-800 text-xl">
                        ₹{formatPrice(product.price)}{product.listing_type === "rent" ? " / day" : ""}
                      </span>

                      {product.original > product.price && (

                        <span className="text-gray-400 line-through text-sm">
                          ₹{formatPrice(product.original)}
                        </span>

                      )}

                    </div>

                    {product.listing_type === "sell" &&
                      product.original > product.price && (

                      <p className="text-emerald-600 text-sm mb-3 font-medium">
                        Save {Math.round(
                          (1 - product.price / product.original) * 100
                        )}%
                      </p>

                    )}

                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="w-full bg-emerald-900 text-white py-3 rounded-xl hover:bg-emerald-700"
                    >
                      View Product
                    </button>

                  </div>

                </article>

              ))}

            </div>

          )}

          {/* Empty State */}

          {!loading && !productError && filtered.length === 0 && (

            <div className="bg-white rounded-3xl border border-gray-100 text-center py-16">

              <ShoppingBag
                size={50}
                className="mx-auto text-gray-400"
              />

              <h3 className="text-xl font-bold mt-5">
                No products found
              </h3>

              <p className="text-gray-500 mt-2 mb-6">
                {showWishlist
                  ? "Your wishlist is currently empty."
                  : "Explore another category or list a new product."}
              </p>

              <Link
                to={isLoggedIn ? "/sell" : "/login"}
                className="inline-block bg-emerald-800 text-white px-6 py-3 rounded-xl"
              >
                + List a Product
              </Link>

            </div>

          )}

        </section>

      </main>

      {/* Product Details Modal */}

      {selectedProduct && (

        <div
          className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-5"
          onClick={() => setSelectedProduct(null)}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Product details"
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-3xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto"
          >

            {selectedProduct.image && (

              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="w-full h-64 object-contain bg-gray-100 rounded-2xl"
              />

            )}

            <p className="text-emerald-700 mt-4">
              {selectedProduct.condition}
            </p>

            <h2 className="text-3xl font-bold mt-2">
              {selectedProduct.name}
            </h2>

            <p className="text-gray-500 mt-2">
              {selectedProduct.category}
            </p>

            <p className="text-2xl font-bold text-emerald-800 mt-4">
              ₹{formatPrice(selectedProduct.price)}{selectedProduct.listing_type === "rent" ? " / day" : ""}
            </p>

            <p className="text-gray-600 mt-5 whitespace-pre-wrap">
              {selectedProduct.description || "No description available."}
            </p>

            {["rent", "exchange"].includes(selectedProduct.listing_type) && <Link to={`/workspace?product=${selectedProduct.id}`} className="mt-5 block text-center bg-emerald-900 text-white rounded-xl p-3 font-bold">{selectedProduct.listing_type === "rent" ? "Request rental" : "Request exchange"}</Link>}
{selectedProduct.listing_type === "sell" && (
  <div className="grid grid-cols-2 gap-3 mt-5">
    <button onClick={() => addToCart(selectedProduct)} className="border border-emerald-800 text-emerald-800 rounded-xl p-3 font-semibold">Add to Cart</button>
    <button onClick={() => addToCart(selectedProduct, true)} className="bg-emerald-800 text-white rounded-xl p-3 font-semibold">Buy Now</button>
  </div>
)}
<RelatedProducts product={selectedProduct} products={products} onSelect={setSelectedProduct} />
<button
              onClick={() => setSelectedProduct(null)}
              className="mt-6 w-full border border-emerald-800 text-emerald-800 py-3 rounded-xl"
            >
              Close
            </button>

          </div>

        </div>

      )}

      {/* Footer */}

      <footer className="bg-emerald-950 text-white p-10 text-center">

        <h2 className="text-2xl font-bold">
          ReLoop AI
        </h2>

        <p className="mt-3 text-emerald-200">
          Buy Smart. Sell Better. Waste Less.
        </p>

        <p className="text-sm mt-6">
          © {new Date().getFullYear()} ReLoop AI
        </p>

      </footer>

    </div>
  );
}
