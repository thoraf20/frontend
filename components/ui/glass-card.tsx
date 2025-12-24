import { motion, HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/utils'

interface GlassCardProps extends HTMLMotionProps<'div'> {
  gradient?: boolean
}

export function GlassCard({
  className,
  children,
  gradient = false,
  ...props
}: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ scale: 1.01 }}
      className={cn(
        "relative overflow-hidden rounded-2xl glass p-6",
        gradient && "bg-gradient-to-br from-white/80 to-white/40",
        className
      )}
      {...props}
    >
      {gradient && (
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-0 right-0 -mr-16 -mt-16 h-32 w-32 rounded-full bg-violet-500/10 blur-3xl"
        />
      )}
      <div className="relative z-10 h-full flex flex-col">
        {children as React.ReactNode}
      </div>
    </motion.div>
  )
}
