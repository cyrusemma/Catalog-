/** Renders a shop with whichever page its template needs. */
import { isImmersive } from './design'
import ImmersiveStore from './ImmersiveStore'
import StorePage, { type StorePageProps } from './StorePage'

export default function StoreView(props: StorePageProps) {
  return isImmersive(props.design.template) ? <ImmersiveStore {...props} /> : <StorePage {...props} />
}
