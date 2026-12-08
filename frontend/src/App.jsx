import GlobalNav from "./components/GlobalNav";
import Account from "./pages/Account";
import Workspace from "./pages/Workspace";
import Analytics from "./pages/Analytics";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Cart from "./pages/Cart";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Sell from "./pages/Sell";
import MyListings from "./pages/MyListings";

export default function App() {
  return (
    <BrowserRouter>
<GlobalNav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/sell" element={<Sell />} />
        <Route path="/my-listings" element={<MyListings />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
<Route path="/orders" element={<Orders />} />
<Route path="/analytics" element={<Analytics />} />
<Route path="/workspace" element={<Workspace />} />
<Route path="/account" element={<Account />} />
<Route path="/activity" element={<Account />} />
</Routes>
    </BrowserRouter>
  );
}
