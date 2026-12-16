import { useEffect } from 'react'
import { useStoreSettings } from './useStoreSettings'
import { plainText } from '../lib/utils'

export function useDocumentTitle(title: string) {
  const settings = useStoreSettings()

  useEffect(() => {
    const storeName = plainText(settings?.store_name?.trim() || 'Catalog')
    if (title.toLowerCase() === 'home') {
      document.title = storeName
    } else {
      document.title = `${title} | ${storeName}`
    }
  }, [title, settings?.store_name])
}
