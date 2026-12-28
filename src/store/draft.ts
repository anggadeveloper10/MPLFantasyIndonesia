import { create } from 'zustand';
import type { Draft } from '../types';
import { EMPTY_DRAFT, fixCap } from '../logic/squad';

interface DraftState extends Draft {
  key: string;
  sel: number | null;
  swap: number | null;
  load: (key: string, d: Draft) => void;
  patch: (fn: (d: Draft) => Draft) => void;
  setSel: (i: number | null) => void;
  setSwap: (i: number | null) => void;
}

export const useDraft = create<DraftState>((set, get) => ({
  ...EMPTY_DRAFT,
  key: '',
  sel: null,
  swap: null,
  load: (key, d) => set({ ...d, key, sel: null, swap: null }),
  patch: fn => {
    const { slots, cap, vice, chip } = get();
    set({ ...fixCap(fn({ slots, cap, vice, chip })) });
  },
  setSel: i => set({ sel: i }),
  setSwap: i => set({ swap: i }),
}));

/** Toast sederhana */
interface ToastState { msg: string | null; show: (m: string) => void; hide: () => void }
let timer: ReturnType<typeof setTimeout> | undefined;
export const useToast = create<ToastState>(set => ({
  msg: null,
  show: m => { clearTimeout(timer); set({ msg: m }); timer = setTimeout(() => set({ msg: null }), 2600); },
  hide: () => set({ msg: null }),
}));
