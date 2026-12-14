"use client";

import { useState } from "react";
import { useAppContext } from "../AppContext";
import { calculateGazette2023, calculateRmg2026, RMG_2026_GRADES } from "../lib/salary-calculator.mjs";
import { num, pickPay, withNewSalary } from "../lib/pay.mjs";

export default function Settings() {
  const context = useAppContext();
  if (!context.isLoaded) return null;
  return <SettingsForm key={JSON.stringify(context.settings)} context={context} />;
}

function SettingsForm({ context }) {
  const { settings, setSettings, entries, clearData, showDialog } = context;

  const [formData, setFormData] = useState({
    name: settings.name || "",
    floor: settings.floor || "",
    gross: settings.gross || 0,
    bonus: settings.bonus || 0,
    salaryStructure: settings.salaryStructure || "gazette-2023",
    effectiveFrom: new Date().toLocaleDateString("en-CA").slice(0, 7),
    tiffinRate: settings.tiffinRate ?? 30,
    nightRate: settings.nightRate ?? 50,
    savingsGoal: settings.savingsGoal || 10,
    holidayMultiplier: settings.holidayMultiplier || 2.0,
  });



  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };


  const isNew = formData.salaryStructure === "rmg-2026";
  const salaryChanged =
    num(formData.gross) !== num(settings.gross) ||
    num(formData.bonus) !== num(settings.bonus) ||
    formData.salaryStructure !== settings.salaryStructure;

  const result = isNew ? calculateRmg2026(formData.gross) : calculateGazette2023(formData.gross);
  const currentVars = { ...result, rate: result.hourlyRate };

  const handleSave = async () => {
    if (salaryChanged && !/^\d{4}-\d{2}$/.test(formData.effectiveFrom)) {
      await showDialog({ title: "Required", message: "নতুন বেতন কোন মাস থেকে কার্যকর তা দিন।", type: "info" });
      return;
    }
    setSettings((prev) => {
      const next = {
        ...prev,
        name: formData.name,
        floor: formData.floor,
        tiffinRate: num(formData.tiffinRate, 30),
        nightRate: num(formData.nightRate, 50),
        savingsGoal: num(formData.savingsGoal, 10),
        holidayMultiplier: num(formData.holidayMultiplier, 2) || 2,
      };
      if (!salaryChanged) return next;
      const pay = {
        ...pickPay(prev),
        salaryStructure: formData.salaryStructure,
        gross: num(formData.gross),
        bonus: num(formData.bonus),
        basic: result.basic,
        house: result.house,
        medical: result.medical,
        transport: result.transport,
        food: result.food,
        allowance: result.medical + result.transport + result.food,
        hourlyRate: result.hourlyRate,
      };
      return withNewSalary(next, pay, formData.effectiveFrom);
    });
    await showDialog({ title: "Saved!", message: "Settings have been saved on this device.", type: "success" });
  };

  return (
    <section className="view active animate-fade-in pb-24">
      <div className="page-title">Settings</div>
      
      <div className="glass-form">
        <div className="section-label" style={{ marginBottom: "10px", color: "var(--primary)", fontWeight: "bold", textTransform: "uppercase" }}>Auto Salary Calculator</div>

        <div style={{ marginBottom: "15px" }}>
          <label>বেতন কাঠামো</label>
          <select name="salaryStructure" value={formData.salaryStructure} onChange={handleChange} style={{ width: "100%", padding: "10px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "8px" }}>
            <option value="rmg-2026">RMG ২০২৬ (ডিসেম্বর ২০২৬ থেকে)</option>
            <option value="gazette-2023">Gazette 2023 (পুরাতন)</option>
          </select>
          {isNew && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "10px" }}>
                {RMG_2026_GRADES.map((g) => (
                  <button type="button" key={g.gross} onClick={() => setFormData((p) => ({ ...p, gross: g.gross }))} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #444", background: num(formData.gross) === g.gross ? "#2563eb" : "#111", color: "#fff", fontWeight: 700 }}>
                    {g.label}: ৳{g.gross}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: "0.75rem", color: "#ffcc80", marginTop: "8px", lineHeight: 1.6 }}>
                এগুলো খসড়া গেজেটের (১২ ডিসেম্বর ২০২৬) নিম্নতম মজুরি; চূড়ান্ত গেজেটে বদলাতে পারে। আপনার বেতন বেশি হলে পে-স্লিপের Gross লিখুন এবং হিসাব মিলিয়ে নিন।
              </p>
            </>
          )}
          {salaryChanged && (
            <div style={{ marginTop: "10px" }}>
              <label>কোন মাস থেকে কার্যকর (আগের মাসের হিসাব বদলাবে না)</label>
              <input type="month" name="effectiveFrom" value={formData.effectiveFrom} onChange={handleChange} style={{ width: "100%", padding: "10px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "8px" }} />
            </div>
          )}
        </div>
        
        <div className="glass-card p-3" style={{ background: "rgba(30, 30, 30, 0.9)", border: "1px solid #444", padding: "15px", borderRadius: "10px", marginBottom: "20px" }}>
          <div className="form-group" style={{ marginBottom: "15px" }}>
            <label><i className="ri-money-dollar-circle-line"></i> Total Gross Salary (৳)</label>
            <input 
              type="number" 
              name="gross"
              value={formData.gross} 
              onChange={handleChange}
              style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#fff", width: "100%", padding: "10px", background: "#111", border: "1px solid #333", borderRadius: "8px" }}
            />
          </div>
          <div className="form-group">
            <label><i className="ri-hand-coin-line"></i> Attendance Bonus (৳)</label>
            <input 
              type="number" 
              name="bonus"
              value={formData.bonus}
              onChange={handleChange}
              style={{ padding: "10px", width: "100%", background: "#111", border: "1px solid #333", borderRadius: "8px", color: "#fff" }}
            />
          </div>
        </div>

        <div className="section-label" style={{ marginBottom: "10px", color: "var(--primary)", fontWeight: "bold" }}>Bill Rates</div>
        <div className="form-row" style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Tiffin (৳)</label>
            <input type="number" name="tiffinRate" value={formData.tiffinRate} onChange={handleChange} style={{ width: "100%", padding: "8px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "5px" }} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Night (৳)</label>
            <input type="number" name="nightRate" value={formData.nightRate} onChange={handleChange} style={{ width: "100%", padding: "8px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "5px" }} />
          </div>
        </div>

        <div className="section-label" style={{ marginBottom: "10px", color: "var(--primary)", fontWeight: "bold" }}>সেভিংস ও ছুটির রেট (Savings & Holidays)</div>
        <div className="form-row" style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Savings Target (%)</label>
            <input type="number" name="savingsGoal" value={formData.savingsGoal} onChange={handleChange} style={{ width: "100%", padding: "8px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "5px" }} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Holiday Multiplier</label>
            <input type="number" step="0.1" name="holidayMultiplier" value={formData.holidayMultiplier} onChange={handleChange} style={{ width: "100%", padding: "8px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "5px" }} />
          </div>
        </div>

        <div className="section-label" style={{ marginBottom: "10px", color: "var(--primary)", fontWeight: "bold" }}>Full Breakdown</div>
        <div className="breakdown-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "12px", marginBottom: "20px" }}>
          <div className="b-item glass-card-sm" style={{ padding: "12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", fontWeight: "600" }}>Basic Salary</span>
            <span style={{ fontWeight: "800", color: "#fff", fontSize: "1.1rem" }}>৳{currentVars.basic}</span>
          </div>
          <div className="b-item glass-card-sm" style={{ padding: "12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", fontWeight: "600" }}>House Rent</span>
            <span style={{ fontWeight: "800", color: "#fff", fontSize: "1.1rem" }}>৳{currentVars.house}</span>
          </div>
          <div className="b-item glass-card-sm" style={{ padding: "12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", fontWeight: "600" }}>Medical</span>
            <span style={{ fontWeight: "800", color: "#fff", fontSize: "1.1rem" }}>৳{currentVars.medical}</span>
          </div>
          <div className="b-item glass-card-sm" style={{ padding: "12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.6)", textTransform: "uppercase", fontWeight: "600" }}>Transport</span>
            <span style={{ fontWeight: "800", color: "#fff", fontSize: "1.1rem" }}>৳{currentVars.transport}</span>
          </div>
          <div className="b-item glass-card-sm" style={{ padding: "12px", background: "rgba(0,150,255,0.1)", border: "1px solid rgba(0,150,255,0.3)", borderRadius: "12px", gridColumn: "span 2", display: "flex", flexDirection: "column", gap: "4px", alignItems: "center" }}>
            <span style={{ fontSize: "0.75rem", color: "#4a9eff", fontWeight: "700", textTransform: "uppercase" }}>Food Allowance</span>
            <span style={{ fontWeight: "900", color: "#fff", fontSize: "1.2rem" }}>৳{currentVars.food}</span>
          </div>
        </div>

        <div className="glass-card" style={{ textAlign: "center", border: "1px solid #444", background: "rgba(30, 30, 30, 0.9)", padding: "20px", borderRadius: "10px", marginBottom: "20px" }}>
          <div style={{ color: "var(--secondary)", marginBottom: "5px", fontSize: "0.9rem", fontWeight: "bold" }}>YOUR OT RATE (HOURLY)</div>
          <div style={{ fontSize: "2.5rem", fontWeight: "800", color: "#fff", fontFamily: "'Courier New', monospace" }}>
            {currentVars.rate.toFixed(2)}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#666" }}>(Basic / 208) × 2</div>
        </div>

        <div className="section-label" style={{ marginBottom: "10px", color: "var(--primary)", fontWeight: "bold" }}>Profile Info</div>
        <div className="form-group" style={{ marginBottom: "15px" }}>
          <label>Your Name</label>
          <input type="text" name="name" value={formData.name} onChange={handleChange} style={{ width: "100%", padding: "10px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "5px" }} />
        </div>
        <div className="form-group" style={{ marginBottom: "20px" }}>
          <label>Floor / Unit</label>
          <input type="text" name="floor" value={formData.floor} onChange={handleChange} style={{ width: "100%", padding: "10px", background: "#111", border: "1px solid #333", color: "#fff", borderRadius: "5px" }} />
        </div>

        <div className="glass-card p-3" style={{ background: "rgba(0, 150, 100, 0.1)", border: "1px solid rgba(0, 200, 140, 0.3)", padding: "15px", borderRadius: "10px", marginBottom: "20px" }}>
          <div style={{ color: "#4ade80", marginBottom: "8px", fontWeight: "bold" }}><i className="ri-smartphone-line"></i> আপনার ডেটা শুধু আপনার ফোনে</div>
          <p style={{ fontSize: "0.82rem", color: "#ccc", margin: 0, lineHeight: 1.6 }}>
            সব এন্ট্রি ও সেটিংস এই ফোনের ব্রাউজার/অ্যাপ স্টোরেজে সংরক্ষিত হয়। কোনো সার্ভারে পাঠানো হয় না, লগইনও লাগে না। ব্রাউজারের ডেটা মুছলে বা অ্যাপ আনইনস্টল করলে ডেটা চলে যাবে।
          </p>
          <div style={{ marginTop: "10px", color: "#aaa", fontSize: "0.75rem" }}>মোট সংরক্ষিত এন্ট্রি: {entries.length}</div>
          <p style={{ fontSize: "0.72rem", color: "#999", margin: "8px 0 0", lineHeight: 1.5 }}>আবহাওয়া ও নামাজের সময় দেখাতে ঢাকার তথ্য ইন্টারনেট থেকে আনা হয়। আপনার ব্যক্তিগত কোনো তথ্য এতে যায় না।</p>
        </div>

        <button type="button" className="btn-primary" onClick={handleSave} style={{ width: "100%", padding: "15px", background: "linear-gradient(135deg, var(--primary), var(--secondary))", color: "#fff", border: "none", cursor: "pointer", borderRadius: "10px", fontWeight: "bold", textTransform: "uppercase" }}>
          Save Configuration
        </button>
        
        <div style={{ marginTop: "30px", textAlign: "center" }}>
           <button type="button" onClick={async () => {
             const ok = await showDialog({ title: "Reset Data", message: "This will clear all local data. Are you sure?", type: "danger" });
             if(ok) clearData();
           }} style={{ background: "transparent", border: "1px solid #ff3838", color: "#ff3838", padding: "10px 20px", borderRadius: "5px", cursor: "pointer", width: "100%", textTransform: "uppercase", fontWeight: "bold" }}>
             Reset Local Data
           </button>
        </div>

      </div>
    </section>
  );
}
