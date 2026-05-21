import { zodResolver } from '@hookform/resolvers/zod';
import Cookies from 'js-cookie';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { FormFieldComponent, generateSchema, FieldType } from '@/components/common';
import type { FormField } from '@/components/common';
// import { useAuth } from "@/hooks/useAuth";
import { useLoginUser } from "@/modules/auth";
import Images from "@/assets/images/Images";
import { Button } from "@/components/ui";

const Login = () => {
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>(
    {},
  );
  const [rememberMe, setRememberMe] = useState(false);
  const { mutate, isPending } = useLoginUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const togglePassword = (fieldName: string) => {
    setShowPasswords((prev) => ({
      ...prev,
      [fieldName]: !prev[fieldName],
    }));
  };
  const loginFields: FormField[] = [
    {
      name: 'email',
      label: 'Email',
      type: FieldType.EMAIL,
      placeholder: 'Please enter your email',
      required: true,
    },
    {
      name: 'password',
      label: 'Password',
      type: FieldType.PASSWORD,
      placeholder: 'Please enter your password',
      required: true,
    },
  ];

  const schema = generateSchema(loginFields);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isLoading },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {},
  });

  const onFormSubmit = (data: any) => {
    data.rememberMe = rememberMe;
    const { email, password } = data;
    mutate(
      { email, password },
      {
        onSuccess: (res) => {
          const accessToken = res?.['accessToken'];
          const refreshToken = res?.['refreshToken'];
          toast.success('Logged in Successfully!');
          Cookies.set('accessToken', accessToken, {
            secure: true,
            sameSite: 'Strict',
            expires: 7,
          });
          Cookies.set('refreshToken', refreshToken, {
            secure: true,
            sameSite: 'Strict',
            expires: 7,
          });
          queryClient.invalidateQueries({ queryKey: ['getMe'] });
          queryClient.refetchQueries({ queryKey: ['getMe'] });
          navigate('/');
        },
        onError: (err) => {
          console.error('Login failed:', err);
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-secondary via-light to-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl"></div>
      {/* Main login card */}
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-0 bg-white rounded-2xl shadow-2xl overflow-hidden relative z-10">
        {/* Left side - Branding */}
        <div className="hidden lg:flex flex-col justify-between bg-linear-to-br from-primary via-primary to-accent p-12 text-white relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-xl"></div>
          <div className="absolute bottom-20 left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>

          <div className="relative z-10">
            <h1 className="text-4xl font-bold mb-2">LANDWISE NWA</h1>
            <p className="text-white/80 text-lg">
              Real Estate Intelligence Platform
            </p>
          </div>

          <div className="relative z-10 space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">
                  AI-Powered Insights
                </h3>
                <p className="text-white/70 text-sm">
                  Get intelligent property analysis and market insights powered
                  by advanced AI
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Secure & Private</h3>
                <p className="text-white/70 text-sm">
                  Your data is encrypted and protected with industry-standard
                  security
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-white/60 text-sm">
            © {new Date().getFullYear()} Landwise NWA. All rights reserved.
          </div>
        </div>

        {/* Right side - Login form */}
        <div className="p-8 md:p-12 flex flex-col justify-center">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            {/* <h1 className="text-2xl font-bold text-primary mb-1">
              LANDWISE NWA
            </h1> */}
            <img src={Images.Logo} width={200} height={200} alt="Logo" />
            <p className="text-muted text-sm">
              Real Estate Intelligence Platform
            </p>
          </div>

          {/* Form header */}
          <div className="mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-dark mb-3">
              Welcome Back
            </h2>
            <p className="text-muted">
              Sign in to continue your journey with AI-powered real estate
              intelligence
            </p>
          </div>

          {/* Login form */}
          <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
            {loginFields?.map((field, index) => (
              <FormFieldComponent
                key={index}
                control={control}
                errors={errors}
                field={field}
                showPassword={
                  field.type === FieldType.PASSWORD
                    ? showPasswords[field.name]
                    : undefined
                }
                togglePassword={() => togglePassword(field.name)}
              />
            ))}
            {/* Submit button */}
            <Button
              type="submit"
              disabled={isPending || isSubmitting}
              isLoading={isPending || isSubmitting}
              variant="primary"
              className="w-full mt-8 shadow-lg shadow-primary/20"
            >
              {isPending || isSubmitting ? "Signing in..." : "Sign In"}
              {!isPending && !isSubmitting && <ArrowRight className="w-5 h-5" />}
            </Button>
          </form>

          {/* Sign up link */}

          {/* Divider */}
          <div className="mt-8 pt-8 border-t border-ash-150">
            <p className="text-center text-xs text-muted">
              By continuing, you agree to our Terms of Service and Privacy
              Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
