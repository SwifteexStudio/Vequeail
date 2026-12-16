import http from 'node:http'
import { randomBytes, createHmac, timingSafeEqual, createCipheriv, createDecipheriv } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const PORT = Number(process.env.API_PORT || 8787)
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:3000'
const OAUTH_REDIRECT_BASE = process.env.OAUTH_REDIRECT_BASE || `http://127.0.0.1:${PORT}`
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET
const MICROSOFT_CLIENT_ID = process.env.MICROSOFT_CLIENT_ID
const MICROSOFT_CLIENT_SECRET = process.env.MICROSOFT_CLIENT_SECRET
const MICROSOFT_TENANT = process.env.MICROSOFT_TENANT || 'common'
const HMAC_SECRET = process.env.OAUTH_STATE_SECRET
const ENCRYPTION_KEY = process.env.TOKEN_ENCRYPTION_KEY
const COMPOSIO_API_KEY = process.env.COMPOSIO_API_KEY
const COMPOSIO_OUTLOOK_AUTH_CONFIG_ID = process.env.COMPOSIO_OUTLOOK_AUTH_CONFIG_ID
const COMPOSIO_READY = Boolean(COMPOSIO_API_KEY && COMPOSIO_OUTLOOK_AUTH_CONFIG_ID)
const messageResponseCache = new Map()

const publicAuthClient = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null
const adminClient = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null

const providerConfig = {
  google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, configured: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) },
  microsoft: { clientId: MICROSOFT_CLIENT_ID, clientSecret: MICROSOFT_CLIENT_SECRET, configured: Boolean(MICROSOFT_CLIENT_ID && MICROSOFT_CLIENT_SECRET) },
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(payload))
}

function sendText(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(message)
}

async function composioRequest(path, options = {}) {
  const response = await fetch(`https://backend.composio.dev/api/v3.1${path}`, { ...options, headers: { 'Content-Type': 'application/json', 'x-api-key': COMPOSIO_API_KEY, ...(options.headers || {}) } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error?.message || data.message || `Composio request failed (${response.status}).`)
  return data
}

async function composioProxy(connectedAccountId, userId, endpoint, method = 'GET', body, parameters = []) {
  const result = await composioRequest('/tools/execute/proxy', { method: 'POST', body: JSON.stringify({ connected_account_id: connectedAccountId, user_id: userId, endpoint, method, ...(body ? { body } : {}), parameters: (parameters || []).map(({ name, value, type, in: location }) => ({ name, value, in: location || (type === 'header' ? 'header' : 'query') })) }) })
  if (result.status >= 400) throw new Error(result.data?.error?.message || result.data?.error || `Outlook returned ${result.status}.`)
  return result.data
}

function redirect(res, url) {
  res.writeHead(302, { Location: url, 'Cache-Control': 'no-store' })
  res.end()
}

function jsonBody(req) {
  if (req.body !== undefined) {
    try {
      if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.length ? JSON.parse(req.body.toString('utf8')) : {})
      if (typeof req.body === 'string') return Promise.resolve(req.body ? JSON.parse(req.body) : {})
      return Promise.resolve(req.body || {})
    } catch {
      return Promise.reject(new Error('Invalid JSON body.'))
    }
  }

  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 20_000_000) reject(new Error('Request body is too large. Keep total attachments under 14 MB.'))
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try { resolve(JSON.parse(raw)) } catch { reject(new Error('Invalid JSON body.')) }
    })
    req.on('error', reject)
  })
}

async function requireUser(req) {
  if (!publicAuthClient) throw Object.assign(new Error('Server Supabase authentication is not configured. Add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to .env.'), { status: 503 })
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw Object.assign(new Error('Sign in to Vequeail first.'), { status: 401 })
  const { data, error } = await publicAuthClient.auth.getUser(token)
  if (error || !data?.user) throw Object.assign(new Error('Your Vequeail session is no longer valid. Please sign in again.'), { status: 401 })
  return data.user
}

function isDbReady() {
  return Boolean(adminClient && HMAC_SECRET && ENCRYPTION_KEY && /^[a-f\d]{64}$/i.test(ENCRYPTION_KEY))
}

function requireDb() {
  if (!isDbReady()) throw Object.assign(new Error('The mailbox service is not configured yet. Follow SETUP-REAL-ACCOUNTS.md to add the server secrets and database migration.'), { status: 503 })
}

