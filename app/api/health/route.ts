import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ 
      status: 'ok',
      timestamp: new Date().toISOString(),
      message: 'API funcionando corretamente'
    });
  } catch (error: any) {
    return NextResponse.json({ 
      status: 'error',
      error: error.message || 'Erro desconhecido'
    }, { status: 500 });
  }
}
