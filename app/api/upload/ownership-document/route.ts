import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminSupabaseClient } from '@/lib/supabase/server'

const BUCKET = 'ownership-documents'
const MAX_SIZE = 10 * 1024 * 1024 // 10MB
const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

const DOCUMENT_TYPES = ['deed', 'title_record', 'tax_records'] as const
type DocumentType = (typeof DOCUMENT_TYPES)[number]

function getExt(mime: string): string {
  if (mime === 'application/pdf') return 'pdf'
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  return 'bin'
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const documentType = formData.get('documentType') as string | null

    if (!file || !documentType) {
      return NextResponse.json(
        { error: 'Missing file or documentType' },
        { status: 400 }
      )
    }

    if (!DOCUMENT_TYPES.includes(documentType as DocumentType)) {
      return NextResponse.json(
        { error: 'Invalid documentType. Must be: deed, title_record, tax_records' },
        { status: 400 }
      )
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB.' },
        { status: 400 }
      )
    }

    if (!ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number])) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed: PDF, JPEG, PNG, WebP.' },
        { status: 400 }
      )
    }

    const ext = getExt(file.type)
    const path = `${session.user.id}/${crypto.randomUUID()}-${documentType}.${ext}`

    const supabase = await createAdminSupabaseClient()

    // Ensure the storage bucket exists (auto-create on first upload)
    const { data: buckets } = await supabase.storage.listBuckets()
    if (!buckets?.find((b) => b.name === BUCKET)) {
      const { error: createError } = await supabase.storage.createBucket(BUCKET, {
        public: true,
        fileSizeLimit: MAX_SIZE,
        allowedMimeTypes: [...ALLOWED_TYPES],
      })
      if (createError && !createError.message?.includes('already exists')) {
        console.error('Failed to create storage bucket:', createError)
        return NextResponse.json(
          { error: 'Storage configuration error' },
          { status: 500 }
        )
      }
    }

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
      })

    if (error) {
      console.error('Storage upload error:', error)
      return NextResponse.json(
        { error: error.message || 'Upload failed' },
        { status: 500 }
      )
    }

    const { data: urlData } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(data.path)

    return NextResponse.json({ url: urlData.publicUrl, path: data.path })
  } catch (err) {
    console.error('Upload error:', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
