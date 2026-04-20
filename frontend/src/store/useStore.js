import { create } from 'zustand'

const useStore = create((set) => ({
  transactionId: null,
  state: 'IDLE', // SEARCHING, CATALOG_RECEIVED, FORM_FILLING, AA_CONSENT, etc.
  catalog_data: null,
  selectedOffer: null,
  loanFormSchema: null,
  aaConsentUrl: null,
  finalOffers: null,
  kycUrl: null,
  emandateUrl: null,
  esignUrl: null,
  loanId: null,

  setTransactionId: (id) => set({ transactionId: id }),
  setState: (state) => set({ state }),
  setCatalog: (catalog) => set({ catalog }),
  setSessionData: (data) => set({ ...data }),
}))

export default useStore
