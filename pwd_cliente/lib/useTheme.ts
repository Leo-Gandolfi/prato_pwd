"use client";
import { useEffect, useState } from 'react'
export function useSystemTheme(){const[theme,setTheme]=useState<'light'|'dark'>('light');useEffect(()=>{const prefersDark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;setTheme(prefersDark?'dark':'light')},[]);useEffect(()=>{if(theme==='dark')document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark')},[theme]);return{theme,setTheme}}
