// Sends one message and blocks the button until the server answers. Owner: ฝน.
import { ref, watch } from 'vue'
import type { ClientMessages, ClientMessageType, ErrorCode } from '@dwtp/shared'
import { useGameRoom } from '@/composables/useGameRoom.ts'

export function useSend(onError?: (code: ErrorCode, message: string) => void) {
  const { send, on, connected, isMock } = useGameRoom()
  const pending = ref(false)

  on('error', ({ code, message }) => {
    pending.value = false
    onError?.(code, message)
  })
  // The message may have been lost with the connection: let the player press again.
  watch(connected, () => (pending.value = false))

  return {
    pending,
    sendOnce<K extends ClientMessageType>(type: K, payload: ClientMessages[K]) {
      if (pending.value || !connected.value) return
      pending.value = !isMock
      send(type, payload)
    },
  }
}
