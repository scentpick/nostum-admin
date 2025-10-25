import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    
    // 인증 코드를 세션으로 교환
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
    
    if (exchangeError) {
      console.error('Session exchange error:', exchangeError)
      return NextResponse.redirect(new URL('/login?error=auth_failed', requestUrl.origin))
    }
    
    // 사용자 정보 가져오기
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error('User fetch error:', userError)
      return NextResponse.redirect(new URL('/login?error=user_not_found', requestUrl.origin))
    }
    
    // 프로필에서 role 확인
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    
    if (profileError) {
      console.error('Profile fetch error:', profileError)
      return NextResponse.redirect(new URL('/login?error=profile_not_found', requestUrl.origin))
    }
    
    // 관리자 권한 확인
    if (profile?.role !== 'admin') {
      // 관리자가 아니면 로그아웃하고 에러 메시지와 함께 로그인 페이지로
      await supabase.auth.signOut()
      return NextResponse.redirect(new URL('/login?error=unauthorized', requestUrl.origin))
    }
    
    // 관리자면 대시보드로 리다이렉트
    return NextResponse.redirect(new URL('/admin/dashboard', requestUrl.origin))
  }

  // code가 없으면 로그인 페이지로
  return NextResponse.redirect(new URL('/login?error=no_code', requestUrl.origin))
}
