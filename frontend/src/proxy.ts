import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { url, cookies } = request;
  
  // refresh токен из кук браузера
  const refreshToken = cookies.get('refreshToken')?.value;

  const isAuthPage = url.includes('/login') || url.includes('/register');

  // 1. Пользователь УЖЕ залогинен и пытается зайти на страницу логина
  if (isAuthPage && refreshToken) {
    return NextResponse.redirect(new URL('/dashboard', url));
  }

  // 2. Если это страница логина/регистрации (и токена нет) -> пропуск
  if (isAuthPage) {
    return NextResponse.next();
  }

  // 3. Если токена нет, а пользователь лезет в защищенные роуты
  if (!refreshToken) {
    return NextResponse.redirect(new URL('/login', url));
  }

  // Во всех остальных случаях -> пропуск запроса
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*', // Защищенная зона
    '/admin/:path*',     // Зона админа
    '/login',
    '/register'
  ],
};