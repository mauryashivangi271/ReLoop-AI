import {useEffect,useState} from "react";
import {NavLink,useLocation,useNavigate} from "react-router-dom";
import {Home,ShoppingCart,Package,ArrowLeftRight,BarChart3,UserCircle,Bell,Menu,X,PlusCircle,LogOut} from "lucide-react";
import api from "../services/api";
import "./Polish.css";
export default function GlobalNav(){
 const location=useLocation(),navigate=useNavigate();
 const [open,setOpen]=useState(false),[alerts,setAlerts]=useState(0);
 const [logged,setLogged]=useState(!!localStorage.getItem("reloop_token"));
 useEffect(()=>{const sync=()=>setLogged(!!localStorage.getItem("reloop_token"));sync();window.addEventListener("reloop-auth",sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener("reloop-auth",sync);window.removeEventListener("storage",sync)}},[location.pathname]);
 useEffect(()=>{setOpen(false);setAlerts(0);let active=true;if(logged)api.get("/account/activity").then(r=>{if(active)setAlerts(r.data.action_required)}).catch(()=>{});return()=>{active=false}},[location.pathname,logged]);
 if(["/","/login","/register"].includes(location.pathname))return null;
 const links=[["/",Home,"Explore"],["/cart",ShoppingCart,"Cart"],["/sell",PlusCircle,"Sell"],...(logged?[["/my-listings",Package,"Listings"],["/orders",Package,"Orders"],["/workspace",ArrowLeftRight,"Rent & swap"],...(true?[["/analytics",BarChart3,"Analytics"]]:[]),["/account",UserCircle,"Account"],["/activity",Bell,"Activity"]]:[["/login",UserCircle,"Sign in"]])];
 return <div className="rl-global"><div className="rl-global-inner"><NavLink to="/" className="rl-wordmark">ReLoop <span>AI</span><small>CIRCULAR MARKETPLACE</small></NavLink><button type="button" className="rl-menu" aria-expanded={open} aria-label="Toggle navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button><nav aria-label="Main navigation" className={open?"rl-links rl-open":"rl-links"}>{links.map(([path,Icon,label])=><NavLink key={path} to={path==="/sell"&&!logged?"/login":path} end={path==="/"} className={({isActive})=>isActive?"rl-active":""}><Icon size={16}/><span>{label}</span>{path==="/activity"&&alerts>0&&<b>{alerts}</b>}</NavLink>)}{logged&&<button type="button" onClick={()=>{localStorage.removeItem("reloop_token");setLogged(false);setAlerts(0);setOpen(false);navigate("/login",{replace:true})}}><LogOut size={16}/> Sign out</button>}</nav></div></div>;
}