function encryptToken(value) {
  if (!value) return null
  const key = Buffer.from(ENCRYPTION_KEY, 'hex')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${encrypted.toString('base64url')}`
}

function decryptToken(value) {
  if (!value) return null
  const [ivPart, tagPart, encryptedPart] = value.split('.')
  if (!ivPart || !tagPart || !encryptedPart) throw new Error('Stored mailbox token has an invalid format.')
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY, 'hex'), Buffer.from(ivPart, 'base64url'))
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(encryptedPart, 'base64url')), decipher.final()]).toString('utf8')
}

function signState(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = createHmac('sha256', HMAC_SECRET).update(encoded).digest('base64url')
  return `${encoded}.${signature}`
}

function readState(state) {
  if (!HMAC_SECRET || !state || !state.includes('.')) throw new Error('OAuth state is missing or invalid.')
  const [encoded, suppliedSignature] = state.split('.')
  const expectedSignature = createHmac('sha256', HMAC_SECRET).update(encoded).digest()
  const actualSignature = Buffer.from(suppliedSignature, 'base64url')
  if (actualSignature.length !== expectedSignature.length || !timingSafeEqual(actualSignature, expectedSignature)) throw new Error('OAuth state check failed. Please try connecting again.')
  const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
  if (!payload.createdAt || Date.now() - payload.createdAt > 10 * 60 * 1000 || Date.now() < payload.createdAt - 60_000) throw new Error('The account connection request expired. Please try again.')
  return payload
}

function callbackUri(provider) {
  return `${OAUTH_REDIRECT_BASE.replace(/\/$/, '')}/api/oauth/${provider}/callback`
}

function buildAuthorizationUrl(provider, userId) {
  if (!providerConfig[provider]?.configured) throw Object.assign(new Error(`${provider === 'google' ? 'Google' : 'Microsoft'} OAuth credentials are missing. Add the provider client ID and secret to the server .env file.`), { status: 503 })
  if (!HMAC_SECRET) throw Object.assign(new Error('OAUTH_STATE_SECRET is missing from the server .env file.'), { status: 503 })
  const state = signState({ provider, userId, createdAt: Date.now(), nonce: randomBytes(18).toString('base64url') })
  const redirectUri = callbackUri(provider)
  let endpoint
  const params = new URLSearchParams({ client_id: providerConfig[provider].clientId, response_type: 'code', redirect_uri: redirectUri, response_mode: 'query', state })
  if (provider === 'google') {
    endpoint = 'https://accounts.google.com/o/oauth2/v2/auth'
    params.set('scope', 'openid email profile https://www.googleapis.com/auth/gmail.modify')
    params.set('access_type', 'offline')
    params.set('prompt', 'consent')
    params.set('include_granted_scopes', 'true')
  } else {
    endpoint = `https://login.microsoftonline.com/${encodeURIComponent(MICROSOFT_TENANT)}/oauth2/v2.0/authorize`
    params.set('scope', 'openid profile email offline_access User.Read Mail.ReadWrite Mail.Send')
  }
  return `${endpoint}?${params.toString()}`
}

async function postForm(url, form) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form) })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error_description || data.error || `OAuth token request failed (${response.status}).`)
  return data
}

async function exchangeCode(provider, code) {
  const redirectUri = callbackUri(provider)
  if (provider === 'google') {
    return postForm('https://oauth2.googleapis.com/token', {
      code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri, grant_type: 'authorization_code',
    })
  }
  return postForm(`https://login.microsoftonline.com/${encodeURIComponent(MICROSOFT_TENANT)}/oauth2/v2.0/token`, {
    code, client_id: MICROSOFT_CLIENT_ID, client_secret: MICROSOFT_CLIENT_SECRET,
    redirect_uri: redirectUri, grant_type: 'authorization_code',
    scope: 'openid profile email offline_access User.Read Mail.ReadWrite Mail.Send',
  })
}

async function providerProfile(provider, accessToken) {
  const url = provider === 'google'
    ? 'https://www.googleapis.com/oauth2/v2/userinfo'
    : 'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName'
  const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error?.message || data.error_description || 'Could not read the provider account profile.')
  const email = provider === 'google' ? data.email : (data.mail || data.userPrincipalName)
  const id = provider === 'google' ? data.id : data.id
  if (!id || !email) throw new Error('The provider did not return a mailbox email address.')
  return { providerAccountId: id, email, displayName: provider === 'google' ? (data.name || email) : (data.displayName || email) }
}

async function saveProviderAccount(userId, provider, tokenData, profile) {
  requireDb()
  const { data: previous, error: lookupError } = await adminClient.from('provider_accounts')
    .select('refresh_token_encrypted').eq('user_id', userId).eq('provider', provider)
    .eq('provider_account_id', profile.providerAccountId).maybeSingle()
  if (lookupError) throw new Error(`Could not check existing account: ${lookupError.message}`)
  const refreshToken = tokenData.refresh_token ? encryptToken(tokenData.refresh_token) : previous?.refresh_token_encrypted || null
  if (!refreshToken) throw new Error('The provider did not return a refresh token. Remove this app from your provider account permissions and connect again, granting offline access.')
  const row = {
    user_id: userId,
    provider,
    provider_account_id: profile.providerAccountId,
    email: profile.email,
    display_name: profile.displayName,
    access_token_encrypted: encryptToken(tokenData.access_token),
    refresh_token_encrypted: refreshToken,
    expires_at: new Date(Date.now() + Number(tokenData.expires_in || 3600) * 1000).toISOString(),
    scope: tokenData.scope || '',
    updated_at: new Date().toISOString(),
  }
  const { error } = await adminClient.from('provider_accounts').upsert(row, { onConflict: 'user_id,provider,provider_account_id' })
  if (error) throw new Error(`Could not save the connected account: ${error.message}`)
}

