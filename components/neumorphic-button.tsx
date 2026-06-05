"use client"

import type React from "react"
import { motion } from "framer-motion"

interface NeumorphicButtonProps {
  children: React.ReactNode
  onClick?: () => void
  type?: "button" | "submit"
  variant?: "primary" | "secondary" | "outline"
  disabled?: boolean
  className?: string
}

export function NeumorphicButton({ 
  children, 
  onClick, 
  type = "button",
  variant = "primary",
  disabled = false,
  className = ""
}: NeumorphicButtonProps) {
  const baseStyles = "px-6 py-3 rounded-2xl font-semibold transition-all duration-200"
  
  const variantStyles = {
    primary: "bg-[#f0f3fa] text-[#2d5a27] shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] hover:shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] active:shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]",
    secondary: "bg-[#f0f3fa] text-gray-600 shadow-[8px_8px_16px_#d1d9e6,-8px_-8px_16px_#ffffff] hover:shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff] active:shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff]",
    outline: "bg-transparent border-2 border-[#2d5a27] text-[#2d5a27] hover:bg-[#2d5a27] hover:text-white"
  }

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className={`${baseStyles} ${variantStyles[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </motion.button>
  )
}
