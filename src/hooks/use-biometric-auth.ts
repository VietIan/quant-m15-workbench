"use client"

import { useCallback, useEffect, useState } from "react"

const CREDENTIAL_KEY = "quant-m15-biometric-id"
const AUTH_ENABLED_KEY = "quant-m15-biometric-enabled"

type BiometricState = {
  isSupported: boolean
  isEnabled: boolean
  isRegistered: boolean
  isAuthenticated: boolean
  error: string | null
}

export function useBiometricAuth() {
  const [state, setState] = useState<BiometricState>({
    isSupported: false,
    isEnabled: false,
    isRegistered: false,
    isAuthenticated: false,
    error: null,
  })

  useEffect(() => {
    const supported =
      typeof window !== "undefined" &&
      !!window.PublicKeyCredential &&
      !!navigator.credentials

    const enabled = localStorage.getItem(AUTH_ENABLED_KEY) === "true"
    const registered = !!localStorage.getItem(CREDENTIAL_KEY)

    setState((prev) => ({
      ...prev,
      isSupported: supported,
      isEnabled: enabled,
      isRegistered: registered,
      // If biometric is not enabled, auto-authenticate
      isAuthenticated: !enabled,
    }))
  }, [])

  const register = useCallback(async () => {
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32))
      const userId = crypto.getRandomValues(new Uint8Array(16))

      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: "Quant M15 Workbench",
            id: window.location.hostname,
          },
          user: {
            id: userId,
            name: "quant-user",
            displayName: "Quant M15 User",
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" }, // ES256
            { alg: -257, type: "public-key" }, // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform", // Force Face ID / Fingerprint
            userVerification: "required",
            residentKey: "preferred",
          },
          timeout: 60000,
          attestation: "none",
        },
      })) as PublicKeyCredential | null

      if (!credential) {
        throw new Error("Registration cancelled")
      }

      // Store credential ID
      const credentialId = btoa(
        String.fromCharCode(...new Uint8Array(credential.rawId))
      )
      localStorage.setItem(CREDENTIAL_KEY, credentialId)
      localStorage.setItem(AUTH_ENABLED_KEY, "true")

      setState((prev) => ({
        ...prev,
        isRegistered: true,
        isEnabled: true,
        isAuthenticated: true,
        error: null,
      }))

      return true
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Registration failed"
      setState((prev) => ({ ...prev, error: message }))
      return false
    }
  }, [])

  const authenticate = useCallback(async () => {
    try {
      const storedId = localStorage.getItem(CREDENTIAL_KEY)
      if (!storedId) {
        // No credential stored, pass through
        setState((prev) => ({ ...prev, isAuthenticated: true }))
        return true
      }

      const credentialId = Uint8Array.from(atob(storedId), (c) =>
        c.charCodeAt(0)
      )

      const challenge = crypto.getRandomValues(new Uint8Array(32))

      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              id: credentialId,
              type: "public-key",
              transports: ["internal"],
            },
          ],
          userVerification: "required",
          timeout: 60000,
        },
      })

      if (!assertion) {
        throw new Error("Authentication cancelled")
      }

      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        error: null,
      }))

      return true
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Authentication failed"
      setState((prev) => ({ ...prev, error: message }))
      return false
    }
  }, [])

  const disable = useCallback(() => {
    localStorage.removeItem(CREDENTIAL_KEY)
    localStorage.removeItem(AUTH_ENABLED_KEY)
    setState((prev) => ({
      ...prev,
      isEnabled: false,
      isRegistered: false,
      isAuthenticated: true,
      error: null,
    }))
  }, [])

  return {
    ...state,
    register,
    authenticate,
    disable,
  }
}
