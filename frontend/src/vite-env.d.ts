/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: 'prototype' | 'api'
  readonly VITE_API_URL?: string
}
