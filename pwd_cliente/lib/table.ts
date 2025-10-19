"use client";
import { useEffect, useState } from "react";
export function useTableId() { const [tableId, setTableId] = useState<string | null>(null); useEffect(() => { const t = localStorage.getItem("tableId"); if (t) setTableId(t); }, []); return { tableId, set: (v: string) => localStorage.setItem("tableId", v) }; }