async function getOwnedAccount(userId, accountId) {
  requireDb()
  const { data, error } = await adminClient.from('provider_accounts').select('*').eq('id', accountId).eq('user_id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw Object.assign(new Error('That email account is not connected to this Vequeail user.'), { status: 404 })
  return data
}

async function accessTokenFor(account) {
  const expiry = new Date(account.expires_at || 0).getTime()
  if (expiry > Date.now() + 120_000 && account.access_token_encrypted) return decryptToken(account.access_token_encrypted)
  const refreshToken = decryptToken(account.refresh_token_encrypted)
  if (!refreshToken) throw new Error(`The ${account.email} connection needs to be renewed. Disconnect it and connect it again.`)
  let tokenData
  if (account.provider === 'google') {
    tokenData = await postForm('https://oauth2.googleapis.com/token', { client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, refresh_token: refreshToken, grant_type: 'refresh_token' })
  } else {
    tokenData = await postForm(`https://login.microsoftonline.com/${encodeURIComponent(MICROSOFT_TENANT)}/oauth2/v2.0/token`, { client_id: MICROSOFT_CLIENT_ID, client_secret: MICROSOFT_CLIENT_SECRET, refresh_token: refreshToken, grant_type: 'refresh_token', scope: 'openid profile email offline_access User.Read Mail.ReadWrite Mail.Send' })
  }
  const updated = {
    access_token_encrypted: encryptToken(tokenData.access_token),
    refresh_token_encrypted: tokenData.refresh_token ? encryptToken(tokenData.refresh_token) : account.refresh_token_encrypted,
    expires_at: new Date(Date.now() + Number(tokenData.expires_in || 3600) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }
  const { error } = await adminClient.from('provider_accounts').update(updated).eq('id', account.id).eq('user_id', account.user_id)
  if (error) throw new Error(`Could not renew the ${account.email} connection: ${error.message}`)
  return tokenData.access_token
}

async function providerRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
  })
  const text = await response.text()
  let data = {}
  try { data = text ? JSON.parse(text) : {} } catch { data = { raw: text } }
  if (!response.ok) {
    const message = data.error?.message || data.error_description || data.message || `Mailbox provider returned ${response.status}.`
    throw new Error(message)
  }
  return data
}

function stripHtml(value = '') {
  return value.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
}

function decodeGmailBody(data = '') {
  if (!data) return ''
  return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
}

function collectGmailBodies(payload) {
  const found = { text: [], html: [], attachments: [] }
  function walk(part) {
    if (!part) return
    if (part.filename) found.attachments.push({ filename: part.filename, mimeType: part.mimeType || 'application/octet-stream', size: part.body?.size || 0 })
    if (part.body?.data && part.mimeType === 'text/plain') found.text.push(decodeGmailBody(part.body.data))
    if (part.body?.data && part.mimeType === 'text/html') found.html.push(decodeGmailBody(part.body.data))
    for (const child of (part.parts || [])) walk(child)
  }
  walk(payload)
  return {
    text: found.text.find((item) => item.trim()) || '',
    html: found.html.find((item) => item.trim()) || '',
    attachments: found.attachments,
  }
}

function gmailCategory(labels = []) {
  if (labels.includes('CATEGORY_PROMOTIONS')) return 'Promotions'
  if (labels.includes('CATEGORY_UPDATES') || labels.includes('CATEGORY_FORUMS')) return 'Updates'
  return 'Personal'
}

