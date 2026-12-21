// Which overlays are open (palette, quick capture, calm, shutdown ritual, backup). Not saved anywhere.
import { create } from 'zustand';

export const useUi = create((set) => ({
  palette: false,
  capture: null, // null or the capture type to open with
  calm: false,
  shutdown: false,
  backup: false,
  navMore: false,
  pageHelp: false, // the "About this page" guide sheet
  shortcuts: false, // the "?" keyboard shortcuts panel
  open: (key, value = true) => set({ [key]: value }),
  close: (key) => set({ [key]: key === 'capture' ? null : false }),
}));
