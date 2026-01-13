import { useState } from 'react'

export default function KeyForm({ onCreate }) {
  const [plan, setPlan] = useState('basic')
  const [creating, setCreating] = useState(false)
  const [createdKey, setCreatedKey] = useState(null)
  const [showCopied, setShowCopied] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setCreating(true)
    try {
      const data = await onCreate({ plan })
      setCreatedKey(data)
      setPlan('basic')
    } catch (e) {
      console.error(e)
      alert('Failed to create key')
    } finally {
      setCreating(false)
    }
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(createdKey.api_key)
    setShowCopied(true)
    setTimeout(() => setShowCopied(false), 2000)
  }

  const planOptions = {
    basic: { name: 'Basic', limit: '50/min', color: 'blue' },
    premium: { name: 'Premium', limit: '200/min', color: 'purple' }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Select Plan</label>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(planOptions).map(([value, { name, limit, color }]) => (
              <div
                key={value}
                className={`relative cursor-pointer rounded-lg border p-4 transition-all ${
                  plan === value 
                    ? `border-${color}-500 ring-2 ring-${color}-500 ring-opacity-20 bg-${color}-50` 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setPlan(value)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{name}</div>
                    <div className="text-sm text-gray-500 mt-1">{limit}</div>
                  </div>
                  {plan === value && (
                    <div className={`w-5 h-5 rounded-full bg-${color}-500 flex items-center justify-center`}>
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={creating}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-3 rounded-lg font-medium transition-colors flex items-center justify-center"
          >
            {creating ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Creating...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Generate Key
              </>
            )}
          </button>
        </div>
      </form>

      {createdKey && createdKey.api_key && (
        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-medium text-green-800">API Key Created Successfully!</span>
            </div>
            <button
              onClick={copyToClipboard}
              className="text-green-700 hover:text-green-800 p-1 rounded transition-colors"
              title="Copy to clipboard"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
          {showCopied && (
            <div className="text-sm text-green-600 mb-2">✓ Copied to clipboard!</div>
          )}
          <div className="text-xs text-green-700 mb-2">
            Copy the key
          </div>
          <div className="font-mono text-sm bg-white p-3 rounded border border-green-300 break-all">
            {createdKey.api_key}
          </div>
        </div>
      )}
    </div>
  )
}