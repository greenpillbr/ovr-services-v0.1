"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import type { VerbAnalysis } from "@/lib/types"
import {
  VERBOS_DEONTICOS_FORTES,
  VERBOS_DEONTICOS_FRACOS,
  VERBOS_EPISTEMICOS_FORTES,
  VERBOS_EPISTEMICOS_FRACOS,
  VERBOS_DINAMICOS_FORTES,
  VERBOS_DINAMICOS_FRACOS
} from "@/lib/types"
import { Plus, X, AlertCircle } from "lucide-react"

// Combine all verb lists for lookup
const TODOS_VERBOS = [
  ...VERBOS_DEONTICOS_FORTES.map(v => ({ infinitivo: v, tipo: 'deontico' as const, forca: 'forte' as const })),
  ...VERBOS_DEONTICOS_FRACOS.map(v => ({ infinitivo: v, tipo: 'deontico' as const, forca: 'fraco' as const })),
  ...VERBOS_EPISTEMICOS_FORTES.map(v => ({ infinitivo: v, tipo: 'epistemico' as const, forca: 'forte' as const })),
  ...VERBOS_EPISTEMICOS_FRACOS.map(v => ({ infinitivo: v, tipo: 'epistemico' as const, forca: 'fraco' as const })),
  ...VERBOS_DINAMICOS_FORTES.map(v => ({ infinitivo: v, tipo: 'dinamico' as const, forca: 'forte' as const })),
  ...VERBOS_DINAMICOS_FRACOS.map(v => ({ infinitivo: v, tipo: 'dinamico' as const, forca: 'fraco' as const })),
]

function extrairVerbos(texto: string): VerbAnalysis[] {
  const palavras = texto.toLowerCase().split(/\s+/)
  const verbosEncontrados: VerbAnalysis[] = []
  
  palavras.forEach(palavra => {
    // Remove punctuation
    const limpa = palavra.replace(/[.,;:!?()]/g, '')
    
    TODOS_VERBOS.forEach(verbo => {
      // Check if word starts with the verb stem
      if (limpa.startsWith(verbo.infinitivo.slice(0, -2)) || limpa === verbo.infinitivo) {
        // Avoid duplicates
        if (!verbosEncontrados.some(v => v.infinitivo === verbo.infinitivo)) {
          verbosEncontrados.push({
            verbo: limpa,
            infinitivo: verbo.infinitivo,
            tipo: verbo.tipo,
            forca: verbo.forca
          })
        }
      }
    })
  })
  
  return verbosEncontrados
}

