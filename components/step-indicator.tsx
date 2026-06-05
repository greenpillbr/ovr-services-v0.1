"use client"

import { motion } from "framer-motion"

interface StepIndicatorProps {
  currentStep: number
  totalSteps: number
  labels?: string[]
}

export function StepIndicator({ currentStep, totalSteps, labels }: StepIndicatorProps) {
  const defaultLabels = [
    "Descrição",
    "Verbos", 
    "Assinatura",
    "Categorias",
    "Resumo"
  ]
  
  const stepLabels = labels || defaultLabels

  return (
    <div className="w-full mb-8">
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }, (_, i) => {
          const step = i + 1
          const isActive = step === currentStep
          const isComplete = step < currentStep
          
          return (
            <div key={step} className="flex flex-col items-center flex-1">
              <div className="flex items-center w-full">
                {/* Step circle */}
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ 
                    scale: isActive ? 1.1 : 1,
                    backgroundColor: isComplete ? "#2d5a27" : isActive ? "#4a8c3f" : "#e5e7eb"
                  }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm
                    ${isComplete || isActive ? "text-white" : "text-gray-500"}
                    ${isActive ? "shadow-[0_0_15px_rgba(74,140,63,0.5)]" : "shadow-[4px_4px_8px_#d1d9e6,-4px_-4px_8px_#ffffff]"}
                  `}
                >
                  {isComplete ? "✓" : step}
                </motion.div>
                
                {/* Connector line */}
                {step < totalSteps && (
                  <div className="flex-1 h-1 mx-2">
                    <motion.div
                      initial={{ width: "0%" }}
                      animate={{ 
                        width: isComplete ? "100%" : "0%",
                        backgroundColor: isComplete ? "#2d5a27" : "#e5e7eb"
                      }}
                      transition={{ duration: 0.3 }}
                      className="h-full rounded-full bg-gray-200"
                      style={{ width: isComplete ? "100%" : "100%", backgroundColor: isComplete ? "#2d5a27" : "#e5e7eb" }}
                    />
                  </div>
                )}
              </div>
              
              {/* Step label */}
              <span className={`text-xs mt-2 text-center ${isActive ? "text-[#2d5a27] font-semibold" : "text-gray-500"}`}>
                {stepLabels[i]}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
