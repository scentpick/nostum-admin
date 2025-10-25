import { Metadata } from 'next'
import { Sidebar } from '@/components/sidebar'

export const metadata: Metadata = {
  title: 'Nostum Admin - 관리자 페이지',
  description: 'Nostum 관리자 대시보드',
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
