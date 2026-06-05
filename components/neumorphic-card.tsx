"use client"

import type React from "react"
import { motion } from "framer-motion"

interface NeumorphicCardProps {
  children: React.ReactNode
  className?: string
  inset?: boolean
}

export function NeumorphicCard({ children, className = "", inset = false }: NeumorphicCardProps) {
  const shadowStyle = inset 
    ? "shadow-[inset_8px_8px_16px_#d1d9e6,inset_-8px_-8px_16px_#ffffff]"
    : "shadow-[20px_20px_40px_#d1d9e6,-20px_-20px_40px_#ffffff]"
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`bg-[#f0f3fa] rounded-3xl p-8 ${shadowStyle} ${className}`}
    >
      {children}
    </motion.div>
  )
}
