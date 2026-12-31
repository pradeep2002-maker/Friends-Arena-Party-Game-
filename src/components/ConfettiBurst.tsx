import { motion } from 'framer-motion';

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const colors = ['#FACC15', '#EC4899', '#06B6D4', '#8B5CF6', '#F97316', '#10B981'];
  return {
    id: i,
    left: `${(i * 3.7) % 100}%`,
    delay: (i % 7) * 0.18,
    duration: 2.8 + (i % 5) * 0.45,
    color: colors[i % colors.length],
    rotate: i % 2 === 0 ? 180 : -180,
    size: 8 + (i % 3) * 4,
  };
});

export function ConfettiBurst() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-20" aria-hidden="true">
      {CONFETTI_PIECES.map((piece) => (
        <motion.span
          key={piece.id}
          initial={{ y: -30, opacity: 1, rotate: 0 }}
          animate={{ y: '105vh', opacity: [1, 1, 0], rotate: piece.rotate }}
          transition={{
            duration: piece.duration,
            delay: piece.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            left: piece.left,
            width: piece.size,
            height: piece.size * 0.55,
            backgroundColor: piece.color,
          }}
          className="absolute top-0 rounded-sm block"
        />
      ))}
    </div>
  );
}
