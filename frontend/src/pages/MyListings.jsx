
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package, Pencil, Trash2, Plus,
  IndianRupee, ShoppingBag, ArrowLeft
} from "lucide-react";
import api from "../services/api";

export default function MyListings() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const handleError = err => {
    if (err.response?.status === 401) {
      localStorage.removeItem("reloop_token");
      navigate("/login");
      return;
    }

    const detail = err.response?.data?.detail;

    setError(
      typeof detail === "string"
        ? detail
        : "Something went wrong. Please try again."
    );
  };

  const loadProducts = async () => {
    setLoading(true);

    try {
      const res = await api.get("/products/my-listings");

      setProducts(
        res.data.filter(p => p.status !== "removed")
      );

    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("reloop_token")) {
      navigate("/login");
      return;
    }

    loadProducts();
  }, []);

  const deleteProduct = async id => {
    if (!window.confirm("Remove this product listing?")) {
      return;
    }

    setError("");

    try {
      await api.delete(`/products/${id}`);
      await loadProducts();
    } catch (err) {
      handleError(err);
    }
  };

  const updateProduct = async e => {
    e.preventDefault();
    setError("");

    try {
      await api.put(`/products/${editing.id}`, {
        name: editing.name,
        description: editing.description || "",
        category: editing.category,
        condition: editing.condition,
        original_price: Number(editing.original_price),
        selling_price: Number(editing.selling_price),
        image: editing.image || null,
        listing_type: editing.listing_type
      });

      setEditing(null);
      await loadProducts();

    } catch (err) {
      handleError(err);
    }
  };

  const totalValue = products.reduce(
    (sum, p) => sum + Number(p.selling_price), 0
  );

  const activeProducts = products.filter(
    p => p.status === "available"
  ).length;

  const stats = [
    {
      title: "Total Listings",
      value: products.length,
      icon: Package
    },
    {
      title: "Active Products",
      value: activeProducts,
      icon: ShoppingBag
    },
    {
      title: "Listing Value",
      value: `₹${totalValue.toLocaleString("en-IN")}`,
      icon: IndianRupee
    }
  ];

  return (
    <div className="min-h-screen bg-[#f8faf9]">

      <header className="bg-emerald-950 text-white p-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">

          <Link to="/" className="text-2xl font-bold">
            ReLoop AI
          </Link>

          <Link to="/" className="flex items-center gap-2">
            <ArrowLeft size={20} />
            Marketplace
          </Link>

        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">

        <div className="flex flex-wrap justify-between items-center gap-4 my-8">

          <div>
            <h1 className="text-4xl font-bold">
              Seller Dashboard
            </h1>

            <p className="text-gray-500 mt-2">
              Manage your product listings.
            </p>
          </div>

          <Link
            to="/sell"
            className="bg-emerald-800 text-white px-6 py-3 rounded-xl flex items-center gap-2"
          >
            <Plus size={20} />
            Add Product
          </Link>

        </div>

        {/* Statistics */}

        <div className="grid md:grid-cols-3 gap-6 mb-10">

          {stats.map(item => (
            <div
              key={item.title}
              className="bg-white border border-gray-100 rounded-2xl p-6"
            >
              <item.icon className="text-emerald-700 mb-4" />

              <p className="text-gray-500">
                {item.title}
              </p>

              <h2 className="text-3xl font-bold mt-2">
                {item.value}
              </h2>
            </div>
          ))}

        </div>

        {error && (
          <p className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">
            {error}
          </p>
        )}

        {/* Product Table */}

        <div className="bg-white rounded-3xl border border-gray-100 p-6">

          <h2 className="text-2xl font-bold mb-6">
            My Listings
          </h2>

          {loading && <p>Loading products...</p>}

          {!loading && products.length === 0 && (
            <p className="text-gray-500 py-10 text-center">
              No products listed yet.
            </p>
          )}

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Product", "Category", "Price",
                    "Condition", "Status", "Actions"
                  ].map(title => (
                    <th key={title} className="p-4">
                      {title}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>

                {products.map(product => (
                  <tr key={product.id} className="border-b border-gray-100">

                    <td className="p-4 font-semibold">
                      {product.name}
                    </td>

                    <td className="p-4">
                      {product.category}
                    </td>

                    <td className="p-4 font-bold text-emerald-800">
                      ₹{Number(product.selling_price).toLocaleString("en-IN")}
                    </td>

                    <td className="p-4">
                      {product.condition}
                    </td>

                    <td className="p-4">
                      <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs">
                        {product.status}
                      </span>
                    </td>

                    <td className="p-4">

                      <div className="flex gap-4">

                        <button
                          aria-label="Edit product"
                          onClick={() => setEditing({...product})}
                          className="text-blue-600"
                        >
                          <Pencil size={20} />
                        </button>

                        <button
                          aria-label="Remove product"
                          onClick={() => deleteProduct(product.id)}
                          className="text-red-600"
                        >
                          <Trash2 size={20} />
                        </button>

                      </div>

                    </td>

                  </tr>
                ))}

              </tbody>
            </table>

          </div>
        </div>

      </main>

      {/* Edit Product */}

      {editing && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-5 z-50">

          <form
            onSubmit={updateProduct}
            className="bg-white rounded-3xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4"
          >

            <h2 className="text-2xl font-bold">
              Edit Product
            </h2>

            {error && (
              <p className="text-red-600">{error}</p>
            )}

            {[
              ["name", "Product Name", "text"],
              ["description", "Description", "text"],
              ["original_price", "Original Price", "number"],
              ["selling_price", "Selling Price", "number"],
              ["image", "Image URL", "url"]
            ].map(([key, label, type]) => (

              <label key={key} className="block">

                {label}

                <input
                  type={type}
                  value={editing[key] ?? ""}
                  required={key !== "image"}
                  min={type === "number" ? "0.01" : undefined}
                  step={type === "number" ? "0.01" : undefined}
                  onChange={e => setEditing({
                    ...editing,
                    [key]: e.target.value
                  })}
                  className="w-full border p-3 mt-2 rounded-xl"
                />

              </label>

            ))}

            <div className="flex gap-3 pt-4">

              <button className="flex-1 bg-emerald-800 text-white p-3 rounded-xl">
                Save Changes
              </button>

              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 border p-3 rounded-xl"
              >
                Cancel
              </button>

            </div>

          </form>

        </div>
      )}

    </div>
  );
}