export function Step2Verbos() {
  const { evaluator, setVerbos, nextStep } = useApp()
  const [verbosIdentificados, setVerbosIdentificados] = useState<VerbAnalysis[]>(evaluator.verbos)
  const [novoVerbo, setNovoVerbo] = useState("")
  const [novoTipo, setNovoTipo] = useState<'deontico' | 'epistemico' | 'dinamico'>('dinamico')
  const [novaForca, setNovaForca] = useState<'forte' | 'fraco'>('forte')
  const [showAddForm, setShowAddForm] = useState(false)

  // Auto-extract verbs from description on mount
  useEffect(() => {
    if (evaluator.proposal?.descricao && verbosIdentificados.length === 0) {
      const extracted = extrairVerbos(evaluator.proposal.descricao)
      setVerbosIdentificados(extracted)
    }
  }, [evaluator.proposal?.descricao, verbosIdentificados.length])

  const handleAddVerbo = () => {
    if (!novoVerbo.trim()) return
    
    const novo: VerbAnalysis = {
      verbo: novoVerbo.trim().toLowerCase(),
      infinitivo: novoVerbo.trim().toLowerCase(),
      tipo: novoTipo,
      forca: novaForca
    }
    
    setVerbosIdentificados([...verbosIdentificados, novo])
    setNovoVerbo("")
    setShowAddForm(false)
  }

  const handleRemoveVerbo = (index: number) => {
    setVerbosIdentificados(verbosIdentificados.filter((_, i) => i !== index))
  }

  const handleContinuar = () => {
    setVerbos(verbosIdentificados)
    nextStep()
  }

  const getTipoLabel = (tipo: string) => {
    switch (tipo) {
      case 'deontico': return 'Deôntico'
      case 'epistemico': return 'Epistêmico'
      case 'dinamico': return 'Dinâmico'
      default: return tipo
    }
  }

  const getTipoColor = (tipo: string) => {
    switch (tipo) {
      case 'deontico': return 'bg-red-100 text-red-700 border-red-200'
      case 'epistemico': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'dinamico': return 'bg-green-100 text-green-700 border-green-200'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <NeumorphicCard>
      <h2 className="text-xl font-bold text-gray-800 mb-2">
        Passo 2: Identificação de Verbos Modais
      </h2>
      <p className="text-gray-500 mb-4">
        Verbos modais foram identificados automaticamente na sua descrição. Você pode adicionar ou remover verbos.
      </p>

      {/* Description Preview */}
      <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200">
        <h3 className="font-medium text-gray-700 mb-2">Descrição do Serviço:</h3>
        <p className="text-sm text-gray-600">{evaluator.proposal?.descricao}</p>
      </div>

      {/* Identified Verbs */}
      <div className="mb-6">
        <h3 className="font-medium text-gray-700 mb-3">
          Verbos Identificados ({verbosIdentificados.length})
        </h3>
        
        {verbosIdentificados.length === 0 ? (
          <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-4 rounded-xl">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">Nenhum verbo modal identificado. Adicione manualmente.</span>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {verbosIdentificados.map((verbo, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${getTipoColor(verbo.tipo)}`}
              >
                <span className="font-medium">{verbo.infinitivo}</span>
                <span className="text-xs opacity-75">
                  {getTipoLabel(verbo.tipo)} ({verbo.forca})
                </span>
                <button
                  onClick={() => handleRemoveVerbo(index)}
                  className="ml-1 hover:opacity-70"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Add Verb Form */}
      {showAddForm ? (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200"
        >
          <h4 className="font-medium text-gray-700 mb-3">Adicionar Verbo</h4>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Verbo</label>
              <input
                type="text"
                value={novoVerbo}
                onChange={(e) => setNovoVerbo(e.target.value)}
                placeholder="Ex: implementar"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#2d5a27] outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Tipo</label>
              <select
                value={novoTipo}
                onChange={(e) => setNovoTipo(e.target.value as typeof novoTipo)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#2d5a27] outline-none"
              >
                <option value="deontico">Deôntico</option>
                <option value="epistemico">Epistêmico</option>
                <option value="dinamico">Dinâmico</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Força</label>
              <select
                value={novaForca}
                onChange={(e) => setNovaForca(e.target.value as typeof novaForca)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#2d5a27] outline-none"
              >
                <option value="forte">Forte</option>
                <option value="fraco">Fraco</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <NeumorphicButton variant="secondary" onClick={() => setShowAddForm(false)}>
              Cancelar
            </NeumorphicButton>
            <NeumorphicButton onClick={handleAddVerbo}>
              Adicionar
            </NeumorphicButton>
          </div>
        </motion.div>
      ) : (
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 text-[#2d5a27] hover:underline mb-6"
        >
          <Plus className="w-4 h-4" />
          Adicionar verbo manualmente
        </button>
      )}

      {/* Legend */}
      <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-200">
        <h4 className="font-medium text-gray-700 mb-2">Legenda dos Tipos de Verbos</h4>
        <div className="grid gap-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-400"></span>
            <span><strong>Deôntico:</strong> Obrigação, permissão (dever, poder, obrigar)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-400"></span>
            <span><strong>Epistêmico:</strong> Conhecimento, crença (saber, acreditar, supor)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-400"></span>
            <span><strong>Dinâmico:</strong> Capacidade, ação (realizar, fazer, criar)</span>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <NeumorphicButton onClick={handleContinuar}>
          Continuar
        </NeumorphicButton>
      </div>
    </NeumorphicCard>
  )
}
