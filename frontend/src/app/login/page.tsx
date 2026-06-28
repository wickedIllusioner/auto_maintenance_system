"use client";

import { useTheme } from "next-themes";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";

import { useAuthStore } from "@/hooks/auth/useAuthStore";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MagicCard } from "@/components/ui/magic-card";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";
import { authService } from "@/services/auth.service";
import { cn } from "@/lib/utils";

// --- 1. Zod Схемы ---
const loginSchema = z.object({
  email: z.string().email({ message: "Некорректный email" }),
  password: z.string().min(8, { message: "Минимум 8 символов" }),
});

const registerSchema = loginSchema.extend({
  fullName: z.string().min(5, { message: "Введите ФИО" }),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export default function LoginPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);

  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("login");

  // --- 2. Инициализация форм ---
  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerSignup,
    handleSubmit: handleRegisterSubmit,
    formState: { errors: registerErrors },
    reset: resetRegisterForm,
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  // --- 3. Обработчики ---
  const onSubmitLogin = async (values: LoginValues) => {
    try {
      setIsLoading(true);
      const user = await authService.login(values);
      setUser(user);
      toast.success("Успешный вход!");
      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Ошибка авторизации");
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmitRegister = async (values: RegisterValues) => {
    try {
      setIsLoading(true);
      await authService.register(values);
      toast.success("Регистрация успешна!", {
        description: "Ожидайте подтверждения администратором.",
      });
      setActiveTab("login");
      resetRegisterForm();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Ошибка регистрации");
    } finally {
      setIsLoading(false);
    }
  };

  // --- Вспомогательный компонент для поля ввода ---
  const FormGroup = ({
    label,
    error,
    children,
  }: {
    label: string;
    error?: string;
    children: React.ReactNode;
  }) => (
    <div className="flex flex-col space-y-1.5 mb-4">
      <label className="text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );

  return (
    <div className="bg-background relative flex min-h-screen w-full items-center justify-center overflow-hidden">
      <AnimatedGridPattern
        numSquares={30}
        maxOpacity={0.1}
        duration={3}
        repeatDelay={1}
        className={cn(
          "mask-[radial-gradient(800px_circle_at_center,white,transparent)]",
        )}
      />
      <div className="flex items-center justify-center z-10">
        <MagicCard
          gradientColor={theme === "dark" ? "#262626" : "#D9D9D955"}
          className="w-[400px] shadow-lg p-4 rounded-2xl"
        >
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold">AutoFleet</CardTitle>
            <CardDescription>
              Система контроля технического обслуживания
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Вход</TabsTrigger>
                <TabsTrigger value="register">Регистрация</TabsTrigger>
              </TabsList>

              {/* Вкладка: ВХОД */}
              <TabsContent value="login">
                <form onSubmit={handleLoginSubmit(onSubmitLogin)}>
                  <FormGroup label="Email" error={loginErrors.email?.message}>
                    <Input
                      placeholder="admin@auto-fleet.com"
                      {...registerLogin("email")}
                    />
                  </FormGroup>

                  <FormGroup
                    label="Пароль"
                    error={loginErrors.password?.message}
                  >
                    <Input
                      type="password"
                      placeholder="********"
                      {...registerLogin("password")}
                    />
                  </FormGroup>

                  <Button
                    type="submit"
                    className="w-full mt-4"
                    disabled={isLoading}
                  >
                    {isLoading ? "Загрузка..." : "Войти"}
                  </Button>
                </form>
              </TabsContent>

              {/* Вкладка: РЕГИСТРАЦИЯ */}
              <TabsContent value="register">
                <form onSubmit={handleRegisterSubmit(onSubmitRegister)}>
                  <FormGroup
                    label="ФИО"
                    error={registerErrors.fullName?.message}
                  >
                    <Input
                      placeholder="Иванов Иван"
                      {...registerSignup("fullName")}
                    />
                  </FormGroup>

                  <FormGroup
                    label="Email"
                    error={registerErrors.email?.message}
                  >
                    <Input
                      placeholder="driver@test.com"
                      {...registerSignup("email")}
                    />
                  </FormGroup>

                  <FormGroup
                    label="Пароль"
                    error={registerErrors.password?.message}
                  >
                    <Input
                      type="password"
                      placeholder="********"
                      {...registerSignup("password")}
                    />
                  </FormGroup>

                  <Button
                    type="submit"
                    className="w-full mt-4"
                    disabled={isLoading}
                  >
                    {isLoading ? "Загрузка..." : "Зарегистрироваться"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </MagicCard>
      </div>
    </div>
  );
}
