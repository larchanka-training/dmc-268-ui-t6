'use client'

import { useState, type ReactNode } from 'react'
import { App as AntApp } from 'antd'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { en } from '../../../src/shared/i18n/locales/en'
import { DesignSystemProvider } from '../../../src/shared/ui'

function createEnglishI18n() {
  const instance = createInstance()
  void instance.use(initReactI18next).init({
    resources: { en: { translation: en } },
    lng: 'en',
    fallbackLng: 'en',
    supportedLngs: ['en'],
    initAsync: false,
    interpolation: { escapeValue: false },
  })
  return instance
}

/** Provides the dark Flat Console theme and a fixed English translation context for /mockups/*. */
export function MockupProviders({ children }: { children: ReactNode }) {
  const [i18n] = useState(createEnglishI18n)
  return (
    <I18nextProvider i18n={i18n}>
      <DesignSystemProvider language="en" mode="dark">
        <AntApp>{children}</AntApp>
      </DesignSystemProvider>
    </I18nextProvider>
  )
}
