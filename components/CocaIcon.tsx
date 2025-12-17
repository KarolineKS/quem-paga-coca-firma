export default function CocaIcon({ className }: { className?: string }) {
  return (
    <img
      src="/icon-coca.png"
      alt="Coca"
      className={className}
      style={{ 
        display: 'block',
        maxWidth: '100%',
        height: 'auto'
      }}
      onError={(e) => {
        console.error('Erro ao carregar ícone:', e);
      }}
    />
  );
}
