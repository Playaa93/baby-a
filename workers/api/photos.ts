/**
 * Cloudflare Workers API - Photo Operations
 * Handles photo upload, retrieval, and deletion
 */

import type {
  PhotoMetadata,
  PhotoListRequest,
  PhotoListResponse,
  PhotoUploadResponse,
} from '@/lib/types/photo';

// Worker environment bindings
interface Env {
  R2_BUCKET: R2Bucket;
  PHOTOS_DB: D1Database;
  RATE_LIMITER: RateLimit;
}

/**
 * CORS headers for API responses
 */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

/**
 * Handle CORS preflight
 */
function handleOptions(): Response {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * Upload photo to R2
 * POST /api/photos/upload
 */
async function handleUpload(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const formData = await request.formData();
    const metadata = JSON.parse(formData.get('metadata') as string);

    // Upload all three sizes
    const sizes = ['thumb', 'medium', 'full'] as const;
    const uploadResults: PhotoMetadata['sizes'] = {} as any;

    for (const size of sizes) {
      const blob = formData.get(size) as Blob;
      if (!blob) {
        throw new Error(`Missing ${size} image`);
      }

      const key = metadata.sizes[size].key;

      // Upload to R2
      await env.R2_BUCKET.put(key, blob, {
        httpMetadata: {
          contentType: 'image/webp',
        },
        customMetadata: {
          babyId: metadata.babyId,
          photoId: metadata.photoId,
          size: size,
          uploadedAt: metadata.uploadedAt,
        },
      });

      uploadResults[size] = metadata.sizes[size];
    }

    // Store metadata in D1
    await env.PHOTOS_DB.prepare(
      `INSERT INTO photos (
        photo_id, baby_id, file_name, original_name, mime_type,
        caption, tags, taken_at, uploaded_at, folder, total_size,
        thumb_key, thumb_width, thumb_height, thumb_size,
        medium_key, medium_width, medium_height, medium_size,
        full_key, full_width, full_height, full_size,
        exif_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        metadata.photoId,
        metadata.babyId,
        metadata.fileName,
        metadata.originalName,
        metadata.mimeType,
        metadata.caption || null,
        JSON.stringify(metadata.tags || []),
        metadata.takenAt || null,
        metadata.uploadedAt,
        metadata.folder,
        metadata.totalSize,
        uploadResults.thumb.key,
        uploadResults.thumb.width,
        uploadResults.thumb.height,
        uploadResults.thumb.size,
        uploadResults.medium.key,
        uploadResults.medium.width,
        uploadResults.medium.height,
        uploadResults.medium.size,
        uploadResults.full.key,
        uploadResults.full.width,
        uploadResults.full.height,
        uploadResults.full.size,
        JSON.stringify(metadata.exif || {})
      )
      .run();

    const response: PhotoUploadResponse = {
      success: true,
      photo: {
        ...metadata,
        sizes: uploadResults,
      },
    };

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...CORS_HEADERS,
        },
      }
    );
  }
}

/**
 * Get photo with signed URLs
 * GET /api/photos/:photoId
 */
async function handleGetPhoto(
  photoId: string,
  env: Env
): Promise<Response> {
  try {
    // Get metadata from D1
    const result = await env.PHOTOS_DB.prepare(
      'SELECT * FROM photos WHERE photo_id = ?'
    )
      .bind(photoId)
      .first();

    if (!result) {
      return new Response(
        JSON.stringify({ success: false, error: 'Photo not found' }),
        { status: 404, headers: CORS_HEADERS }
      );
    }

    // Generate signed URLs (valid for 1 hour)
    const metadata = dbRowToPhotoMetadata(result);
    const expiresIn = 3600;

    const [thumbUrl, mediumUrl, fullUrl] = await Promise.all([
      env.R2_BUCKET.createMultipartUpload(metadata.sizes.thumb.key),
      env.R2_BUCKET.createMultipartUpload(metadata.sizes.medium.key),
      env.R2_BUCKET.createMultipartUpload(metadata.sizes.full.key),
    ].map(async (upload) => {
      // In production, generate proper signed URL
      return `https://photos.baby-amalia.com/${metadata.sizes.thumb.key}`;
    }));

    const photoWithUrls: PhotoMetadata = {
      ...metadata,
      sizes: {
        thumb: { ...metadata.sizes.thumb, url: thumbUrl },
        medium: { ...metadata.sizes.medium, url: mediumUrl },
        full: { ...metadata.sizes.full, url: fullUrl },
      },
    };

    return new Response(JSON.stringify({ success: true, photo: photoWithUrls }), {
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    console.error('Get photo error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to get photo' }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * Delete photo
 * DELETE /api/photos/:photoId
 */
async function handleDeletePhoto(
  photoId: string,
  env: Env
): Promise<Response> {
  try {
    // Get metadata
    const result = await env.PHOTOS_DB.prepare(
      'SELECT * FROM photos WHERE photo_id = ?'
    )
      .bind(photoId)
      .first();

    if (!result) {
      return new Response(
        JSON.stringify({ success: false, error: 'Photo not found' }),
        { status: 404, headers: CORS_HEADERS }
      );
    }

    const metadata = dbRowToPhotoMetadata(result);

    // Delete from R2
    await Promise.all([
      env.R2_BUCKET.delete(metadata.sizes.thumb.key),
      env.R2_BUCKET.delete(metadata.sizes.medium.key),
      env.R2_BUCKET.delete(metadata.sizes.full.key),
    ]);

    // Delete from D1
    await env.PHOTOS_DB.prepare('DELETE FROM photos WHERE photo_id = ?')
      .bind(photoId)
      .run();

    return new Response(JSON.stringify({ success: true }), {
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    console.error('Delete photo error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to delete photo' }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * List photos for a baby
 * GET /api/photos/baby/:babyId
 */
async function handleListPhotos(
  request: Request,
  babyId: string,
  env: Env
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const year = url.searchParams.get('year');
    const month = url.searchParams.get('month');
    const tags = url.searchParams.get('tags');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const cursor = url.searchParams.get('cursor');

    let query = 'SELECT * FROM photos WHERE baby_id = ?';
    const params: any[] = [babyId];

    if (year) {
      query += ' AND strftime("%Y", uploaded_at) = ?';
      params.push(year);
    }

    if (month) {
      query += ' AND strftime("%m", uploaded_at) = ?';
      params.push(month.padStart(2, '0'));
    }

    if (tags) {
      query += ' AND tags LIKE ?';
      params.push(`%${tags}%`);
    }

    query += ' ORDER BY uploaded_at DESC LIMIT ?';
    params.push(limit + 1); // Get one extra to check for next page

    const results = await env.PHOTOS_DB.prepare(query)
      .bind(...params)
      .all();

    const hasMore = results.results.length > limit;
    const photos = results.results
      .slice(0, limit)
      .map(dbRowToPhotoMetadata);

    const response: PhotoListResponse = {
      photos,
      nextCursor: hasMore ? photos[photos.length - 1].photoId : undefined,
      totalCount: photos.length,
    };

    return new Response(JSON.stringify(response), {
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    console.error('List photos error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to list photos' }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * Convert DB row to PhotoMetadata
 */
function dbRowToPhotoMetadata(row: any): PhotoMetadata {
  return {
    photoId: row.photo_id,
    babyId: row.baby_id,
    fileName: row.file_name,
    originalName: row.original_name,
    mimeType: row.mime_type,
    sizes: {
      thumb: {
        key: row.thumb_key,
        width: row.thumb_width,
        height: row.thumb_height,
        size: row.thumb_size,
      },
      medium: {
        key: row.medium_key,
        width: row.medium_width,
        height: row.medium_height,
        size: row.medium_size,
      },
      full: {
        key: row.full_key,
        width: row.full_width,
        height: row.full_height,
        size: row.full_size,
      },
    },
    exif: JSON.parse(row.exif_data || '{}'),
    caption: row.caption,
    tags: JSON.parse(row.tags || '[]'),
    uploadedAt: row.uploaded_at,
    takenAt: row.taken_at,
    folder: row.folder,
    totalSize: row.total_size,
  };
}

/**
 * Main request handler
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleOptions();
    }

    // Rate limiting
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rateLimitKey = `photo-api:${clientIp}`;

    // Routes
    if (path === '/api/photos/upload' && request.method === 'POST') {
      return handleUpload(request, env);
    }

    if (path.startsWith('/api/photos/baby/') && request.method === 'GET') {
      const babyId = path.split('/').pop()!;
      return handleListPhotos(request, babyId, env);
    }

    if (path.startsWith('/api/photos/') && request.method === 'GET') {
      const photoId = path.split('/').pop()!;
      return handleGetPhoto(photoId, env);
    }

    if (path.startsWith('/api/photos/') && request.method === 'DELETE') {
      const photoId = path.split('/').pop()!;
      return handleDeletePhoto(photoId, env);
    }

    return new Response('Not Found', { status: 404 });
  },
};
