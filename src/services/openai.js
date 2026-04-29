// src/services/openai.js
import { getSystemPrompt } from './markingScales.js'
import { BRIEF_SYSTEM_PROMPT } from '../constants/markingScales.js'

const API_URL = 'https://api.openai.com/v1/chat/completions'

async function callOpenAI(systemPrompt, userPrompt) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
    }),
  })

  if (!response.ok) throw new Error(`OpenAI request failed: ${response.status}`)
  const data = await response.json()
  return JSON.parse(data.choices[0].message.content)
}

export async function generateDescriptors(criterionDescription, bands, level) {
  const systemPrompt = getSystemPrompt(level)
  const levelLabel = level === 'pg' ? 'Postgraduate' : 'Undergraduate'
  const userPrompt =
    `Write rubric descriptors for the following criterion at ${levelLabel} level: ${criterionDescription}. ` +
    `Write descriptors for these bands: ${bands.join(', ')}.`
  return callOpenAI(systemPrompt, userPrompt)
}

export async function suggestCriteriaFromBrief(briefText, level) {
  const levelLabel = level === 'pg' ? 'Postgraduate' : 'Undergraduate'
  const userPrompt =
    `Extract assessment criteria from the following ${levelLabel} assignment brief:\n\n${briefText}`
  return callOpenAI(BRIEF_SYSTEM_PROMPT, userPrompt)
}
