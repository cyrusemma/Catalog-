// notify-new-arrival
// One Web Push sender for the whole site. It handles four kinds of request:
//
//   { order_id }              New-order alert to the shop's owner. Sent by the
//                             cart right after a customer places an order, so
//                             any caller may send it (guests included). The
//                             message is built here from the order row, never
//                             from the request, and only for an order placed
//                             in the last 15 minutes.
//   { product_id }            New-arrival alert. A platform admin reaches
//                             every opted-in subscriber; a shop owner reaches
//                             opted-in customers who follow that shop.
//   { title, body, user_id }  Admin only: a custom message to one customer.
//   { title, body }           Admin only: a custom broadcast to every
//                             opted-in subscriber.
//
// Broadcasts skip anyone whose profile has notify_new_arrivals = false.

import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY')!
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY')!
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@example.com'
const SITE_URL = Deno.env.get('SITE_URL') || ''

const ORDER_ALERT_WINDOW_MS = 15 * 60 * 1000

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  })
}

type SubRow = { id: string; endpoint: string; p256dh: string; auth: string; user_id: string }

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

  let body: {
    order_id?: string
    product_id?: string
    user_id?: string
    title?: string
    body?: string
    click_url?: string
  } = {}
  try { body = await req.json() } catch { /* tolerate empty body */ }

  // Who is calling? A guest sends the anon key, which has no user behind it.
  const authHeader = req.headers.get('Authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
  let callerId: string | null = null
  let isAdmin = false
  if (token) {
    const { data } = await adminClient.auth.getUser(token)
    if (data?.user) {
      callerId = data.user.id
      isAdmin = (data.user.app_metadata as Record<string, unknown> | null)?.role === 'admin'
    }
  }

  let payload = ''
  // Who gets it: one user, the followers of a shop, or everyone opted in.
  let target: { kind: 'user'; userId: string } | { kind: 'followers'; storeId: string } | { kind: 'all' }

  if (body.order_id) {
    // ── New-order alert to the shop owner ──
    const { data: order } = await adminClient
      .from('orders')
      .select('id, store_id, customer_name, total, currency, created_at')
      .eq('id', body.order_id)
      .maybeSingle()
    if (!order) return json({ error: 'Order not found' }, 404)
    if (!order.store_id) return json({ ok: true, sent: 0, skipped: 'platform order' })
    if (Date.now() - new Date(order.created_at).getTime() > ORDER_ALERT_WINDOW_MS) {
      return json({ error: 'Order alert window has passed' }, 409)
    }
    const { data: store } = await adminClient
      .from('stores')
      .select('owner_id, name')
      .eq('id', order.store_id)
      .maybeSingle()
    if (!store?.owner_id) return json({ ok: true, sent: 0, skipped: 'store has no owner' })

    const short = String(order.id).split('-')[0].toUpperCase()
    const total = Number(order.total)
    const amount = Number.isFinite(total) ? `${order.currency || 'GHS'} ${total.toFixed(2)}` : ''
    payload = JSON.stringify({
      title: `New order #${short}`,
      body: `${order.customer_name || 'A customer'} just placed an order${amount ? ` for ${amount}` : ''}.`,
      icon: '/pwa-192x192.png',
      badge: '/favicon-32.png',
      click_url: '/admin/orders',
      tag: `order-${order.id}`,
    })
    target = { kind: 'user', userId: store.owner_id }
  } else if (body.product_id) {
    // ── New-arrival alert ──
    if (!callerId) return json({ error: 'Sign in required' }, 401)
    const { data: product } = await adminClient
      .from('products')
      .select('id, title, selling_price, images, store_id')
      .eq('id', body.product_id)
      .maybeSingle()
    if (!product) return json({ error: 'Product not found' }, 404)

    if (isAdmin) {
      target = { kind: 'all' }
    } else {
      if (!product.store_id) return json({ error: 'Not your product' }, 403)
      const { data: store } = await adminClient
        .from('stores')
        .select('owner_id')
        .eq('id', product.store_id)
        .maybeSingle()
      if (store?.owner_id !== callerId) return json({ error: 'Not your product' }, 403)
      target = { kind: 'followers', storeId: product.store_id }
    }

    const image = Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null
    const price = Number(product.selling_price)
    payload = JSON.stringify({
      title: `New arrival: ${product.title}`,
      body: Number.isFinite(price)
        ? `Just dropped — GHS ${price.toFixed(2)}. Tap to take a look.`
        : 'Just dropped. Tap to take a look.',
      icon: image || '/pwa-192x192.png',
      badge: '/favicon-32.png',
      click_url: `${SITE_URL}/product/${product.id}`,
      tag: `product-${product.id}`,
    })
  } else if (body.title && body.body) {
    // ── Custom message: admins only ──
    if (!isAdmin) return json({ error: 'Admin only' }, 403)
    payload = JSON.stringify({
      title: body.title,
      body: body.body,
      icon: '/pwa-192x192.png',
      badge: '/favicon-32.png',
      click_url: body.click_url || '/',
      tag: body.user_id ? `custom-user-${body.user_id}` : 'custom-broadcast',
    })
    target = body.user_id ? { kind: 'user', userId: body.user_id } : { kind: 'all' }
  } else {
    return json({ error: 'order_id, product_id or title/body required' }, 400)
  }

  // Pull the subscriptions to send to.
  let subs: SubRow[] = []
  if (target.kind === 'user') {
    const { data, error } = await adminClient
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth, user_id')
      .eq('user_id', target.userId)
    if (error) return json({ error: error.message }, 500)
    subs = (data ?? []) as SubRow[]
  } else {
    let q = adminClient
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth, user_id, profiles!inner(notify_new_arrivals, followed_stores)')
      .eq('profiles.notify_new_arrivals', true)
    if (target.kind === 'followers') {
      q = q.contains('profiles.followed_stores', JSON.stringify([target.storeId]))
    }
    const { data, error } = await q
    if (error) return json({ error: error.message }, 500)
    subs = (data ?? []) as unknown as SubRow[]
  }

  // Fan out. Gone-410 endpoints get deleted so the table stays clean.
  let sent = 0
  let failed = 0
  const staleIds: string[] = []

  await Promise.all(subs.map(async sub => {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload,
      )
      sent++
    } catch (err) {
      const e = err as { statusCode?: number; body?: string }
      if (e.statusCode === 410 || e.statusCode === 404) {
        staleIds.push(sub.id)
      } else {
        failed++
        console.error('push failed', sub.endpoint, e.statusCode, e.body)
      }
    }
  }))

  if (staleIds.length > 0) {
    await adminClient.from('push_subscriptions').delete().in('id', staleIds)
  }

  return json({ ok: true, sent, failed, pruned: staleIds.length, total: subs.length })
})
