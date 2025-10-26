/**
 * Next.js API Routes - Auth Proxy
 * Proxies authentication requests to Cloudflare Workers
 */

import { NextRequest, NextResponse } from 'next/server';

const WORKER_URL = process.env.NEXT_PUBLIC_API_URL || 'https://baby-amalia-api.hzukic.workers.dev';

/**
 * Forward request to Cloudflare Worker
 */
async function forwardToWorker(
  request: NextRequest,
  route: string
): Promise<NextResponse> {
  try {
    const url = `${WORKER_URL}/api/auth/${route}`;
    console.log('[AUTH API] Forwarding to:', url);

    // Prepare headers
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    // Forward Authorization header if present
    const authHeader = request.headers.get('Authorization');
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }

    // Forward Cookie header if present
    const cookieHeader = request.headers.get('Cookie');
    if (cookieHeader) {
      headers['Cookie'] = cookieHeader;
    }

    // Forward Origin for CORS
    const origin = request.headers.get('Origin');
    if (origin) {
      headers['Origin'] = origin;
    }

    // Prepare request options
    const options: RequestInit = {
      method: request.method,
      headers,
    };

    // Include body for POST/PUT requests
    if (request.method === 'POST' || request.method === 'PUT') {
      const body = await request.text();
      if (body) {
        options.body = body;
      }
    }

    // Forward request to worker
    console.log('[AUTH API] Making request with options:', JSON.stringify(options, null, 2));
    const response = await fetch(url, options);
    const data = await response.text();
    console.log('[AUTH API] Response status:', response.status);
    console.log('[AUTH API] Response data:', data.substring(0, 200));

    // Create NextResponse with worker's response
    const nextResponse = new NextResponse(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Copy CORS headers from worker response
    const corsHeaders = [
      'Access-Control-Allow-Origin',
      'Access-Control-Allow-Methods',
      'Access-Control-Allow-Headers',
      'Access-Control-Allow-Credentials',
    ];

    corsHeaders.forEach(header => {
      const value = response.headers.get(header);
      if (value) {
        nextResponse.headers.set(header, value);
      }
    });

    // Handle Set-Cookie headers
    const setCookie = response.headers.get('Set-Cookie');
    if (setCookie) {
      nextResponse.headers.set('Set-Cookie', setCookie);
    }

    return nextResponse;
  } catch (error) {
    console.error('Worker proxy error:', error);
    return NextResponse.json(
      {
        error: {
          code: 'WORKER_ERROR',
          message: 'Failed to connect to authentication service',
        },
      },
      { status: 503 }
    );
  }
}

/**
 * Handle OPTIONS for CORS preflight
 */
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': request.headers.get('Origin') || '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Max-Age': '86400',
    },
  });
}

/**
 * POST /api/auth/register
 */
export async function POST(
  request: NextRequest,
  props: { params: Promise<{ route: string[] }> }
) {
  try {
    const params = await props.params;
    const route = params.route ? params.route.join('/') : 'login';
    console.log('[AUTH API] POST request to:', route);
    return forwardToWorker(request, route);
  } catch (error) {
    console.error('[AUTH API] Error in POST handler:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/me
 */
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ route: string[] }> }
) {
  try {
    const params = await props.params;
    const route = params.route ? params.route.join('/') : 'me';
    console.log('[AUTH API] GET request to:', route);
    return forwardToWorker(request, route);
  } catch (error) {
    console.error('[AUTH API] Error in GET handler:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}
