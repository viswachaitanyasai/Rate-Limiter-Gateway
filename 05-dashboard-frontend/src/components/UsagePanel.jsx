import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:9090'

export default function UsagePanel({ apiKey, displayKey }) {
  const [usage, setUsage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [copied, setCopied] = useState(false)
  const [refreshInterval, setRefreshInterval] = useState(5000) // Default 5 seconds
  const navigate = useNavigate()

  async function fetchUsage() {
    if (!apiKey) return
    setLoading(true)
    try {
      const res = await axios.get(`${API_BASE}/usage/${encodeURIComponent(apiKey)}`)
      setUsage(res.data)
      setLastUpdated(new Date())
    } catch (e) { 
      console.error(e) 
    } finally { 
      setLoading(false) 
    }
  }

  useEffect(() => {
    fetchUsage()
    const t = setInterval(fetchUsage, refreshInterval)
    return () => clearInterval(t)
  }, [apiKey, refreshInterval])

  function copyApiKey() {
    navigator.clipboard.writeText(displayKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const currentUsage = usage?.current || {}
  const limits = usage?.limits || {}

  const getUsagePercentage = (current, limit) => {
    if (!current || !limit) return 0
    return Math.min((current / limit) * 100, 100)
  }

  const getUsageColor = (percentage) => {
    if (percentage < 70) return 'text-green-600'
    if (percentage < 90) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getProgressColor = (percentage) => {
    if (percentage < 70) return 'bg-green-500'
    if (percentage < 90) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const refreshOptions = [
    { value: 1000, label: '1 sec' },
    { value: 3000, label: '3 sec' },
    { value: 5000, label: '5 sec' },
    { value: 10000, label: '10 sec' },
    { value: 30000, label: '30 sec' },
    { value: 60000, label: '60 sec' }
  ]

  return (
    <div className="space-y-6">
      {/* Header with Copyable Key */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-4">
              <div>
                <div className="text-sm text-gray-500 font-medium">API Key</div>
                <div className="flex items-center space-x-3">
                  <div 
                    className="font-mono text-gray-800 bg-white px-4 py-2 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors group break-all flex items-center justify-between min-w-0"
                    onClick={copyApiKey}
                  >
                    <span className="truncate">{displayKey}</span>
                    <svg className="w-4 h-4 text-gray-400 group-hover:text-gray-600 ml-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  {copied && (
                    <span className="text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-200">
                      ✓ Copied to clipboard
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-4 lg:mt-0 lg:text-right">
            <div className="text-sm text-gray-500">Plan</div>
            <div className="font-semibold text-gray-800 capitalize text-lg">{limits.plan || '-'}</div>
            {lastUpdated && (
              <div className="text-xs text-gray-400 mt-1">
                Updated {lastUpdated.toLocaleTimeString()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Refresh Controls */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Real-time Usage Monitoring</h3>
            <p className="text-sm text-gray-500">Live tracking of API usage and rate limits</p>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Refresh Interval Selector */}
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600 whitespace-nowrap">Refresh:</span>
              <select 
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(Number(e.target.value))}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {refreshOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Manual Refresh Button */}
            <button 
              onClick={fetchUsage}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center text-sm"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Refreshing...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh Now
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Usage Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="text-lg font-semibold text-gray-800">Minute Usage</div>
            <div className={`text-2xl font-bold ${getUsageColor(getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute))}`}>
              {currentUsage.minuteCount ?? '0'}
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
            <div 
              className={`h-3 rounded-full transition-all duration-500 ${getProgressColor(getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute))}`}
              style={{ width: `${getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute)}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>Limit: {limits.limit_per_minute ?? '0'}</span>
            <span>{Math.round(getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute))}%</span>
          </div>
          <div className="text-xs text-gray-400 mt-2">
            {limits.limit_per_minute ? `${limits.limit_per_minute} requests per minute` : 'No limit set'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="text-lg font-semibold text-gray-800">Daily Usage</div>
            <div className={`text-2xl font-bold ${getUsageColor(getUsagePercentage(currentUsage.dayCount, limits.limit_per_day))}`}>
              {currentUsage.dayCount ?? '0'}
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
            <div 
              className={`h-3 rounded-full transition-all duration-500 ${getProgressColor(getUsagePercentage(currentUsage.dayCount, limits.limit_per_day))}`}
              style={{ width: `${getUsagePercentage(currentUsage.dayCount, limits.limit_per_day)}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-sm text-gray-600">
            <span>Limit: {limits.limit_per_day ?? '0'}</span>
            <span>{Math.round(getUsagePercentage(currentUsage.dayCount, limits.limit_per_day))}%</span>
          </div>
          <div className="text-xs text-gray-400 mt-2">
            {limits.limit_per_day ? `${limits.limit_per_day} requests per day` : 'No limit set'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="text-lg font-semibold text-gray-800 mb-4">Current Window</div>
          <div className="space-y-4">
            <div>
              <div className="text-sm font-medium text-gray-500 mb-2">Minute Key</div>
              <div className="font-mono text-sm bg-gray-50 p-3 rounded-lg border break-all">
                {currentUsage.minuteKey || 'Not available'}
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500 mb-2">Day Key</div>
              <div className="font-mono text-sm bg-gray-50 p-3 rounded-lg border break-all">
                {currentUsage.dayKey || 'Not available'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Plan Information</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Plan Type</span>
              <span className="font-medium capitalize">{limits.plan || '-'}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Minute Limit</span>
              <span className="font-medium">{limits.limit_per_minute ?? '0'} requests</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Daily Limit</span>
              <span className="font-medium">{limits.limit_per_day ?? '0'} requests</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600">Last Updated</span>
              <span className="font-medium text-sm">{lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Usage Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                <span className="text-green-800 font-medium">Minute Status</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute) < 70 
                  ? 'bg-green-100 text-green-800' 
                  : getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute) < 90
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute) < 70 ? 'Normal' : 
                 getUsagePercentage(currentUsage.minuteCount, limits.limit_per_minute) < 90 ? 'Warning' : 'Critical'}
              </span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                <span className="text-blue-800 font-medium">Daily Status</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                getUsagePercentage(currentUsage.dayCount, limits.limit_per_day) < 70 
                  ? 'bg-green-100 text-green-800' 
                  : getUsagePercentage(currentUsage.dayCount, limits.limit_per_day) < 90
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {getUsagePercentage(currentUsage.dayCount, limits.limit_per_day) < 70 ? 'Normal' : 
                 getUsagePercentage(currentUsage.dayCount, limits.limit_per_day) < 90 ? 'Warning' : 'Critical'}
              </span>
            </div>
            
            <div className="text-xs text-gray-500 mt-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Normal: &lt;70%</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                  <span>Warning: 70-90%</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span>Critical: &gt;90%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}