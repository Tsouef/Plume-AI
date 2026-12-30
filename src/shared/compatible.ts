// Keep nested paths such as /v1/openai, and never embed credentials in saved URLs.
export function chatEndpoint(root: string): URL {
  const url = new URL(root)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.hostname.includes('*')
  ) {
    throw new Error(
      'Use a trusted HTTPS API root or localhost without credentials or query parameters'
    )
  }
  url.pathname = url.pathname.replace(/\/+$/, '') + '/chat/completions'
  return url
}

export async function allowEndpoint(root: string): Promise<boolean> {
  try {
    const url = chatEndpoint(root)
    return await chrome.permissions.request({
      origins: [url.protocol + '//' + url.hostname + '/*'],
    })
  } catch {
    return false
  }
}
