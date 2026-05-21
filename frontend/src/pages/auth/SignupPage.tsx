import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, ArrowRight, Home, User } from 'lucide-react';
import { FormFieldComponent, generateSchema, FieldType} from '@/components/common';
import type { FormField } from '@/components/common';
import {Button }from "@/components/ui";
import { z } from 'zod';

const Signup = () => {
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  const togglePassword = (fieldName: string) => {
    setShowPasswords((prev) => ({
      ...prev,
      [fieldName]: !prev[fieldName],
    }));
  };

  const signupFields: FormField[] = [
    {
      name: 'name',
      label: 'Full Name',
      type: FieldType.TEXT,
      placeholder: 'Enter your full name',
      required: true
    },
    {
      name: 'email',
      label: 'Email Address',
      type: FieldType.EMAIL,
      placeholder: 'Enter your email',
      required: true
    },
    {
      name: 'password',
      label: 'Password',
      type: FieldType.PASSWORD,
      placeholder: 'Create a strong password',
      required: true,
      validation: z.string()
        .min(8, "Password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
          'Password must contain at least one uppercase, lowercase, number and special character')
    },
    {
      name: 'confirmPassword',
      label: 'Confirm Password',
      type: FieldType.PASSWORD,
      placeholder: 'Confirm your password',
      required: true,
      validation: z.string().min(1, "Confirm Password is required"),
      matchField: { name: "password", message: "Passwords must match" },
    },
  ];

  const schema = generateSchema(signupFields);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {},
  });

  const onFormSubmit = (data: any) => {
    // Add signup logic here
    // For now, redirect to login
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary via-light to-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>

      {/* Home button */}
      <Link
        to="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-dark hover:text-primary transition-colors group"
      >
        <Home className="w-5 h-5 group-hover:scale-110 transition-transform" />
        <span className="font-medium">Home</span>
      </Link>

      {/* Main signup card */}
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-0 bg-white rounded-2xl shadow-2xl overflow-hidden relative z-10">

        {/* Left side - Branding */}
        <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-accent via-accent to-primary p-12 text-white relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full blur-xl"></div>
          <div className="absolute bottom-20 left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>

          <div className="relative z-10">
            <h1 className="text-4xl font-bold mb-2">LANDWISE NWA</h1>
            <p className="text-white/80 text-lg">Start Your Journey Today</p>
          </div>

          <div className="relative z-10 space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Personalized Experience</h3>
                <p className="text-white/70 text-sm">Create your profile and get tailored property recommendations</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Quick & Easy</h3>
                <p className="text-white/70 text-sm">Sign up in minutes and start exploring properties instantly</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-white/60 text-sm">
            © {new Date().getFullYear()} Landwise NWA. All rights reserved.
          </div>
        </div>

        {/* Right side - Signup form */}
        <div className="p-8 md:p-12 flex flex-col justify-center">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <h1 className="text-2xl font-bold text-primary mb-1">LANDWISE NWA</h1>
            <p className="text-muted text-sm">Real Estate Intelligence Platform</p>
          </div>

          {/* Form header */}
          <div className="mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-dark mb-3">Create Account</h2>
            <p className="text-muted">Join thousands of users discovering smarter real estate solutions</p>
          </div>

          {/* Signup form */}
          <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
            {signupFields?.map((field, index) => (
              <FormFieldComponent
                key={index}
                control={control}
                errors={errors}
                field={field}
                showPassword={field.type === FieldType.PASSWORD ? showPasswords[field.name] : undefined}
                togglePassword={() => togglePassword(field.name)}
              />
            ))}

            {/* Submit button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              isLoading={isSubmitting}
              variant="primary"
              className="w-full mt-8 shadow-lg shadow-primary/20"
            >
              {isSubmitting ? "Creating account..." : "Create Account"}
              {!isSubmitting && <ArrowRight className="w-5 h-5" />}
            </Button>
          </form>

          {/* Login link */}
          <div className="mt-8 text-center">
            <p className="text-muted text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-primary hover:text-primary/80 font-semibold transition-colors">
                Sign in instead
              </Link>
            </p>
          </div>

          {/* Divider */}
          <div className="mt-8 pt-8 border-t border-ash-150">
            <p className="text-center text-xs text-muted">
              By creating an account, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Signup
