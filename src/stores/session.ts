import { reactive } from 'vue';

// In-memory only: closing the app or reloading the page asks for the PIN again.
export const session = reactive({ unlocked: false });
