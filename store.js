import { create } from 'zustand';

export const useStore = create((set, get) => ({
  formData: {
    site: '', client: '', adresse: '', numeroChantier: '',
    systemes: [], autresSysteme: '',
    date: new Date().toLocaleDateString('fr-FR'),
    formateur: '',
    participants: Array.from({ length: 15 }, () => ({ nom: '' })),
  },
  signatures: {},
  formateur: '', // nom du formateur connecté
  setFormateur: (formateur) => set({ formateur }),
  setFormData: (data) => set({ formData: data }),
  updateFormData: (partial) => set((state) => ({ formData: { ...state.formData, ...partial } })),
  addSignature: (key, value) => set((state) => ({ signatures: { ...state.signatures, [key]: value } })),
  setSignatures: (signatures) => set({ signatures }),
  clearSignatures: () => set({ signatures: {} }),
  resetForm: () => set((state) => ({
    formData: {
      site: '', client: '', adresse: '', numeroChantier: '',
      systemes: [], autresSysteme: '',
      date: new Date().toLocaleDateString('fr-FR'),
      formateur: state.formateur, // conserve le formateur connecté
      participants: Array.from({ length: 15 }, () => ({ nom: '' })),
    },
    signatures: {},
  })),
}));