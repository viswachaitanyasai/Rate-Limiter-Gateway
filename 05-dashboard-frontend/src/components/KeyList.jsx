import React, { useState, useEffect } from 'react'
import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:9090'

export default function KeyList({ keys, loading, onSelect, onUpdate }) {
  const [editing, setEditing] = useState(null)
  const [limitMinute, setLimitMinute] = useState('')
  const [limitDay, setLimitDay] = useState('')
  const [copiedKey, setCopiedKey] = useState(null)
  const [usageData, setUsageData] = useState({})
  const [loadingUsage, setLoadingUsage] = useState({})

  // Fetch usage data for all keys when component mounts or keys change
  useEffect(() => {
    const fetchUsageForKeys = async () => {
      const newUsageData = {}
      const newLoadingUsage = {}
      
      for (const key of keys) {
        newLoadingUsage[key.api_key] = true
        try {
          const response = await axios.get(`${API_BASE}/usage/${encodeURIComponent(key.api_key)}`)
          newUsageData[key.api_key] = response.data.current
        } catch (error) {
          console.error(`Failed to fetch usage for key ${key.api_key}:`, error)
          newUsageData[key.api_key] = { minuteCount: 0, dayCount: 0 }
        } finally {
          newLoadingUsage[key.api_key] = false
        }
      }
      
      setUsageData(newUsageData)
      setLoadingUsage(newLoadingUsage)
    }

    if (keys.length > 0) {
      fetchUsageForKeys()
    }
  }, [keys])

  function openEdit(k) {
    setEditing(k)
    setLimitMinute(k.limit_per_minute)
    setLimitDay(k.limit_per_day)
  }

  async function save() {
    if (!editing) return
    await onUpdate(editing.api_key, { 
      limit_per_minute: Number(limitMinute), 
      limit_per_day: Number(limitDay) 
    })
    setEditing(null)
  }

  function cancelEdit() {
    setEditing(null)
  }

  function copyApiKey(key) {
    navigator.clipboard.writeText(key)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const PlanBadge = ({ plan }) => {
    const styles = {
      basic: 'bg-blue-100 text-blue-800 border border-blue-200',
      premium: 'bg-purple-100 text-purple-800 border border-purple-200'
    }
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[plan] || 'bg-gray-100 text-gray-800'}`}>
        {plan}
      </span>
    )
  }

  const LimitPill = ({ current, limit, type }) => {
    const percentage = limit ? (current / limit) * 100 : 0
    const getColor = () => {
      if (percentage < 60) return 'bg-green-100 text-green-800 border-green-200'
      if (percentage < 85) return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      return 'bg-red-100 text-red-800 border-red-200'
    }

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs border ${getColor()}`}>
        {type}: {current}/{limit}
      </span>
    )
  }

  const UsageSkeleton = () => (
    <div className="animate-pulse">
      <div className="flex space-x-2">
        <div className="h-6 bg-gray-200 rounded-full w-20"></div>
        <div className="h-6 bg-gray-200 rounded-full w-24"></div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-blue-500 mx-auto mb-3" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-500">Loading API keys...</p>
        </div>
      </div>
    )
  }

  if (keys.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
        </svg>
        <h3 className="text-lg font-medium text-gray-900 mb-2">No API Keys Yet</h3>
        <p className="text-gray-500 max-w-md mx-auto">
          Create your first API key using the form on the left to get started with rate limiting.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-gray-500 mb-4">
        Showing latest {keys.length} keys • Click on API key to copy, click View to see usage analytics
      </div>

      <div className="grid gap-4">
        {keys.map(k => {
          const currentUsage = usageData[k.api_key] || { minuteCount: 0, dayCount: 0 }
          const isLoading = loadingUsage[k.api_key]
          
          return (
            <div 
              key={k.id}
              className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-3 mb-3">
                    <PlanBadge plan={k.plan} />
                    <span className="text-xs text-gray-500 font-mono bg-gray-50 px-2 py-1 rounded">
                      ID: {k.id}
                    </span>
                  </div>
                  
                  {/* API Key - Copyable */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">API Key</span>
                      {copiedKey === k.api_key && (
                        <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                          ✓ Copied!
                        </span>
                      )}
                    </div>
                    <div 
                      className="font-mono text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 cursor-pointer hover:bg-gray-100 transition-colors group break-all"
                      onClick={() => copyApiKey(k.api_key)}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-gray-800">{k.api_key}</span>
                        <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Usage Limits with Real Data */}
                  <div className="mb-3">
                    <div className="flex flex-wrap gap-2">
                      {isLoading ? (
                        <UsageSkeleton />
                      ) : (
                        <>
                          <LimitPill current={currentUsage.minuteCount} limit={k.limit_per_minute} type="Minute" />
                          <LimitPill current={currentUsage.dayCount} limit={k.limit_per_day} type="Daily" />
                        </>
                      )}
                    </div>
                    
                    {/* Progress Bars */}
                    <div className="mt-3 space-y-2">
                      <div>
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>Minute Usage</span>
                          <span>{currentUsage.minuteCount} / {k.limit_per_minute}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div 
                            className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                            style={{ 
                              width: `${Math.min((currentUsage.minuteCount / k.limit_per_minute) * 100, 100)}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>Daily Usage</span>
                          <span>{currentUsage.dayCount} / {k.limit_per_day}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div 
                            className="bg-green-500 h-1.5 rounded-full transition-all duration-300"
                            style={{ 
                              width: `${Math.min((currentUsage.dayCount / k.limit_per_day) * 100, 100)}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-xs text-gray-400">
                    Created {new Date(k.created_at).toLocaleDateString()} at {new Date(k.created_at).toLocaleTimeString()}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  <button 
                    onClick={() => onSelect(k)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center text-sm"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    View Usage
                  </button>
                  <button 
                    onClick={() => openEdit(k)}
                    className="p-2 text-gray-400 hover:text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors border border-gray-200"
                    title="Edit limits"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Edit API Key Limits</h3>
              <button 
                onClick={cancelEdit}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Limit per Minute
                </label>
                <input 
                  type="number"
                  value={limitMinute}
                  onChange={e => setLimitMinute(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Limit per Day
                </label>
                <input 
                  type="number"
                  value={limitDay}
                  onChange={e => setLimitDay(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button 
                onClick={save}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors"
              >
                Save Changes
              </button>
              <button 
                onClick={cancelEdit}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 py-3 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}