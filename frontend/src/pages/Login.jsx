
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/auth/login", {
        email,
        password
      });

      localStorage.setItem(
        "reloop_token",
        res.data.access_token
      );

      navigate("/");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Login failed. Please check your details."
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
          Welcome back
        </h1>

        <p className="text-gray-500 mt-2 mb-6">
          Sign in to your account.
        </p>

        {error && (
          <p className="bg-red-50 text-red-600 p-3 rounded-xl mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleLogin} className="space-y-5">

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="w-full border p-4 rounded-xl"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            className="w-full border p-4 rounded-xl"
          />

          <button
            disabled={loading}
            className="w-full bg-emerald-800 text-white p-4 rounded-xl font-bold disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </form>

        <p className="mt-6 text-center text-gray-500">
          New to ReLoop?{" "}
          <Link to="/register" className="text-emerald-700 font-bold">
            Create Account
          </Link>
        </p>

      </div>
    </div>
  );
}
