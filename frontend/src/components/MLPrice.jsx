import { useEffect, useState } from "react";
import { Sparkles, BarChart3 } from "lucide-react";
import api from "../services/api";
export default function MLPrice({form, age, onApply}) {
 const [result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const original=Number(form.original_price), months=Number(age);
 const valid=Number.isFinite(original)&&original>=100&&original<=250000&&age!==""&&Number.isInteger(months)&&months>=0&&months<=60;
 useEffect(()=>{
   setResult(null);setError("");setBusy(false);
   if(!valid)return;
   let alive=true; const controller=new AbortController();setBusy(true);
   const timer=setTimeout(()=>{api.get("/intelligence/price",{params:{category:form.category,condition:form.condition,age:months,original},signal:controller.signal}).then(r=>{if(alive)setResult(r.data)}).catch(()=>{if(alive)setError("Model unavailable. You can still use the baseline estimate.")}).finally(()=>{if(alive)setBusy(false)});},350);
   return ()=>{alive=false;clearTimeout(timer);controller.abort();};
 },[valid,original,months,form.category,form.condition]);
 return <section className="rounded-2xl border border-emerald-200 bg-white p-5 space-y-3"><div className="flex items-center gap-2 text-emerald-900 font-bold"><Sparkles size={20}/> ML price prediction <span className="ml-auto text-xs font-normal bg-gray-100 px-2 py-1 rounded">Demo model</span></div><p className="text-sm text-gray-600">Weighted nearest-neighbor model. Trained on simulated data, not real market transactions.</p>{!valid?<p className="text-sm">Enter an original price of ₹100–₹2,50,000 and an age of 0–60 months.</p>:busy?<p>Calculating model estimate...</p>:error?<p className="text-red-700 text-sm">{error}</p>:result&&<><p className="text-3xl font-bold text-emerald-800">₹{Number(result.suggested_price).toLocaleString("en-IN")}</p><button type="button" onClick={()=>onApply(result.suggested_price)} className="bg-emerald-900 text-white px-4 py-2 rounded-xl font-semibold">Use ML price</button><div className="text-xs text-gray-600 border-t pt-3 flex gap-2 items-start"><BarChart3 size={18}/><span>{result.training_rows} training rows · {result.test_rows} test rows · MAE {result.mae_percentage_points} percentage points of original price on synthetic test data. Not real-world accuracy.</span></div></>}</section>;
}
