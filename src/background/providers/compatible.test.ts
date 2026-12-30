import { afterEach, describe, expect, it, vi } from 'vitest'
import { createProvider, getActiveProvider } from '../provider-factory'
import { DEFAULT_CONFIG } from '../../shared/config-defaults'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('OpenAI-compatible text provider', () => {
  it('keeps a nested API root and does not use the OpenAI key', async () => {
    const send = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Bonjour' } }],
        })
      )
    )
    vi.stubGlobal('fetch', send)
    const client = getActiveProvider({
      ...DEFAULT_CONFIG,
      activeProvider: 'compatible',
      providers: [
        { id: 'openai', apiKey: 'cloud' },
        { id: 'compatible', baseUrl: 'http://localhost:8000/v1/openai/', model: 'workspace/one' },
      ],
    })
    expect(await client.translate('Hello', 'fr')).toBe('Bonjour')
    const [url, init] = send.mock.calls[0]
    expect(url).toBe('http://localhost:8000/v1/openai/chat/completions')
    expect(init.headers.Authorization).toBeUndefined()
    expect(JSON.parse(init.body).model).toBe('workspace/one')
    expect(init.redirect).toBe('error')
  })

  it('uses only the dedicated key for grammar', async () => {
    const send = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ choices: [{ message: { content: '{"errors":[]}' } }] }))
      )
    vi.stubGlobal('fetch', send)
    const client = createProvider('compatible', 'separate', 'org/model', 'https://example.org/v1')
    await client.checkGrammar('Hello', 'en', 'en')
    expect(send.mock.calls[0][1].headers.Authorization).toBe('Bearer separate')
    expect(send.mock.calls[0][0]).toBe('https://example.org/v1/chat/completions')
  })

  const userUrl = new URL('https://example.org/v1')
  userUrl.username = 'name'
  it.each(['', userUrl.href, 'https://example.org/?key=x', 'file:///tmp'])(
    'refuses invalid roots %s',
    (url) => {
      expect(() => createProvider('compatible', 'test', 'model', url)).toThrow()
    }
  )
})
