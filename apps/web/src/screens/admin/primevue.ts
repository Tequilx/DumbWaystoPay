// PrimeVue for the Back Office only. Installed when /admin first opens, so the game screens
// (iPad, TV, phones) do not download it.
import type { App } from 'vue'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import Aura from '@primeuix/themes/aura'
import 'primeicons/primeicons.css'

const installed = new WeakSet<App>()

export function installPrimeVue(app: App): void {
  if (installed.has(app)) return
  installed.add(app)
  app
    .use(PrimeVue, { theme: { preset: Aura, options: { darkModeSelector: false } } })
    .use(ConfirmationService)
    .use(ToastService)
}