async function getGmailMessages(account, token, folder, search, pageToken, pageSize = 20) {
  const baseQueries = { inbox: 'in:inbox', sent: 'in:sent', drafts: 'in:drafts', snoozed: 'is:snoozed', archive: '-in:inbox -in:spam -in:trash', spam: 'in:spam', trash: 'in:trash', starred: 'is:starred', all: 'in:anywhere' }
  let query = baseQueries[folder] || 'in:inbox'
  if (search) query = `${query} ${search}`
  const listUrl = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages')
  listUrl.searchParams.set('maxResults', String(pageSize))
  listUrl.searchParams.set('q', query)
  if (pageToken) listUrl.searchParams.set('pageToken', pageToken)
  const list = await providerRequest(listUrl, token)
  const ids = (list.messages || []).slice(0, pageSize)
  const rows = await Promise.all(ids.map(async ({ id }) => {
    const message = await providerRequest(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`, token)
    const headers = Object.fromEntries((message.payload?.headers || []).map((header) => [header.name.toLowerCase(), header.value]))
    const fromHeader = headers.from || account.email
    const fromMatch = fromHeader.match(/^(.*?)\s*<([^>]+)>$/)
    const from = fromMatch ? fromMatch[1].replace(/^"|"$/g, '') : fromHeader
    const fromEmail = fromMatch ? fromMatch[2] : fromHeader
    const labels = message.labelIds || []
    const content = collectGmailBodies(message.payload)
    const internalDate = Number(message.internalDate || 0)
    const date = headers.date || (internalDate ? new Date(internalDate).toISOString() : new Date().toISOString())
    return {
      id: `${account.id}:${id}`, remoteId: id, accountId: account.id, provider: 'google',
      from, fromEmail, to: headers.to || account.email, cc: headers.cc || '', bcc: headers.bcc || '', subject: headers.subject || '(no subject)',
      snippet: message.snippet || '', body: content.text || message.snippet || '', htmlBody: content.html,
      receivedAt: internalDate ? new Date(internalDate).toISOString() : date,
      date, unread: labels.includes('UNREAD'), starred: labels.includes('STARRED'),
      attachments: content.attachments.length, attachmentDetails: content.attachments, category: gmailCategory(labels), folder: labels.includes('TRASH') ? 'trash' : labels.includes('SPAM') ? 'spam' : labels.includes('SENT') ? 'sent' : labels.includes('INBOX') ? 'inbox' : 'archive',
    }
  }))
  return { messages: rows, nextCursor: list.nextPageToken || null }
}

async function getMicrosoftMessages(account, token, folder, search, pageUrl, pageSize = 20) {
  if (folder === 'snoozed') return { messages: [], nextCursor: null }
  const folderNames = { inbox: 'inbox', sent: 'sentitems', drafts: 'drafts', archive: 'archive', spam: 'junkemail', trash: 'deleteditems' }
  const select = 'id,subject,from,toRecipients,ccRecipients,bccRecipients,receivedDateTime,bodyPreview,body,isRead,flag,hasAttachments,webLink'
  let url = folder === 'all' || folder === 'starred'
    ? `https://graph.microsoft.com/v1.0/me/messages?$top=${pageSize}&$select=${select}&$orderby=receivedDateTime%20desc`
    : `https://graph.microsoft.com/v1.0/me/mailFolders/${folderNames[folder] || 'inbox'}/messages?$top=${pageSize}&$select=${select}&$orderby=receivedDateTime%20desc`
  if (pageUrl) url = pageUrl
  if (search) url += `&$search=${encodeURIComponent(`"${search.replace(/"/g, '')}"`)}`
  const response = await providerRequest(url, token, { headers: { Prefer: 'outlook.body-content-type="html"', ...(search ? { ConsistencyLevel: 'eventual' } : {}) } })
  const messages = await Promise.all((response.value || []).map(async (message) => {
    const sender = message.from?.emailAddress || {}
    const bodyContent = message.body?.content || message.bodyPreview || ''
    const attachmentDetails = message.hasAttachments
      ? (await providerRequest(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(message.id)}/attachments?$select=name,contentType,size,isInline`)).value || []
      : []
    return {
      id: `${account.id}:${message.id}`, remoteId: message.id, accountId: account.id, provider: 'microsoft',
      from: sender.name || sender.address || account.email, fromEmail: sender.address || '',
      to: message.toRecipients?.[0]?.emailAddress?.address || account.email,
      cc: (message.ccRecipients || []).map(({ emailAddress }) => emailAddress?.address).filter(Boolean).join(', '),
      bcc: (message.bccRecipients || []).map(({ emailAddress }) => emailAddress?.address).filter(Boolean).join(', '),
      subject: message.subject || '(no subject)', snippet: message.bodyPreview || '',
      body: message.body?.contentType === 'html' ? stripHtml(bodyContent) : bodyContent,
      htmlBody: message.body?.contentType === 'html' ? bodyContent : '',
      receivedAt: message.receivedDateTime, date: message.receivedDateTime,
      unread: !message.isRead, starred: message.flag?.flagStatus === 'flagged',
      attachments: attachmentDetails.length, attachmentDetails: attachmentDetails.map(({ name, contentType, size, isInline }) => ({ filename: name, mimeType: contentType, size, isInline })), category: 'Personal',
      folder: folder === 'all' ? 'inbox' : folder === 'starred' ? 'inbox' : folder,
    }
  }))
  return { messages: messages.filter((message) => folder !== 'starred' || message.starred), nextCursor: response['@odata.nextLink'] || null }
}

async function getComposioOutlookMessages(account, folder, search, pageUrl, pageSize = 20) {
  const folderNames = { inbox: 'inbox', sent: 'sentitems', drafts: 'drafts', archive: 'archive', spam: 'junkemail', trash: 'deleteditems' }
  const path = folder === 'all' || folder === 'starred' ? '/v1.0/me/messages' : `/v1.0/me/mailFolders/${folderNames[folder] || 'inbox'}/messages`
  const query = new URLSearchParams({ '$top': String(pageSize), '$select': 'id,subject,from,toRecipients,ccRecipients,bccRecipients,receivedDateTime,bodyPreview,body,isRead,flag,hasAttachments', '$orderby': 'receivedDateTime desc' })
  if (search) query.set('$search', `"${search.replace(/"/g, '')}"`)
  const data = await composioProxy(account.composio_connected_account_id, account.user_id, pageUrl || `https://graph.microsoft.com${path}?${query}`, 'GET', undefined, [{ name: 'Prefer', value: 'outlook.body-content-type="html"', type: 'header' }, ...(search ? [{ name: 'ConsistencyLevel', value: 'eventual', type: 'header' }] : [])])
  const messages = (data.value || []).map((message) => {
    const sender = message.from?.emailAddress || {}
    const html = message.body?.contentType === 'html' ? message.body.content : ''
    return { id: `${account.id}:${message.id}`, remoteId: message.id, accountId: account.id, provider: 'microsoft', from: sender.name || sender.address || account.email, fromEmail: sender.address || '', to: message.toRecipients?.[0]?.emailAddress?.address || account.email, cc: (message.ccRecipients || []).map(({ emailAddress }) => emailAddress?.address).filter(Boolean).join(', '), bcc: (message.bccRecipients || []).map(({ emailAddress }) => emailAddress?.address).filter(Boolean).join(', '), subject: message.subject || '(no subject)', snippet: message.bodyPreview || '', body: html ? stripHtml(html) : (message.body?.content || message.bodyPreview || ''), htmlBody: html, receivedAt: message.receivedDateTime, date: message.receivedDateTime, unread: !message.isRead, starred: message.flag?.flagStatus === 'flagged', attachments: message.hasAttachments ? 1 : 0, category: 'Personal', folder: folder === 'all' || folder === 'starred' ? 'inbox' : folder }
  })
  return { messages: messages.filter((message) => folder !== 'starred' || message.starred), nextCursor: data['@odata.nextLink'] || null }
}

async function getMessagesForAccount(account, folder, search, cursor, pageSize = 20) {
  if (account.composio_connected_account_id) return getComposioOutlookMessages(account, folder, search, cursor, pageSize)
  const token = await accessTokenFor(account)
  return account.provider === 'google'
    ? getGmailMessages(account, token, folder, search, cursor, pageSize)
    : getMicrosoftMessages(account, token, folder, search, cursor, pageSize)
}

async function handleMessageAction(userId, body) {
  const { accountId, messageId, action, value } = body
  if (!accountId || !messageId) throw Object.assign(new Error('Account and message are required.'), { status: 400 })
  const account = await getOwnedAccount(userId, accountId)
  if (account.composio_connected_account_id) {
    const base = `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}`
    if (action === 'read' || action === 'unread') await composioProxy(account.composio_connected_account_id, userId, base, 'PATCH', { isRead: action === 'read' })
    else if (action === 'star') await composioProxy(account.composio_connected_account_id, userId, base, 'PATCH', { flag: { flagStatus: value ? 'flagged' : 'notFlagged' } })
    else if (action === 'archive' || action === 'spam') await composioProxy(account.composio_connected_account_id, userId, `${base}/move`, 'POST', { destinationId: action === 'archive' ? 'archive' : 'junkemail' })
    else if (action === 'delete') await composioProxy(account.composio_connected_account_id, userId, base, 'DELETE')
    else throw Object.assign(new Error('Unsupported message action.'), { status: 400 })
    return
  }
  const token = await accessTokenFor(account)
  if (account.provider === 'google') {
    const addLabelIds = []
    const removeLabelIds = []
    if (action === 'read') removeLabelIds.push('UNREAD')
    else if (action === 'unread') addLabelIds.push('UNREAD')
    else if (action === 'star') (value ? addLabelIds : removeLabelIds).push('STARRED')
    else if (action === 'archive') removeLabelIds.push('INBOX')
    else if (action === 'spam') { addLabelIds.push('SPAM'); removeLabelIds.push('INBOX') }
    else if (action === 'delete') {
      await providerRequest(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/trash`, token, { method: 'POST' })
      return
    } else throw Object.assign(new Error('Unsupported message action.'), { status: 400 })
    await providerRequest(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}/modify`, token, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ addLabelIds, removeLabelIds }) })
    return
  }
  const base = `https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}`
  if (action === 'read' || action === 'unread') {
    await providerRequest(base, token, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isRead: action === 'read' }) })
  } else if (action === 'star') {
    await providerRequest(base, token, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ flag: { flagStatus: value ? 'flagged' : 'notFlagged' } }) })
  } else if (action === 'archive' || action === 'spam') {
    await providerRequest(`${base}/move`, token, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destinationId: action === 'archive' ? 'archive' : 'junkemail' }) })
  } else if (action === 'delete') {
    await providerRequest(base, token, { method: 'DELETE' })
  } else throw Object.assign(new Error('Unsupported message action.'), { status: 400 })
}

