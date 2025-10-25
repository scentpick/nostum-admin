'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  Users,
  FileText,
  MessageSquare,
  Sparkles,
  Settings,
  LogOut,
  BarChart3,
  Wrench,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const navigation = [
  {
    name: '대시보드',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: '사용자 관리',
    href: '/admin/users',
    icon: Users,
  },
  {
    name: '게시글 관리',
    href: '/admin/posts',
    icon: FileText,
  },
  {
    name: '댓글 관리',
    href: '/admin/comments',
    icon: MessageSquare,
  },
  {
    name: '향수 관리',
    href: '/admin/perfumes',
    icon: Sparkles,
  },
  {
    name: '브랜드 관리',
    href: '/admin/brands',
    icon: BarChart3,
  },
  {
    name: '도구',
    href: '/admin/tools',
    icon: Wrench,
  },
  {
    name: '설정',
    href: '/admin/settings',
    icon: Settings,
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="w-64 bg-white shadow-lg">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Nostum Admin
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          관리자 대시보드
        </p>
      </div>
      
      <nav className="px-4 pb-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                    isActive
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  )}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="absolute bottom-4 left-4 right-4">
        <Button
          onClick={handleLogout}
          variant="outline"
          className="w-full"
        >
          <LogOut className="mr-2 h-4 w-4" />
          로그아웃
        </Button>
      </div>
    </div>
  )
}
