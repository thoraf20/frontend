'use client'

import Link from 'next/link'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50 flex items-center justify-center p-4">
      <Card variant="elevated" className="max-w-md w-full text-center">
        <div className="p-8">
          <div className="text-6xl font-bold text-blue-600 mb-4">404</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Page Not Found</h1>
          <p className="text-gray-600 mb-6">
            The page you're looking for doesn't exist or has been moved.
          </p>
          <div className="flex gap-3 justify-center">
            <Link href="/">
              <Button variant="primary">
                Go Home
              </Button>
            </Link>
            <Button
              onClick={() => window.history.back()}
              variant="secondary"
            >
              Go Back
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

