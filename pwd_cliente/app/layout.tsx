import type { Metadata } from 'next'
import './globals.css'
export const metadata:Metadata={title:'Prato — Cardápio',description:'App do cliente com histórico por mesa'}
export default function RootLayout({children}:{children:React.ReactNode}){return(<html lang='pt-BR' suppressHydrationWarning><body>{children}</body></html>)}
