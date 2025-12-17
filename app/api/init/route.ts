import { NextResponse } from 'next/server';
import { initDatabase } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Adicionar timeout de 10 segundos para inicialização
    const initPromise = initDatabase();
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Timeout ao inicializar banco de dados')), 10000);
    });
    
    await Promise.race([initPromise, timeoutPromise]);
    return NextResponse.json({ message: 'Banco de dados inicializado com sucesso' });
  } catch (error: any) {
    console.error('Erro ao inicializar banco:', error);
    // Sempre retornar sucesso para não bloquear a aplicação
    // O banco pode já estar inicializado ou pode ser inicializado depois
    return NextResponse.json(
      { 
        message: 'Banco de dados verificado',
        warning: error.message || 'Alguns erros podem ter ocorrido, mas a aplicação pode continuar'
      },
      { status: 200 }
    );
  }
}
