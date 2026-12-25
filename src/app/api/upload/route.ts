import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth/adminSession';
import { uploadMediaAsset } from '@/lib/data/repository';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB
const MAX_MODEL_BYTES = 20 * 1024 * 1024; // 20MB

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const isGlbModel =
      file.name.toLowerCase().endsWith('.glb') ||
      file.type === 'model/gltf-binary';
    const isImage = file.type.startsWith('image/');

    if (!isImage && !isGlbModel) {
      return NextResponse.json(
        { error: 'Only image files (PNG, JPG, WebP) and .glb 3D models are supported' },
        { status: 400 },
      );
    }

    const maxBytes = isGlbModel ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          error: isGlbModel
            ? '3D model (.glb) must be 20MB or smaller'
            : 'Image must be 8MB or smaller',
        },
        { status: 400 },
      );
    }

    const result = await uploadMediaAsset(file);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 },
    );
  }
}
