import React, { useEffect } from 'react'
import useStore from './store/useStore'
import axios from 'axios'
import DiscoveryScreen from './features/discovery/DiscoveryScreen'
import SelectionScreen from './features/selection/SelectionScreen'
import AAConsentScreen from './features/aa/AAConsentScreen'
import KYCScreen from './features/kyc/KYCScreen'
import EmandateScreen from './features/emandate/EmandateScreen'
import EsignScreen from './features/esign/EsignScreen'
import ConfirmationScreen from './features/confirmation/ConfirmationScreen'

function App() {
  const { transactionId, state, setSessionData } = useStore()

  useEffect(() => {
    let interval;
    if (transactionId) {
      interval = setInterval(async () => {
        try {
          const res = await axios.get(`/api/bap/session/${transactionId}`)
          if (res.data.res_data) {
            setSessionData(res.data.res_data)
          }
        } catch (err) {
          console.error("Polling error", err)
        }
      }, 1500)
    }
    return () => clearInterval(interval)
  }, [transactionId, setSessionData])

  const renderScreen = () => {
    switch (state) {
      case 'IDLE':
      case 'SEARCHING':
        return <DiscoveryScreen />
      case 'CATALOG_RECEIVED':
      case 'SELECTING':
        return <SelectionScreen />
      case 'FORM_FILLING':
      case 'AA_CONSENT':
        return <AAConsentScreen />
      case 'KYC_INITIATED':
      case 'INITIALIZING':
        return <KYCScreen />
      case 'EMANDATE_INITIATED':
        return <EmandateScreen />
      case 'ESIGN_INITIATED':
      case 'CONFIRMING':
        return <EsignScreen />
      case 'LOAN_ACTIVE':
        return <ConfirmationScreen />
      default:
        return <DiscoveryScreen />
    }
  }

  return (
    <div className="app-container">
      <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.5rem', opacity: 0.5 }}>ONDC FIS12 Mock Platform</h1>
      </header>
      <main>
        {renderScreen()}
      </main>
    </div>
  )
}

export default App
