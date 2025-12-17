import Link from 'next/link';
import CocaIcon from '@/components/CocaIcon';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="max-w-md w-full text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center p-3">
            <CocaIcon className="w-full h-full" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Página não encontrada</h2>
        <p className="text-gray-600 mb-6">
          A página que você está procurando não existe.
        </p>
        <Link
          href="/"
          className="inline-block px-6 py-3 bg-coca-500 text-white rounded-lg hover:bg-coca-600 transition-colors font-medium"
        >
          Voltar para o início
        </Link>
      </div>
    </div>
  );
}
