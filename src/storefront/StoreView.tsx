/** Renders a shop with whichever page its template needs. */
import { useMemo } from 'react'
import { forCustomers, isImmersive } from './design'
import ImmersiveStore from './ImmersiveStore'
import StorePage, { type StorePageProps } from './StorePage'

export default function StoreView(props: StorePageProps) {
  const { design, preview } = props
  const shown = useMemo(() => (preview ? design : forCustomers(design)), [design, preview])
  return isImmersive(design.template) ? <ImmersiveStore {...props} design={shown} /> : <StorePage {...props} design={shown} />
}
