import { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom'
import axios from 'axios'
import KeyForm from './components/KeyForm'
import KeyList from './components/KeyList'
import UsagePanel from './components/UsagePanel'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:9090'

function HomePage() {
  const [keys, setKeys] = useState([])
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function fetchKeys() {
    setLoading(true)
    try {
      const res = await axios.get(`${API_BASE}/api-keys`)
      setKeys(res.data)
    } catch (err) {
      console.error(err)
      alert('Failed to load keys')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchKeys() }, [])

  async function handleCreate(payload) {
    try {
      const res = await axios.post(`${API_BASE}/api-keys`, payload)
      setKeys(k => [res.data, ...k])
      return res.data
    } catch (e) {
      console.error(e)
      throw e
    }
  }

  async function handleUpdate(apiKey, patch) {
    try {
      await axios.put(`${API_BASE}/api-keys/${apiKey}`, patch)
      await fetchKeys()
    } catch (e) {
      console.error(e)
      alert('Update failed')
    }
  }

  function handleKeySelect(key) {
    navigate(`/usage/${encodeURIComponent(key.api_key)}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-indigo-700 shadow-lg">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="bg-white/20 p-2 rounded-lg mr-3">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Rate Limit Dashboard</h1>
                <p className="text-blue-100 text-sm">Monitor and manage API usage</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Create Key Form */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden sticky top-6">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  Create API Key
                </h2>
                <KeyForm onCreate={handleCreate} />
              </div>
            </div>
          </div>

          {/* Right Content - API Keys List */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-800 flex items-center">
                  <svg className="w-5 h-5 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                  API Keys Management
                </h2>
                <div className="flex items-center space-x-4">
                  <span className="text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
                    {keys.length} keys
                  </span>
                  <button 
                    onClick={fetchKeys}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center transition-colors"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Refresh
                  </button>
                </div>
              </div>

              <KeyList 
                keys={keys} 
                loading={loading} 
                onSelect={handleKeySelect}
                onUpdate={handleUpdate}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function UsagePage() {
  const navigate = useNavigate()
  const { apiKey } = { apiKey: window.location.pathname.split('/').pop() } // Simple param extraction

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-blue-600 to-indigo-700 shadow-lg">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button 
                onClick={() => navigate('/')}
                className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg mr-3 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white">Usage Analytics</h1>
                <p className="text-blue-100 text-sm">Real-time API usage monitoring</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 lg:p-6">
        <UsagePanel apiKey={decodeURIComponent(apiKey)} displayKey={decodeURIComponent(apiKey)} />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/usage/:apiKey" element={<UsagePage />} />
      </Routes>
    </Router>
  )
}