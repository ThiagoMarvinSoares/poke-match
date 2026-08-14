'use client'

import { useSyncExternalStore } from 'react'

import type { MatchResult } from './match/engine'
import type { Answers } from './match/quiz'

const KEY = 'pokematch:parceiro:v1'

export type SavedPartner = {
  name: string
  answers: Answers
  /** Geração da região escolhida, ou null para "tanto faz". */
  region: number | null
  result: MatchResult
  /** ISO — quando o parceiro foi recebido. */
  since: string
}

/**
 * O parceiro salvo é um store externo ao React, então é lido por
 * useSyncExternalStore em vez de setState dentro de um efeito. Isso dá
 * hidratação correta (o servidor vê `null`), evita renders em cascata e
 * sincroniza entre abas de graça.
 */

const listeners = new Set<() => void>()

// getSnapshot precisa devolver a MESMA referência enquanto o dado não muda,
// senão o React entra em loop de render. Daí o cache pela string crua.
let cachedRaw: string | null = null
let cachedValue: SavedPartner | null = null

function getSnapshot(): SavedPartner | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(KEY)
  } catch {
    // storage bloqueado (modo privado, cookies desligados)
    return null
  }

  if (raw !== cachedRaw) {
    cachedRaw = raw
    try {
      cachedValue = raw ? (JSON.parse(raw) as SavedPartner) : null
    } catch {
      // payload de uma versão antiga do app
      cachedValue = null
    }
  }

  return cachedValue
}

/** No servidor ninguém tem parceiro ainda — é o estado de boas-vindas. */
function getServerSnapshot(): SavedPartner | null {
  return null
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // 'storage' cobre as outras abas; o Set cobre as escritas desta aqui
  window.addEventListener('storage', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function emit() {
  for (const listener of listeners) listener()
}

export function usePartner(): SavedPartner | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function savePartner(partner: SavedPartner) {
  window.localStorage.setItem(KEY, JSON.stringify(partner))
  emit()
}

export function clearPartner() {
  window.localStorage.removeItem(KEY)
  emit()
}
