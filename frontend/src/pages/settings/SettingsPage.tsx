import { Lock, User, LucideIcon } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { FieldType } from "@/components/common";
import type { FormField } from "@/components/common";
import { SettingsCard } from "@/pages/settings/components";

export interface SettingSection {
  id: string;
  title: string;
  icon: LucideIcon;
  fields: FormField[];
  buttonText: string;
  defaultValues: Record<string, any>;
}

const settingSections: SettingSection[] = [
  {
    id: "profile",
    title: "Profile Settings",
    icon: User,
    buttonText: "Save Changes",
    defaultValues: {
      fullName: "Aaron Dunn",
      email: "aaron@landwise.com",
      company: "Landwise NWA",
    },
    fields: [
      {
        name: "fullName",
        label: "Full Name",
        type: FieldType.TEXT,
        placeholder: "Enter your full name",
        required: true,
        validation: z.string().min(1, "Full name is required").min(2, "Name must be at least 2 characters"),
      },
      {
        name: "email",
        label: "Email Address",
        type: FieldType.EMAIL,
        placeholder: "Enter your email",
        required: true,
        validation: z.string().min(1, "Email is required").email("Please enter a valid email address"),
      },
      {
        name: "company",
        label: "Company",
        type: FieldType.TEXT,
        placeholder: "Enter your company name",
      },
    ],
  },
  {
    id: "security",
    title: "Security",
    icon: Lock,
    buttonText: "Update Password",
    defaultValues: {},
    fields: [
      {
        name: "currentPassword",
        label: "Current Password",
        type: FieldType.PASSWORD,
        placeholder: "Enter current password",
        required: true,
        validation: z.string().min(1, "Current password is required"),
      },
      {
        name: "newPassword",
        label: "New Password",
        type: FieldType.PASSWORD,
        placeholder: "Enter new password",
        required: true,
        validation: z
          .string()
          .min(1, "New password is required")
          .min(8, "Password must be at least 8 characters")
          .regex(/[a-z]/, "Password must contain at least one lowercase letter")
          .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
          .regex(/[0-9]/, "Password must contain at least one number"),
      },
      {
        name: "confirmPassword",
        label: "Confirm New Password",
        type: FieldType.PASSWORD,
        placeholder: "Confirm new password",
        required: true,
        validation: z
          .string()
          .min(1, "Please confirm your password"),
        matchField: { name: "newPassword", message: "Passwords must match" },
      },
    ],
  },
];

export default function SettingsPage() {
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<"profile" | "security">("profile");

  const activeSection = settingSections.find((section) => section.id === activeTab) ?? settingSections[0];

  const togglePassword = (fieldName: string) => {
    setShowPasswords((prev) => ({
      ...prev,
      [fieldName]: !prev[fieldName],
    }));
  };

  return (
    <div className="px-6 py-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl leading-none font-semibold text-forest-900">Settings</h2>
          <p className="text-md mt-1 text-forest-500">Manage your account and preferences</p>
        </div>
      </div>

      <div className="bg-white border border-forest-150 rounded-xl p-1 inline-flex gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "profile"
              ? "bg-forest-900 text-white"
              : "text-forest-560 hover:bg-forest-50"
          }`}
        >
          Profile
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "security"
              ? "bg-forest-900 text-white"
              : "text-forest-560 hover:bg-forest-50"
          }`}
        >
          Security
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5">
        <SettingsCard
          key={activeSection.id}
          section={activeSection}
          showPasswords={showPasswords}
          togglePassword={togglePassword}
        />
      </div>
    </div>
  );
}