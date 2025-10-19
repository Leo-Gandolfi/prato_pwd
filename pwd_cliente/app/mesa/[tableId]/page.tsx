"use client";
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
export default function MesaPage({params}:{params:{tableId:string}}){const router=useRouter();useEffect(()=>{localStorage.setItem('tableId',params.tableId);router.replace('/')},[params.tableId,router]);return null}