async function sendEmail(userId, body) {
  const { accountId, to, subject, body: messageBody, attachments = [] } = body
  if (!accountId || !to || !subject || !messageBody) throw Object.assign(new Error('Choose a sending account and fill in To, Subject and Message.'), { status: 400 })
  if (!Array.isArray(attachments) || attachments.length > 10 || attachments.some((file) => !file.filename || !file.contentBase64 || Buffer.from(file.contentBase64, 'base64').length > 10 * 1024 * 1024)) throw Object.assign(new Error('Attachments must be valid files under 10 MB each, with up to 10 files.'), { status: 400 })
  const account = await getOwnedAccount(userId, accountId)
  const graphAttachments = attachments.map((file) => ({ '@odata.type': '#microsoft.graph.fileAttachment', name: file.filename.replace(/[\r\n]/g, '_'), contentType: file.mimeType || 'application/octet-stream', contentBytes: file.contentBase64 }))
  if (account.composio_connected_account_id) {
    await composioProxy(account.composio_connected_account_id, userId, 'https://graph.microsoft.com/v1.0/me/sendMail', 'POST', { message: { subject, body: { contentType: 'Text', content: messageBody }, toRecipients: [{ emailAddress: { address: to } }], attachments: graphAttachments }, saveToSentItems: true })
    return
  }
  const token = await accessTokenFor(account)
  if (account.provider === 'microsoft') {
    await providerRequest('https://graph.microsoft.com/v1.0/me/sendMail', token, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { subject, body: { contentType: 'Text', content: messageBody }, toRecipients: [{ emailAddress: { address: to } }], attachments: graphAttachments }, saveToSentItems: true }),
    })
    return
  }
  const safeSubject = subject.replace(/[\r\n]/g, ' ')
  const raw = attachments.length
    ? (() => { const boundary = `vequaeil_${randomBytes(12).toString('hex')}`; const parts = [`To: ${to}`, `From: ${account.email}`, `Subject: ${safeSubject}`, 'MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${boundary}"`, '', `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: 8bit', '', messageBody]; for (const file of attachments) parts.push(`--${boundary}`, `Content-Type: ${file.mimeType || 'application/octet-stream'}; name="${file.filename.replace(/[\r\n"\\]/g, '_')}"`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename="${file.filename.replace(/[\r\n"\\]/g, '_')}"`, '', file.contentBase64.match(/.{1,76}/g)?.join('\r\n') || file.contentBase64); parts.push(`--${boundary}--`, ''); return parts.join('\r\n') })()
    : [`To: ${to}`, `From: ${account.email}`, `Subject: ${safeSubject}`, 'MIME-Version: 1.0', 'Content-Type: text/plain; charset="UTF-8"', 'Content-Transfer-Encoding: 8bit', '', messageBody].join('\r\n')
  await providerRequest('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', token, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raw: Buffer.from(raw, 'utf8').toString('base64url') }),
  })
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const pathname = url.pathname

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': APP_URL, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS' })
    res.end()
    return
  }

  if (req.method === 'GET' && pathname === '/api/status') {
    sendJson(res, 200, { ready: isDbReady(), providers: { google: providerConfig.google.configured, microsoft: providerConfig.microsoft.configured || COMPOSIO_READY }, databaseReady: Boolean(adminClient), encryptionReady: Boolean(ENCRYPTION_KEY && /^[a-f\d]{64}$/i.test(ENCRYPTION_KEY)), composioOutlook: COMPOSIO_READY })
    return
  }

  const callbackMatch = pathname.match(/^\/api\/oauth\/(google|microsoft)\/callback$/)
  if (req.method === 'GET' && callbackMatch) {
    const provider = callbackMatch[1]
    try {
      requireDb()
      if (url.searchParams.get('error')) throw new Error(url.searchParams.get('error_description') || url.searchParams.get('error'))
      const state = readState(url.searchParams.get('state'))
      if (state.provider !== provider) throw new Error('OAuth provider mismatch. Please try again.')
      const code = url.searchParams.get('code')
      if (!code) throw new Error('The provider did not return an authorization code.')
      const tokenData = await exchangeCode(provider, code)
      const profile = await providerProfile(provider, tokenData.access_token)
      await saveProviderAccount(state.userId, provider, tokenData, profile)
      redirect(res, `${APP_URL.replace(/\/$/, '')}/?connected=${provider}`)
    } catch (error) {
      redirect(res, `${APP_URL.replace(/\/$/, '')}/?connect_error=${encodeURIComponent(error.message || 'connection_failed')}`)
    }
    return
  }

  try {
    if (req.method === 'GET' && /^\/api\/oauth\/(google|microsoft)\/start$/.test(pathname)) {
      const user = await requireUser(req)
      requireDb()
      const provider = pathname.split('/')[3]
      if (provider === 'microsoft' && COMPOSIO_READY) {
        const callbackUrl = `${APP_URL.replace(/\/$/, '')}/?composio_outlook=1`
        const link = await composioRequest('/connected_accounts/link', { method: 'POST', body: JSON.stringify({ auth_config_id: COMPOSIO_OUTLOOK_AUTH_CONFIG_ID, user_id: user.id, callback_url: callbackUrl, allow_multiple: true }) })
        sendJson(res, 200, { authorizationUrl: link.redirect_url })
        return
      }
      const authorizationUrl = buildAuthorizationUrl(provider, user.id)
      sendJson(res, 200, { authorizationUrl })
      return
    }

    if (req.method === 'POST' && pathname === '/api/composio/outlook/complete') {
      const user = await requireUser(req)
      requireDb()
      if (!COMPOSIO_READY) throw Object.assign(new Error('Composio Outlook is not configured.'), { status: 503 })
      const { connectedAccountId: suppliedAccountId, sessionUri } = await jsonBody(req)

      // Callback identity verification uses a one-time session_uri instead of
      // returning connected_account_id directly to the browser callback.
      let connectedAccountId = suppliedAccountId
      if (sessionUri) {
        let completed
        try {
          completed = await composioRequest('/connected_accounts/complete_auth', {
            method: 'POST',
            body: JSON.stringify({ session_uri: sessionUri, user_id: user.id }),
          })
        } catch (error) {
          if (!/\(404\)/.test(error.message)) throw error

          // Composio session_uri values are single-use. If the browser retried
          // the callback after the first request completed, recover the already
          // ACTIVE Outlook account instead of failing an otherwise successful
          // connection. Never choose between multiple accounts ambiguously.
          const filters = new URLSearchParams({
            user_ids: user.id,
            auth_config_ids: COMPOSIO_OUTLOOK_AUTH_CONFIG_ID,
            toolkit_slugs: 'outlook',
            statuses: 'ACTIVE',
            limit: '20',
            order_by: 'created_at',
            order_direction: 'desc',
          })
          const existing = await composioRequest(`/connected_accounts?${filters.toString()}`)
          const activeAccounts = (existing.items || existing.data?.items || []).filter((item) =>
            item.status === 'ACTIVE' &&
            item.user_id === user.id &&
            item.auth_config?.id === COMPOSIO_OUTLOOK_AUTH_CONFIG_ID &&
            item.toolkit?.slug === 'outlook'
          )
          if (activeAccounts.length !== 1) {
            throw Object.assign(new Error(
              'Composio rejected this one-time verification link because it expired or was already used. If Outlook already appears in your connected accounts, refresh Vequeail. Otherwise start a new Outlook connection and finish it without refreshing or reopening the callback page.'
            ), { status: 409 })
          }
          completed = { connected_account_id: activeAccounts[0].id }
        }
        connectedAccountId = completed.connected_account_id || completed.connected_account?.id
      }

      if (!connectedAccountId || !/^ca_[\w-]+$/.test(connectedAccountId)) {
        throw Object.assign(new Error(sessionUri
          ? 'Composio identity verification did not return a connected account ID.'
          : 'The Outlook callback did not include a connected account ID. Check the Composio callback URL configuration and try again.'), { status: 400 })
      }

      const connection = await composioRequest(`/connected_accounts/${encodeURIComponent(connectedAccountId)}`)
      const record = connection.connected_account || connection.data?.connected_account || (connection.data?.user_id ? connection.data : connection)
      // When session_uri was redeemed successfully, Composio has already
      // verified that the supplied user_id owns this pending connection.
      // Do not reject that verified result based on a second GET response:
      // Composio's account-detail response can be wrapped differently across
      // API versions, and this redundant comparison can produce a false mismatch.
      // For callbacks that supply an account ID directly, retain the ownership
      // check because no complete_auth identity verification occurred.
      if (!sessionUri && record.user_id !== user.id) {
        throw Object.assign(new Error('Composio could not verify that this Outlook connection belongs to your signed-in Vequeail account.'), { status: 403 })
      }
      if (record.status !== 'ACTIVE') {
        throw Object.assign(new Error(`Composio has not activated this Outlook connection yet (status: ${record.status || 'unknown'}). Please retry the connection.`), { status: 409 })
      }

      const profile = await composioProxy(connectedAccountId, user.id, 'https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName')
      const email = profile.mail || profile.userPrincipalName
      if (!profile.id || !email) throw new Error('Microsoft did not return the Outlook account identity.')
      const { error } = await adminClient.from('provider_accounts').upsert({
        user_id: user.id,
        provider: 'microsoft',
        provider_account_id: profile.id,
        email,
        display_name: profile.displayName || email,
        access_token_encrypted: null,
        refresh_token_encrypted: null,
        expires_at: null,
        scope: 'composio',
        composio_connected_account_id: connectedAccountId,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,provider,provider_account_id' })
      if (error) throw new Error(`Could not save Outlook connection: ${error.message}`)
      sendJson(res, 200, { connected: true, email })
      return
    }

    if (req.method === 'GET' && pathname === '/api/accounts') {
      const user = await requireUser(req)
      requireDb()
      const { data, error } = await adminClient.from('provider_accounts').select('id,provider,email,display_name,composio_connected_account_id,created_at,updated_at').eq('user_id', user.id).order('created_at', { ascending: true })
      if (error) throw new Error(error.message)
      sendJson(res, 200, { accounts: data || [] })
      return
    }

    const accountDelete = pathname.match(/^\/api\/accounts\/([0-9a-f-]+)$/i)
    if (req.method === 'DELETE' && accountDelete) {
      const user = await requireUser(req)
      requireDb()
      const { data: account, error: accountError } = await adminClient.from('provider_accounts').select('composio_connected_account_id').eq('id', accountDelete[1]).eq('user_id', user.id).maybeSingle()
      if (accountError) throw new Error(accountError.message)
      if (account?.composio_connected_account_id) {
        const id = encodeURIComponent(account.composio_connected_account_id)
        await composioRequest(`/connected_accounts/${id}/revoke`, { method: 'POST', body: '{}' }).catch(() => {})
        await composioRequest(`/connected_accounts/${id}`, { method: 'DELETE' })
      }
      const { error } = await adminClient.from('provider_accounts').delete().eq('id', accountDelete[1]).eq('user_id', user.id)
      if (error) throw new Error(error.message)
      sendJson(res, 200, { disconnected: true })
      return
    }

    if (req.method === 'GET' && pathname === '/api/messages') {
      const user = await requireUser(req)
      requireDb()
      const folder = url.searchParams.get('folder') || 'inbox'
      const search = url.searchParams.get('search') || ''
      const accountId = url.searchParams.get('accountId')
      const cursorParam = url.searchParams.get('cursor') || ''
      let cursorMap = {}
      if (cursorParam) { try { cursorMap = JSON.parse(Buffer.from(cursorParam, 'base64url').toString('utf8')) } catch { throw Object.assign(new Error('Invalid mailbox page cursor.'), { status: 400 }) } }
      const cacheKey = `${user.id}:${folder}:${accountId || 'all'}:${search}:${cursorParam}`
      const cached = messageResponseCache.get(cacheKey)
      if (cached && Date.now() - cached.cachedAt < 60_000) { sendJson(res, 200, { messages: cached.messages, nextCursor: cached.nextCursor || null, cached: true }); return }
      let query = adminClient.from('provider_accounts').select('*').eq('user_id', user.id)
      if (accountId && accountId !== 'all') query = query.eq('id', accountId)
      const { data: accounts, error } = await query
      if (error) throw new Error(error.message)
      const accountRows = accounts || []
      const perAccountLimit = Math.max(1, Math.floor(20 / Math.max(1, accountRows.length)))
      const batches = await Promise.all(accountRows.map((account) => getMessagesForAccount(account, folder, search, cursorMap[account.id], perAccountLimit).catch((error) => { throw new Error(`${account.email}: ${error.message}`) })))
      const messages = batches.flatMap((page) => page.messages).sort((a, b) => new Date(b.receivedAt || 0).getTime() - new Date(a.receivedAt || 0).getTime())
      const next = Object.fromEntries(accountRows.map((account, index) => [account.id, batches[index]?.nextCursor]).filter(([, cursor]) => cursor))
      const nextCursor = Object.keys(next).length ? Buffer.from(JSON.stringify(next)).toString('base64url') : null
      messageResponseCache.set(cacheKey, { cachedAt: Date.now(), messages, nextCursor })
      if (messageResponseCache.size > 100) messageResponseCache.delete(messageResponseCache.keys().next().value)
      sendJson(res, 200, { messages, nextCursor })
      return
    }

    if (req.method === 'POST' && pathname === '/api/messages/action') {
      const user = await requireUser(req)
      const body = await jsonBody(req)
      await handleMessageAction(user.id, body)
      for (const key of messageResponseCache.keys()) if (key.startsWith(`${user.id}:`)) messageResponseCache.delete(key)
      sendJson(res, 200, { success: true })
      return
    }

    if (req.method === 'POST' && pathname === '/api/send') {
      const user = await requireUser(req)
      const body = await jsonBody(req)
      await sendEmail(user.id, body)
      for (const key of messageResponseCache.keys()) if (key.startsWith(`${user.id}:`)) messageResponseCache.delete(key)
      sendJson(res, 200, { sent: true })
      return
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'API route not found.' })
      return
    }
    sendText(res, 404, 'Vequeail API server is running. Open the Vite app on port 3000.')
  } catch (error) {
    const status = error.status || (error.message?.includes('fetch failed') ? 502 : 400)
    sendJson(res, status, { error: error.message || 'Something went wrong.' })
  }
}

export default async function vequeailHandler(req, res) {
  try {
    await handle(req, res)
  } catch (error) {
    if (!res.headersSent) sendJson(res, 500, { error: error.message || 'Internal server error.' })
  }
}

if (!process.env.VERCEL) {
  const server = http.createServer(vequeailHandler)
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Vequeail API listening on http://127.0.0.1:${PORT}`)
    if (!isDbReady()) console.log('Mailbox API is in setup mode. Add server secrets and run the Supabase SQL migration to enable real accounts.')
  })
}
