"use client";

import { createContext, useContext, useState, useEffect } from "react";
import CustomDialog from "./components/CustomDialog";

const AppContext = createContext();

export const initialSettings = {
  name: "User", floor: "", gross: 17000, basic: 9180, house: 4590,
  medical: 1000, transport: 730, food: 1500, allowance: 3230, salaryStructure: "rmg-2026", bonus: 725,
  hourlyRate: 88.27, tiffinRate: 30, nightRate: 50,
  savingsGoal: 10, holidayMultiplier: 2.0,
};

// Settings saved by older versions have no salaryStructure: keep them on the 2023 figures.
function normalizeSettings(saved) {
  const legacy = saved && saved.salaryStructure
    ? {}
    : { salaryStructure: "gazette-2023", medical: 750, transport: 450, food: 1250, allowance: 2450 };
  const merged = { ...initialSettings, ...legacy, ...saved };
  if (merged.salaryStructure === "rmg-2026" && !merged.medical && !merged.transport && !merged.food) {
    Object.assign(merged, { medical: 1000, transport: 730, food: 1500, allowance: 3230 });
  }
  return merged;
}

const SETTINGS_KEYS = ["my_ot_settings", "sagor_pro_settings", "settings", "sagor_settings"];
const ENTRY_KEYS = ["my_ot_entries", "sagor_pro_entries", "entries", "sagor_entries"];

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(initialSettings);
  const [entries, setEntries] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [dialog, setDialog] = useState({ isOpen: false, title: "", message: "", type: "info", onConfirm: null, onCancel: null });

  const showDialog = (options) => new Promise((resolve) => {
    setDialog({
      isOpen: true, title: options.title || "Notification", message: options.message || "",
      type: options.type || "info",
      onConfirm: () => { setDialog((p) => ({ ...p, isOpen: false })); resolve(true); },
      onCancel: () => { setDialog((p) => ({ ...p, isOpen: false })); resolve(false); },
    });
  });

  useEffect(() => {
    let active = true;

    async function loadApp() {
      try {
        const settingsRaw = SETTINGS_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
        const entriesRaw = ENTRY_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);

        if (settingsRaw) {
          try { setSettings(normalizeSettings(JSON.parse(settingsRaw))); }
          catch { console.warn("Saved settings could not be parsed; keeping defaults."); }
        }

        if (entriesRaw) {
          try {
            const parsed = JSON.parse(entriesRaw);
            if (Array.isArray(parsed)) setEntries(parsed);
          } catch { console.warn("Saved entries could not be parsed; keeping an empty list."); }
        }

        // Ask the browser not to evict this app's data when the phone is low on storage.
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      } catch (error) {
        console.error("Local data load failed:", error);
      } finally {
        if (active) setIsLoaded(true);
      }
    }

    loadApp();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("my_ot_settings", JSON.stringify(settings));
      localStorage.setItem("my_ot_entries", JSON.stringify(entries));
    } catch (error) {
      console.error("Local save failed:", error);
    }
  }, [settings, entries, isLoaded]);

  const addEntry = (entry) => setEntries((prev) => [...prev, entry]);
  const deleteEntry = (id) => setEntries((prev) => prev.filter((entry) => entry.id !== id));

  const clearData = () => { setSettings(initialSettings); setEntries([]); };

  return (
    <AppContext.Provider value={{ settings, setSettings, entries, isLoaded, addEntry, deleteEntry, clearData, showDialog }}>
      {children}
      <CustomDialog {...dialog} />
    </AppContext.Provider>
  );
}

export const useAppContext = () => useContext(AppContext);
