"use client"

import { useState } from "react"
import { useApp } from "@/lib/context"
import { NeumorphicCard } from "@/components/neumorphic-card"
import { NeumorphicButton } from "@/components/neumorphic-button"
import { NeumorphicInput } from "@/components/neumorphic-input"

export function Step1Descricao() {
  const { evaluator, setProposal, nextStep } = useApp()
  
  const [nome, setNome] = useState(evaluator.proposal?.nome || "")
  const [descricao, setDescricao] = useState(evaluator.proposal?.descricao || "")
  const [publicoAlvo, setPublicoAlvo] = useState(evaluator.proposal?.publicoAlvo || "")
  const [error, setError] = useState("")

  const handleContinuar = () => {
    if (!nome.trim() || !descricao.trim() || !publicoAlvo.trim()) {
      setError("Preencha todos os campos obrigatórios")
      return
    }
    
    setProposal({
      nome: nome.trim(),
      descricao: descricao.trim(),
      publicoAlvo: publicoAlvo.trim()
    })
    nextStep()
  }

  return (
    <NeumorphicCard>
      <h2 className="text-xl font-bold text-gray-800 mb-2">
        Passo 1: Descrição do Serviço
      </h2>
      <p className="text-gray-500 mb-6">
        Descreva a proposta de serviço comunitário que você deseja avaliar.
      </p>

      <NeumorphicInput
        label="Nome do Serviço"
        placeholder="Ex: Programa de Alfabetização Digital para Idosos"
        value={nome}
        onChange={setNome}
        required
      />

      <NeumorphicInput
        label="Descrição Detalhada"
        placeholder="Descreva o serviço, seus objetivos, ações previstas e resultados esperados..."
        value={descricao}
        onChange={setDescricao}
        rows={6}
        required
      />

      <NeumorphicInput
        label="Público-Alvo"
        placeholder="Ex: Pessoas acima de 60 anos residentes na comunidade"
        value={publicoAlvo}
        onChange={setPublicoAlvo}
        required
      />

      {error && (
        <p className="text-red-500 text-sm mb-4">{error}</p>
      )}

      <div className="flex justify-end mt-6">
        <NeumorphicButton onClick={handleContinuar}>
          Continuar
        </NeumorphicButton>
      </div>
    </NeumorphicCard>
  )
}
