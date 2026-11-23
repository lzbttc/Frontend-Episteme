import { useState, useEffect, useRef, useCallback } from 'react'

/**
 * Hook utilitário para consumo assíncrono de dados com controle
 * de estados de carregamento, erro, dados retornados e reexecução segura.
 *
 * @template T
 * @param {() => Promise<T>} asyncFn - Função assíncrona que busca os dados
 * @param {Array} [deps] - Lista de dependências que disparam nova busca (padrão: [asyncFn])
 * @returns {{ data: T | null, loading: boolean, error: Error | null, execute: () => Promise<T | null> }}
 */
export function useAsyncData(asyncFn, deps) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  })

  const asyncFnRef = useRef(asyncFn)
  const requestIdRef = useRef(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    asyncFnRef.current = asyncFn
  }, [asyncFn])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const execute = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const data = await asyncFnRef.current()
      if (mountedRef.current && requestId === requestIdRef.current) {
        setState({ data, loading: false, error: null })
      }
      return data
    } catch (err) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setState({
          data: null,
          loading: false,
          error: err instanceof Error ? err : new Error(String(err)),
        })
      }
      return null
    }
  }, [])

  const depsList = deps === undefined ? [asyncFn] : deps

  useEffect(() => {
    const requestId = ++requestIdRef.current

    asyncFnRef
      .current()
      .then((data) => {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setState({ data, loading: false, error: null })
        }
      })
      .catch((err) => {
        if (mountedRef.current && requestId === requestIdRef.current) {
          setState({
            data: null,
            loading: false,
            error: err instanceof Error ? err : new Error(String(err)),
          })
        }
      })

    return () => {
      requestIdRef.current += 1
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, depsList)

  return { ...state, execute }
}

export default useAsyncData
