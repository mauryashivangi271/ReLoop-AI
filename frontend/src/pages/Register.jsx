
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = e => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleRegister = async e => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/auth/register", form);
      navigate("/login");
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Registration failed. Check your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-6">

      <div className="bg-white rounded-3xl p-10 w-full max-w-md shadow-xl">

        <Link to="/" className="text-2xl font-bold text-emerald-800">
          ReLoop AI
        </Link>

        <h1 className="text-3xl font-bold mt-8">
          Create Account
        </h1>

        <p className="text-gray-500 mt-2 mb-6">
          Start your sustainable shopping journey.
        </p>

        {error && (
          <p className="bg-red-50 text-red-600 p-3 rounded-xl mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleRegister} className="space-y-5">

          <input
            name="name"
            placeholder="Full Name"
            value={form.name}
            onChange={handleChange}
            required
            minLength={2}
            maxLength={100}
            className="w-full border p-4 rounded-xl"
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            required
            className="w-full border p-4 rounded-xl"
          />

          <input
            type="password"
            name="password"
            placeholder="Password (minimum 8 characters)"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            maxLength={128}
            required
            className="w-full border p-4 rounded-xl"
          />

          <button
            disabled={loading}
            className="w-full bg-emerald-800 text-white p-4 rounded-xl font-bold disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

        </form>

        <p className="mt-6 text-center text-gray-500">
          Already registered?{" "}
          <Link to="/login" className="text-emerald-700 font-bold">
            Sign In
          </Link>
        </p>

      </div>
    </div>
  );
}
