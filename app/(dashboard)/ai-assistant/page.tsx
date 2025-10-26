'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useRef, useEffect } from 'react';
import { useAIChat, useAISuggestions } from '@/hooks/use-ai-chat';
import type { BabyContext } from '@/lib/ai/types';

// Mock baby context (replace with actual data from your app)
const mockBabyContext: BabyContext = {
  baby_name: 'Amalia',
  baby_age_months: 3,
  baby_age_days: 90,
  recent_bottles: [
    { time: '14:30', amount_ml: 120, type: 'formula' },
    { time: '11:00', amount_ml: 130, type: 'formula' },
    { time: '07:30', amount_ml: 110, type: 'formula' },
  ],
  sleep_patterns: {
    avg_duration_hours: 2.5,
    night_wakings: 2,
    last_night_summary: '7h de sommeil avec 2 réveils',
  },
};

export default function AIAssistantPage() {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    retryLastMessage,
    streamingText,
  } = useAIChat({
    babyContext: mockBabyContext,
    enableStreaming: true,
  });

  const { suggestions } = useAISuggestions(mockBabyContext);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    await sendMessage(inputValue);
    setInputValue('');
  };

  const handleSuggestionClick = (suggestionText: string) => {
    setInputValue(suggestionText);
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-pink-50 to-purple-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <span className="text-3xl">🤖</span>
            Assistant IA Baby Amalia
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Posez vos questions sur la puériculture et le développement de bébé
          </p>
        </div>
      </div>

      {/* Context Info */}
      <div className="bg-blue-50 border-b border-blue-100 px-6 py-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <span className="font-semibold">📊 Contexte disponible:</span>
            <span>{mockBabyContext.baby_name}, {mockBabyContext.baby_age_months} mois</span>
            <span>•</span>
            <span>{mockBabyContext.recent_bottles?.length || 0} biberons récents</span>
            <span>•</span>
            <span>Données de sommeil</span>
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Welcome Message */}
          {messages.length === 0 && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">👶</div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                Bonjour! Comment puis-je vous aider aujourd'hui?
              </h2>
              <p className="text-gray-600 mb-6">
                Je suis là pour répondre à vos questions sur la puériculture et le développement de bébé.
              </p>

              {/* Quick Suggestions */}
              {suggestions.length > 0 && (
                <div className="mt-6">
                  <p className="text-sm font-medium text-gray-700 mb-3">💡 Suggestions basées sur vos données:</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion.id}
                        onClick={() => setInputValue(suggestion.text)}
                        className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 border border-gray-300 hover:border-purple-400 hover:bg-purple-50 transition-colors"
                      >
                        {suggestion.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Example Questions */}
              <div className="mt-8">
                <p className="text-sm font-medium text-gray-700 mb-3">🔍 Questions fréquentes:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    'Mon bébé régurgite souvent, est-ce normal?',
                    'Combien de biberons par jour à 3 mois?',
                    'Comment améliorer le sommeil de bébé?',
                    'Quand commencer la diversification alimentaire?',
                  ].map((question, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestionClick(question)}
                      className="px-4 py-3 bg-white rounded-lg text-sm text-left text-gray-700 border border-gray-200 hover:border-purple-400 hover:shadow-md transition-all"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                  message.role === 'user'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white text-gray-800 shadow-md border border-gray-100'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
                    <span className="font-medium">Assistant IA</span>
                    {message.model && (
                      <span className="px-2 py-0.5 bg-gray-100 rounded text-xs">
                        {message.model === 'gemini-1.5-flash' ? '⚡ Flash' : '🧠 Pro'}
                      </span>
                    )}
                    {message.cached && (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs">
                        📦 Cached
                      </span>
                    )}
                  </div>
                )}
                <div className="whitespace-pre-wrap leading-relaxed">
                  {message.content}
                </div>
                <div
                  className={`text-xs mt-2 ${
                    message.role === 'user' ? 'text-purple-200' : 'text-gray-400'
                  }`}
                >
                  {new Date(message.timestamp).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            </div>
          ))}

          {/* Streaming Message */}
          {isLoading && streamingText && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl px-5 py-3 bg-white text-gray-800 shadow-md border border-gray-100">
                <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
                  <span className="font-medium">Assistant IA</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs animate-pulse">
                    ⚡ En cours...
                  </span>
                </div>
                <div className="whitespace-pre-wrap leading-relaxed">
                  {streamingText}
                  <span className="inline-block w-2 h-4 ml-1 bg-gray-400 animate-pulse"></span>
                </div>
              </div>
            </div>
          )}

          {/* Loading Indicator */}
          {isLoading && !streamingText && (
            <div className="flex justify-start">
              <div className="bg-white rounded-2xl px-5 py-3 shadow-md border border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                  <span className="text-sm text-gray-600">L'assistant réfléchit...</span>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="flex justify-center">
              <div className="bg-red-50 border border-red-200 rounded-lg px-5 py-3 max-w-md">
                <div className="flex items-start gap-3">
                  <span className="text-xl">⚠️</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-red-800">Erreur</p>
                    <p className="text-sm text-red-600 mt-1">{error.message}</p>
                    <button
                      onClick={retryLastMessage}
                      className="mt-2 text-sm text-red-700 hover:text-red-900 font-medium underline"
                    >
                      Réessayer
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Form */}
      <div className="bg-white border-t border-gray-200 px-6 py-4 shadow-lg">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Posez votre question ici..."
              disabled={isLoading}
              className="flex-1 px-5 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="px-6 py-3 bg-purple-600 text-white rounded-full font-medium hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? '...' : 'Envoyer'}
            </button>
          </form>

          {messages.length > 0 && (
            <div className="mt-3 flex justify-between items-center text-xs text-gray-500">
              <span>
                💬 {messages.length} message{messages.length > 1 ? 's' : ''}
              </span>
              <button
                onClick={clearMessages}
                className="text-red-600 hover:text-red-800 font-medium"
              >
                Effacer la conversation
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
